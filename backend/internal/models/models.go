package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ─── Base ────────────────────────────────────────────────────────────────────

// Base embeds common fields using GORM hooks.
type Base struct {
	ID        uuid.UUID      `gorm:"type:uuid;primary_key" json:"id"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"` // soft-delete
}

func (b *Base) BeforeCreate(_ *gorm.DB) error {
	if b.ID == uuid.Nil {
		b.ID = uuid.New()
	}
	return nil
}

// ─── User ─────────────────────────────────────────────────────────────────────

type UserRole string

const (
	RoleAdmin  UserRole = "admin"
	RoleMember UserRole = "member"
)

type User struct {
	Base
	Name        string     `gorm:"not null" json:"name"`
	Email       string     `gorm:"uniqueIndex;not null" json:"email"`
	Password    string     `gorm:"not null" json:"-"` // never serialised
	Role        UserRole   `gorm:"default:member" json:"role"`
	AvatarURL   string     `json:"avatar_url"`
	LastLoginAt *time.Time `json:"last_login_at"`

	// associations
	OwnedProjects []Project       `gorm:"foreignKey:OwnerID" json:"-"`
	Memberships   []ProjectMember `gorm:"foreignKey:UserID" json:"-"`
	AssignedTasks []Task          `gorm:"foreignKey:AssigneeID" json:"-"`
	Comments      []Comment       `gorm:"foreignKey:UserID" json:"-"`
}

// ─── Project ──────────────────────────────────────────────────────────────────

type Project struct {
	Base
	Name        string `gorm:"not null" json:"name"`
	Description string `json:"description"`
	Key         string `gorm:"uniqueIndex;not null" json:"key"` // short key like "TBP"
	Color       string `gorm:"default:#6366f1" json:"color"`
	OwnerID     uuid.UUID `gorm:"type:uuid;not null" json:"owner_id"`

	Owner   User            `gorm:"foreignKey:OwnerID" json:"owner,omitempty"`
	Members []ProjectMember `gorm:"foreignKey:ProjectID" json:"members,omitempty"`
	Boards  []Board         `gorm:"foreignKey:ProjectID" json:"boards,omitempty"`
}

type MemberRole string

const (
	ProjectOwner  MemberRole = "owner"
	ProjectAdmin  MemberRole = "admin"
	ProjectViewer MemberRole = "viewer"
)

type ProjectMember struct {
	ID        uint       `gorm:"primaryKey;autoIncrement" json:"id"`
	ProjectID uuid.UUID  `gorm:"type:uuid;not null;index" json:"project_id"`
	UserID    uuid.UUID  `gorm:"type:uuid;not null" json:"user_id"`
	Role      MemberRole `gorm:"default:viewer" json:"role"`
	JoinedAt  time.Time  `json:"joined_at"`

	Project Project `gorm:"foreignKey:ProjectID" json:"-"`
	User    User    `gorm:"foreignKey:UserID" json:"user,omitempty"`
}

// ─── Board ────────────────────────────────────────────────────────────────────

type Board struct {
	Base
	ProjectID   uuid.UUID `gorm:"type:uuid;not null;index" json:"project_id"`
	Name        string    `gorm:"not null" json:"name"`
	Description string    `json:"description"`
	Position    int       `gorm:"default:0" json:"position"` // display order

	Project Project  `gorm:"foreignKey:ProjectID" json:"-"`
	Columns []Column `gorm:"foreignKey:BoardID;orderBy:position asc" json:"columns,omitempty"`
}

// ─── Column (Kanban list) ─────────────────────────────────────────────────────

type Column struct {
	Base
	BoardID  uuid.UUID `gorm:"type:uuid;not null;index" json:"board_id"`
	Name     string    `gorm:"not null" json:"name"`
	Position int       `gorm:"default:0" json:"position"`
	WIPLimit int       `json:"wip_limit"` // 0 means unlimited

	Board Board  `gorm:"foreignKey:BoardID" json:"-"`
	Tasks []Task `gorm:"foreignKey:ColumnID;orderBy:position asc" json:"tasks,omitempty"`
}

// ─── Task ─────────────────────────────────────────────────────────────────────

type Priority string

const (
	PriorityLow      Priority = "low"
	PriorityMedium   Priority = "medium"
	PriorityHigh     Priority = "high"
	PriorityCritical Priority = "critical"
)

type Task struct {
	Base
	ColumnID    uuid.UUID  `gorm:"type:uuid;not null;index" json:"column_id"`
	ProjectID   uuid.UUID  `gorm:"type:uuid;not null;index" json:"project_id"`
	AssigneeID  *uuid.UUID `gorm:"type:uuid" json:"assignee_id"`
	CreatedByID uuid.UUID  `gorm:"type:uuid;not null" json:"created_by_id"`

	Title       string    `gorm:"not null" json:"title"`
	Description string    `gorm:"type:text" json:"description"`
	Priority    Priority  `gorm:"default:medium" json:"priority"`
	Position    int       `gorm:"default:0" json:"position"`
	DueDate     *time.Time `json:"due_date"`
	StoryPoints int       `json:"story_points"`
	Labels      []Label   `gorm:"many2many:task_labels;" json:"labels,omitempty"`

	Column    Column    `gorm:"foreignKey:ColumnID" json:"-"`
	Assignee  *User     `gorm:"foreignKey:AssigneeID" json:"assignee,omitempty"`
	CreatedBy User      `gorm:"foreignKey:CreatedByID" json:"created_by,omitempty"`
	Comments  []Comment `gorm:"foreignKey:TaskID" json:"comments,omitempty"`
}

// ─── Label ────────────────────────────────────────────────────────────────────

type Label struct {
	Base
	ProjectID uuid.UUID `gorm:"type:uuid;not null;index" json:"project_id"`
	Name      string    `gorm:"not null" json:"name"`
	Color     string    `gorm:"default:#6366f1" json:"color"`
}

// ─── Comment ──────────────────────────────────────────────────────────────────

type Comment struct {
	Base
	TaskID  uuid.UUID `gorm:"type:uuid;not null;index" json:"task_id"`
	UserID  uuid.UUID `gorm:"type:uuid;not null" json:"user_id"`
	Content string    `gorm:"type:text;not null" json:"content"`
	Edited  bool      `gorm:"default:false" json:"edited"`

	Task Task `gorm:"foreignKey:TaskID" json:"-"`
	User User `gorm:"foreignKey:UserID" json:"user,omitempty"`
}

// ─── ActivityLog ──────────────────────────────────────────────────────────────

type ActivityLog struct {
	ID        uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	ProjectID uuid.UUID `gorm:"type:uuid;not null;index" json:"project_id"`
	UserID    uuid.UUID `gorm:"type:uuid;not null" json:"user_id"`
	Action    string    `gorm:"not null" json:"action"` // "task.created", "task.moved", etc.
	EntityID  string    `json:"entity_id"`
	EntityType string   `json:"entity_type"` // "task", "column", etc.
	Meta      string    `gorm:"type:jsonb" json:"meta"` // arbitrary JSON
	CreatedAt time.Time `json:"created_at"`

	User User `gorm:"foreignKey:UserID" json:"user,omitempty"`
}
