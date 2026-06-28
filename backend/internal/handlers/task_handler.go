package handlers

import (
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/taskboard-pro/backend/internal/models"
	"github.com/taskboard-pro/backend/internal/repositories"
	"github.com/taskboard-pro/backend/internal/services"
	"github.com/taskboard-pro/backend/pkg/auth"
)

type TaskHandler struct {
	svc services.TaskService
}

func NewTaskHandler(svc services.TaskService) *TaskHandler {
	return &TaskHandler{svc: svc}
}

// POST /api/v1/tasks
func (h *TaskHandler) Create(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)

	var in services.CreateTaskInput
	if err := c.ShouldBindJSON(&in); err != nil {
		badRequest(c, err)
		return
	}

	t, err := h.svc.Create(c.Request.Context(), claims.UserID, in)
	if err != nil {
		serverError(c, err)
		return
	}
	created(c, t)
}

// GET /api/v1/projects/:projectID/tasks
func (h *TaskHandler) List(c *gin.Context) {
	projectID, err := uuid.Parse(c.Param("projectID"))
	if err != nil {
		badRequest(c, err)
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))

	f := repositories.TaskFilter{
		Search:   c.Query("search"),
		Page:     page,
		PageSize: pageSize,
	}
	if p := c.Query("priority"); p != "" {
		pr := models.Priority(p)
		f.Priority = &pr
	}

	tasks, total, err := h.svc.GetByProject(c.Request.Context(), projectID, f)
	if err != nil {
		serverError(c, err)
		return
	}
	paginated(c, tasks, total, page, pageSize)
}

// GET /api/v1/tasks/:id
func (h *TaskHandler) Get(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	t, err := h.svc.GetByID(c.Request.Context(), id)
	if err != nil {
		notFound(c, "task not found")
		return
	}
	ok(c, t)
}

// PATCH /api/v1/tasks/:id
func (h *TaskHandler) Update(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	var updates map[string]any
	if err := c.ShouldBindJSON(&updates); err != nil {
		badRequest(c, err)
		return
	}

	t, err := h.svc.Update(c.Request.Context(), id, updates)
	if err != nil {
		serverError(c, err)
		return
	}
	ok(c, t)
}

// POST /api/v1/tasks/:id/move
func (h *TaskHandler) Move(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	var in services.MoveTaskInput
	if err := c.ShouldBindJSON(&in); err != nil {
		badRequest(c, err)
		return
	}

	if err := h.svc.Move(c.Request.Context(), id, in); err != nil {
		serverError(c, err)
		return
	}
	c.Status(204)
}

// DELETE /api/v1/tasks/:id
func (h *TaskHandler) Delete(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	if err := h.svc.Delete(c.Request.Context(), id); err != nil {
		serverError(c, err)
		return
	}
	c.Status(204)
}

// POST /api/v1/tasks/:id/comments
func (h *TaskHandler) AddComment(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)
	taskID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	var body struct {
		Content string `json:"content" binding:"required,min=1"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		badRequest(c, err)
		return
	}

	comment, err := h.svc.AddComment(c.Request.Context(), taskID, claims.UserID, body.Content)
	if err != nil {
		serverError(c, err)
		return
	}
	created(c, comment)
}
