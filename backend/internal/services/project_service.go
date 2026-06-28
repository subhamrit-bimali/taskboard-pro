package services

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/taskboard-pro/backend/internal/models"
	"github.com/taskboard-pro/backend/internal/repositories"
)

var (
	ErrProjectNotFound = errors.New("project not found")
	ErrForbidden       = errors.New("forbidden")
	ErrNotMember       = errors.New("not a project member")
)

type CreateProjectInput struct {
	Name        string `json:"name"        binding:"required,min=2,max=100"`
	Description string `json:"description"`
	Key         string `json:"key"         binding:"required,min=2,max=8,uppercase"`
	Color       string `json:"color"`
}

type UpdateProjectInput struct {
	Name        *string `json:"name"`
	Description *string `json:"description"`
	Color       *string `json:"color"`
}

type ProjectService interface {
	Create(ctx context.Context, ownerID uuid.UUID, in CreateProjectInput) (*models.Project, error)
	GetByID(ctx context.Context, id, callerID uuid.UUID) (*models.Project, error)
	ListForUser(ctx context.Context, userID uuid.UUID) ([]models.Project, error)
	Update(ctx context.Context, id, callerID uuid.UUID, in UpdateProjectInput) (*models.Project, error)
	Delete(ctx context.Context, id, callerID uuid.UUID) error
	InviteMember(ctx context.Context, projectID, callerID, userID uuid.UUID, role models.MemberRole) error
	RemoveMember(ctx context.Context, projectID, callerID, targetID uuid.UUID) error
}

type projectService struct {
	projects repositories.ProjectRepository
}

func NewProjectService(projects repositories.ProjectRepository) ProjectService {
	return &projectService{projects: projects}
}

func (s *projectService) Create(ctx context.Context, ownerID uuid.UUID, in CreateProjectInput) (*models.Project, error) {
	color := in.Color
	if color == "" {
		color = "#6366f1"
	}

	p := &models.Project{
		Name:        in.Name,
		Description: in.Description,
		Key:         in.Key,
		Color:       color,
		OwnerID:     ownerID,
	}

	if err := s.projects.Create(ctx, p); err != nil {
		return nil, fmt.Errorf("create project: %w", err)
	}

	// Auto-add owner as member
	_ = s.projects.AddMember(ctx, &models.ProjectMember{
		ProjectID: p.ID,
		UserID:    ownerID,
		Role:      models.ProjectOwner,
		JoinedAt:  time.Now(),
	})

	return p, nil
}

func (s *projectService) GetByID(ctx context.Context, id, callerID uuid.UUID) (*models.Project, error) {
	p, err := s.projects.FindByID(ctx, id)
	if err != nil {
		return nil, ErrProjectNotFound
	}

	ok, _ := s.projects.IsMember(ctx, id, callerID)
	if !ok {
		return nil, ErrForbidden
	}
	return p, nil
}

func (s *projectService) ListForUser(ctx context.Context, userID uuid.UUID) ([]models.Project, error) {
	return s.projects.FindByMember(ctx, userID)
}

func (s *projectService) Update(ctx context.Context, id, callerID uuid.UUID, in UpdateProjectInput) (*models.Project, error) {
	p, err := s.projects.FindByID(ctx, id)
	if err != nil {
		return nil, ErrProjectNotFound
	}
	if p.OwnerID != callerID {
		return nil, ErrForbidden
	}

	if in.Name != nil {
		p.Name = *in.Name
	}
	if in.Description != nil {
		p.Description = *in.Description
	}
	if in.Color != nil {
		p.Color = *in.Color
	}

	return p, s.projects.Update(ctx, p)
}

func (s *projectService) Delete(ctx context.Context, id, callerID uuid.UUID) error {
	p, err := s.projects.FindByID(ctx, id)
	if err != nil {
		return ErrProjectNotFound
	}
	if p.OwnerID != callerID {
		return ErrForbidden
	}
	return s.projects.Delete(ctx, id)
}

func (s *projectService) InviteMember(ctx context.Context, projectID, callerID, userID uuid.UUID, role models.MemberRole) error {
	p, err := s.projects.FindByID(ctx, projectID)
	if err != nil {
		return ErrProjectNotFound
	}
	if p.OwnerID != callerID {
		return ErrForbidden
	}

	return s.projects.AddMember(ctx, &models.ProjectMember{
		ProjectID: projectID,
		UserID:    userID,
		Role:      role,
		JoinedAt:  time.Now(),
	})
}

func (s *projectService) RemoveMember(ctx context.Context, projectID, callerID, targetID uuid.UUID) error {
	p, err := s.projects.FindByID(ctx, projectID)
	if err != nil {
		return ErrProjectNotFound
	}
	if p.OwnerID != callerID && callerID != targetID {
		return ErrForbidden
	}
	return s.projects.RemoveMember(ctx, projectID, targetID)
}
