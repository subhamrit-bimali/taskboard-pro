package handlers

import (
	"errors"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/taskboard-pro/backend/internal/models"
	"github.com/taskboard-pro/backend/internal/services"
	"github.com/taskboard-pro/backend/pkg/auth"
)

type ProjectHandler struct {
	svc services.ProjectService
}

func NewProjectHandler(svc services.ProjectService) *ProjectHandler {
	return &ProjectHandler{svc: svc}
}

// POST /api/v1/projects
func (h *ProjectHandler) Create(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)

	var in services.CreateProjectInput
	if err := c.ShouldBindJSON(&in); err != nil {
		badRequest(c, err)
		return
	}

	p, err := h.svc.Create(c.Request.Context(), claims.UserID, in)
	if err != nil {
		serverError(c, err)
		return
	}
	created(c, p)
}

// GET /api/v1/projects
func (h *ProjectHandler) List(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)

	projects, err := h.svc.ListForUser(c.Request.Context(), claims.UserID)
	if err != nil {
		serverError(c, err)
		return
	}
	ok(c, projects)
}

// GET /api/v1/projects/:id
func (h *ProjectHandler) Get(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	p, err := h.svc.GetByID(c.Request.Context(), id, claims.UserID)
	if err != nil {
		if errors.Is(err, services.ErrForbidden) {
			forbidden(c)
		} else {
			notFound(c, "project not found")
		}
		return
	}
	ok(c, p)
}

// PATCH /api/v1/projects/:id
func (h *ProjectHandler) Update(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	var in services.UpdateProjectInput
	if err := c.ShouldBindJSON(&in); err != nil {
		badRequest(c, err)
		return
	}

	p, err := h.svc.Update(c.Request.Context(), id, claims.UserID, in)
	if err != nil {
		if errors.Is(err, services.ErrForbidden) {
			forbidden(c)
			return
		}
		serverError(c, err)
		return
	}
	ok(c, p)
}

// DELETE /api/v1/projects/:id
func (h *ProjectHandler) Delete(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		badRequest(c, err)
		return
	}

	if err := h.svc.Delete(c.Request.Context(), id, claims.UserID); err != nil {
		if errors.Is(err, services.ErrForbidden) {
			forbidden(c)
			return
		}
		serverError(c, err)
		return
	}
	c.Status(204)
}

// POST /api/v1/projects/:id/members
func (h *ProjectHandler) InviteMember(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)
	projectID, _ := uuid.Parse(c.Param("id"))

	var body struct {
		UserID uuid.UUID          `json:"user_id" binding:"required"`
		Role   models.MemberRole  `json:"role"    binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		badRequest(c, err)
		return
	}

	if err := h.svc.InviteMember(c.Request.Context(), projectID, claims.UserID, body.UserID, body.Role); err != nil {
		if errors.Is(err, services.ErrForbidden) {
			forbidden(c)
			return
		}
		serverError(c, err)
		return
	}
	c.Status(204)
}

// DELETE /api/v1/projects/:id/members/:userID
func (h *ProjectHandler) RemoveMember(c *gin.Context) {
	claims := c.MustGet("claims").(*auth.Claims)
	projectID, _ := uuid.Parse(c.Param("id"))
	targetID, _ := uuid.Parse(c.Param("userID"))

	if err := h.svc.RemoveMember(c.Request.Context(), projectID, claims.UserID, targetID); err != nil {
		if errors.Is(err, services.ErrForbidden) {
			forbidden(c)
			return
		}
		serverError(c, err)
		return
	}
	c.Status(204)
}
