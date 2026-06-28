package handlers

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/taskboard-pro/backend/internal/services"
	"github.com/taskboard-pro/backend/pkg/auth"
)

type AuthHandler struct {
	svc services.AuthService
}

func NewAuthHandler(svc services.AuthService) *AuthHandler {
	return &AuthHandler{svc: svc}
}

// POST /api/v1/auth/register
func (h *AuthHandler) Register(c *gin.Context) {
	var in services.RegisterInput
	if err := c.ShouldBindJSON(&in); err != nil {
		badRequest(c, err)
		return
	}

	user, tokens, err := h.svc.Register(c.Request.Context(), in)
	if err != nil {
		if errors.Is(err, services.ErrEmailTaken) {
			c.JSON(http.StatusConflict, gin.H{"error": "email already in use"})
			return
		}
		serverError(c, err)
		return
	}

	created(c, gin.H{"user": user, "tokens": tokens})
}

// POST /api/v1/auth/login
func (h *AuthHandler) Login(c *gin.Context) {
	var in services.LoginInput
	if err := c.ShouldBindJSON(&in); err != nil {
		badRequest(c, err)
		return
	}

	user, tokens, err := h.svc.Login(c.Request.Context(), in)
	if err != nil {
		if errors.Is(err, services.ErrUserNotFound) || errors.Is(err, services.ErrInvalidPassword) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
			return
		}
		serverError(c, err)
		return
	}

	ok(c, gin.H{"user": user, "tokens": tokens})
}

// POST /api/v1/auth/refresh
func (h *AuthHandler) Refresh(c *gin.Context) {
	var body struct {
		RefreshToken string `json:"refresh_token" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		badRequest(c, err)
		return
	}

	tokens, err := h.svc.Refresh(c.Request.Context(), body.RefreshToken)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid refresh token"})
		return
	}

	ok(c, tokens)
}

// POST /api/v1/auth/logout  (requires auth middleware)
func (h *AuthHandler) Logout(c *gin.Context) {
	token := strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")
	if err := h.svc.Logout(c.Request.Context(), token); err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusNoContent, nil)
}

// GET /api/v1/auth/me  (requires auth middleware)
func (h *AuthHandler) Me(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)
	user, err := h.svc.GetUserByID(c.Request.Context(), claims.UserID)
	if err != nil {
		notFound(c, "user not found")
		return
	}
	ok(c, user)
}
