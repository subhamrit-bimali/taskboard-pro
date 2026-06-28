package repositories

import (
	"context"
	"fmt"

	"github.com/google/uuid"
	"github.com/taskboard-pro/backend/internal/models"
	"gorm.io/gorm"
)

type TaskFilter struct {
	AssigneeID *uuid.UUID
	Priority   *models.Priority
	Label      string
	Search     string
	Page       int
	PageSize   int
}

type TaskRepository interface {
	Create(ctx context.Context, t *models.Task) error
	FindByID(ctx context.Context, id uuid.UUID) (*models.Task, error)
	FindByColumn(ctx context.Context, columnID uuid.UUID) ([]models.Task, error)
	FindByProject(ctx context.Context, projectID uuid.UUID, f TaskFilter) ([]models.Task, int64, error)
	Update(ctx context.Context, t *models.Task) error
	Move(ctx context.Context, taskID, targetColumnID uuid.UUID, position int) error
	Delete(ctx context.Context, id uuid.UUID) error
	AddComment(ctx context.Context, c *models.Comment) error
	GetComments(ctx context.Context, taskID uuid.UUID) ([]models.Comment, error)
}

type taskRepository struct {
	db *gorm.DB
}

func NewTaskRepository(db *gorm.DB) TaskRepository {
	return &taskRepository{db: db}
}

func (r *taskRepository) Create(ctx context.Context, t *models.Task) error {
	return r.db.WithContext(ctx).Create(t).Error
}

func (r *taskRepository) FindByID(ctx context.Context, id uuid.UUID) (*models.Task, error) {
	var t models.Task
	err := r.db.WithContext(ctx).
		Preload("Assignee").
		Preload("CreatedBy").
		Preload("Labels").
		Preload("Comments.User").
		Where("id = ?", id).
		First(&t).Error
	if err != nil {
		return nil, fmt.Errorf("find task: %w", err)
	}
	return &t, nil
}

func (r *taskRepository) FindByColumn(ctx context.Context, columnID uuid.UUID) ([]models.Task, error) {
	var tasks []models.Task
	err := r.db.WithContext(ctx).
		Preload("Assignee").
		Preload("Labels").
		Where("column_id = ?", columnID).
		Order("position asc").
		Find(&tasks).Error
	return tasks, err
}

func (r *taskRepository) FindByProject(ctx context.Context, projectID uuid.UUID, f TaskFilter) ([]models.Task, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.Task{}).
		Preload("Assignee").
		Preload("Labels").
		Where("project_id = ?", projectID)

	if f.AssigneeID != nil {
		q = q.Where("assignee_id = ?", f.AssigneeID)
	}
	if f.Priority != nil {
		q = q.Where("priority = ?", f.Priority)
	}
	if f.Search != "" {
		q = q.Where("title ILIKE ?", "%"+f.Search+"%")
	}

	var total int64
	q.Count(&total)

	page := f.Page
	if page < 1 {
		page = 1
	}
	pageSize := f.PageSize
	if pageSize < 1 {
		pageSize = 20
	}

	var tasks []models.Task
	err := q.Offset((page - 1) * pageSize).Limit(pageSize).Find(&tasks).Error
	return tasks, total, err
}

func (r *taskRepository) Update(ctx context.Context, t *models.Task) error {
	return r.db.WithContext(ctx).Save(t).Error
}

// Move changes a task's column and position within a transaction.
func (r *taskRepository) Move(ctx context.Context, taskID, targetColumnID uuid.UUID, position int) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// shift existing tasks down in the target column to make room
		if err := tx.Model(&models.Task{}).
			Where("column_id = ? AND position >= ?", targetColumnID, position).
			UpdateColumn("position", gorm.Expr("position + 1")).Error; err != nil {
			return err
		}
		return tx.Model(&models.Task{}).
			Where("id = ?", taskID).
			Updates(map[string]any{"column_id": targetColumnID, "position": position}).Error
	})
}

func (r *taskRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&models.Task{}, "id = ?", id).Error
}

func (r *taskRepository) AddComment(ctx context.Context, c *models.Comment) error {
	return r.db.WithContext(ctx).Create(c).Error
}

func (r *taskRepository) GetComments(ctx context.Context, taskID uuid.UUID) ([]models.Comment, error) {
	var comments []models.Comment
	err := r.db.WithContext(ctx).
		Preload("User").
		Where("task_id = ?", taskID).
		Order("created_at asc").
		Find(&comments).Error
	return comments, err
}
