package main

import (
	"context"
	"errors"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/taskboard-pro/backend/internal/config"
	"github.com/taskboard-pro/backend/internal/database"
	"github.com/taskboard-pro/backend/internal/handlers"
	"github.com/taskboard-pro/backend/internal/middleware"
	"github.com/taskboard-pro/backend/internal/repositories"
	"github.com/taskboard-pro/backend/internal/services"
	ws "github.com/taskboard-pro/backend/internal/websocket"
	"github.com/taskboard-pro/backend/pkg/auth"
	"github.com/taskboard-pro/backend/pkg/logger"
	"go.uber.org/zap"
)

func main() {
	_ = godotenv.Load() // ignore missing .env in production

	cfg, err := config.Load()
	must(err, "load config")

	log, err := logger.New(cfg.Server.Mode)
	must(err, "init logger")
	defer log.Sync() //nolint:errcheck

	db, err := database.Connect(cfg.Database, log)
	must(err, "connect db")

	must(database.Migrate(db), "migrate db")

	rdb, err := database.ConnectRedis(cfg.Redis, log)
	must(err, "connect redis")

	// ── Repositories ─────────────────────────────────────────────────────────
	userRepo    := repositories.NewUserRepository(db)
	projectRepo := repositories.NewProjectRepository(db)
	taskRepo    := repositories.NewTaskRepository(db)

	// ── Auth ─────────────────────────────────────────────────────────────────
	jwtMgr := auth.NewManager(cfg.JWT.Secret, cfg.JWT.AccessTokenTTL, cfg.JWT.RefreshTokenTTL)

	// ── WebSocket hub (runs in its own goroutine) ─────────────────────────────
	hub := ws.NewHub(log)
	go hub.Run()

	// ── Services ─────────────────────────────────────────────────────────────
	authSvc    := services.NewAuthService(userRepo, jwtMgr, rdb, cfg.JWT.AccessTokenTTL)
	projectSvc := services.NewProjectService(projectRepo)
	taskSvc    := services.NewTaskService(taskRepo, hub)

	// ── Handlers ─────────────────────────────────────────────────────────────
	authH    := handlers.NewAuthHandler(authSvc)
	projectH := handlers.NewProjectHandler(projectSvc)
	taskH    := handlers.NewTaskHandler(taskSvc)

	// ── Router ───────────────────────────────────────────────────────────────
	gin.SetMode(cfg.Server.Mode)
	r := gin.New()

	r.Use(middleware.Recovery(log))
	r.Use(middleware.RequestID())
	r.Use(middleware.Logger(log))
	r.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.CORS.AllowedOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "X-Request-ID"},
		ExposeHeaders:    []string{"X-Request-ID"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	// WebSocket endpoint — auth via query param token for WS handshake
	r.GET("/ws", func(c *gin.Context) {
		ws.ServeWS(hub, log, c.Writer, c.Request)
	})

	v1 := r.Group("/api/v1")

	// Public routes
	public := v1.Group("")
	public.Use(middleware.RateLimiter(10, 20))
	{
		public.POST("/auth/register", authH.Register)
		public.POST("/auth/login",    authH.Login)
		public.POST("/auth/refresh",  authH.Refresh)
	}

	// Protected routes
	protected := v1.Group("")
	protected.Use(middleware.Auth(jwtMgr, rdb))
	{
		protected.POST("/auth/logout", authH.Logout)
		protected.GET("/auth/me",      authH.Me)

		// Projects
		protected.POST("/projects",                             projectH.Create)
		protected.GET("/projects",                              projectH.List)
		protected.GET("/projects/:id",                          projectH.Get)
		protected.PATCH("/projects/:id",                        projectH.Update)
		protected.DELETE("/projects/:id",                       projectH.Delete)
		protected.POST("/projects/:id/members",                 projectH.InviteMember)
		protected.DELETE("/projects/:id/members/:userID",       projectH.RemoveMember)

		// Tasks
		protected.POST("/tasks",                                taskH.Create)
		protected.GET("/projects/:projectID/tasks",             taskH.List)
		protected.GET("/tasks/:id",                             taskH.Get)
		protected.PATCH("/tasks/:id",                           taskH.Update)
		protected.POST("/tasks/:id/move",                       taskH.Move)
		protected.DELETE("/tasks/:id",                          taskH.Delete)
		protected.POST("/tasks/:id/comments",                   taskH.AddComment)
	}

	// ── HTTP Server with graceful shutdown ────────────────────────────────────
	srv := &http.Server{
		Addr:         ":" + cfg.Server.Port,
		Handler:      r,
		ReadTimeout:  cfg.Server.ReadTimeout,
		WriteTimeout: cfg.Server.WriteTimeout,
	}

	go func() {
		log.Info("server started", zap.String("addr", srv.Addr))
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal("listen", zap.Error(err))
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info("shutting down...")
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Error("shutdown error", zap.Error(err))
	}
	log.Info("server stopped")
}

func must(err error, msg string) {
	if err != nil {
		panic(msg + ": " + err.Error())
	}
}
