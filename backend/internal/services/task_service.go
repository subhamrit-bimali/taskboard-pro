package services

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/google/uuid"
	"github.com/taskboard-pro/backend/internal/models"
	"github.com/taskboard-pro/backend/internal/repositories"
	"github.com/taskboard-pro/backend/internal/websocket"
)

type CreateTaskInput struct {
	ColumnID    uuid.UUID        `json:"column_id"    binding:"required"`
	ProjectID   uuid.UUID        `json:"project_id"   binding:"required"`
	Title       string           `json:"title"        binding:"required,min=1,max=255"`
	Description string           `json:"description"`
	Priority    models.Priority  `json:"priority"`
	AssigneeID  *uuid.UUID       `json:"assignee_id"`
	DueDate     *string          `json:"due_date"` // RFC3339
	StoryPoints int              `json:"story_points"`
}

type MoveTaskInput struct {
	TargetColumnID uuid.UUID `json:"target_column_id" binding:"required"`
	Position       int       `json:"position"`
}

type TaskService interface {
	Create(ctx context.Context, creatorID uuid.UUID, in CreateTaskInput) (*models.Task, error)
	GetByID(ctx context.Context, id uuid.UUID) (*models.Task, error)
	GetByProject(ctx context.Context, projectID uuid.UUID, f repositories.TaskFilter) ([]models.Task, int64, error)
	Update(ctx context.Context, id uuid.UUID, updates map[string]any) (*models.Task, error)
	Move(ctx context.Context, taskID uuid.UUID, in MoveTaskInput) error
	Delete(ctx context.Context, id uuid.UUID) error
	AddComment(ctx context.Context, taskID, userID uuid.UUID, content string) (*models.Comment, error)
}

type taskService struct {
	tasks  repositories.TaskRepository
	hub    *websocket.Hub
}

func NewTaskService(tasks repositories.TaskRepository, hub *websocket.Hub) TaskService {
	return &taskService{tasks: tasks, hub: hub}
}

func (s *taskService) Create(ctx context.Context, creatorID uuid.UUID, in CreateTaskInput) (*models.Task, error) {
	priority := in.Priority
	if priority == "" {
		priority = models.PriorityMedium
	}

	t := &models.Task{
		ColumnID:    in.ColumnID,
		ProjectID:   in.ProjectID,
		CreatedByID: creatorID,
		Title:       in.Title,
		Description: in.Description,
		Priority:    priority,
		AssigneeID:  in.AssigneeID,
		StoryPoints: in.StoryPoints,
	}

	if err := s.tasks.Create(ctx, t); err != nil {
		return nil, fmt.Errorf("create task: %w", err)
	}

	// Broadcast to project room via WebSocket
	s.broadcastEvent(in.ProjectID.String(), "task.created", t)

	return t, nil
}

func (s *taskService) GetByID(ctx context.Context, id uuid.UUID) (*models.Task, error) {
	return s.tasks.FindByID(ctx, id)
}

func (s *taskService) GetByProject(ctx context.Context, projectID uuid.UUID, f repositories.TaskFilter) ([]models.Task, int64, error) {
	return s.tasks.FindByProject(ctx, projectID, f)
}

func (s *taskService) Update(ctx context.Context, id uuid.UUID, updates map[string]any) (*models.Task, error) {
	t, err := s.tasks.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if title, ok := updates["title"].(string); ok {
		t.Title = title
	}
	if desc, ok := updates["description"].(string); ok {
		t.Description = desc
	}
	if p, ok := updates["priority"].(string); ok {
		t.Priority = models.Priority(p)
	}

	if err := s.tasks.Update(ctx, t); err != nil {
		return nil, err
	}

	s.broadcastEvent(t.ProjectID.String(), "task.updated", t)
	return t, nil
}

func (s *taskService) Move(ctx context.Context, taskID uuid.UUID, in MoveTaskInput) error {
	t, err := s.tasks.FindByID(ctx, taskID)
	if err != nil {
		return err
	}

	if err := s.tasks.Move(ctx, taskID, in.TargetColumnID, in.Position); err != nil {
		return err
	}

	s.broadcastEvent(t.ProjectID.String(), "task.moved", map[string]any{
		"task_id":          taskID,
		"target_column_id": in.TargetColumnID,
		"position":         in.Position,
	})
	return nil
}

func (s *taskService) Delete(ctx context.Context, id uuid.UUID) error {
	t, err := s.tasks.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.tasks.Delete(ctx, id); err != nil {
		return err
	}
	s.broadcastEvent(t.ProjectID.String(), "task.deleted", map[string]any{"task_id": id})
	return nil
}

func (s *taskService) AddComment(ctx context.Context, taskID, userID uuid.UUID, content string) (*models.Comment, error) {
	c := &models.Comment{
		TaskID:  taskID,
		UserID:  userID,
		Content: content,
	}
	if err := s.tasks.AddComment(ctx, c); err != nil {
		return nil, err
	}

	t, _ := s.tasks.FindByID(ctx, taskID)
	if t != nil {
		s.broadcastEvent(t.ProjectID.String(), "task.commented", c)
	}
	return c, nil
}

func (s *taskService) broadcastEvent(room, event string, payload any) {
	data, _ := json.Marshal(map[string]any{
		"event":   event,
		"payload": payload,
	})
	s.hub.Broadcast(room, data)
}
