package services

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"github.com/taskboard-pro/backend/internal/models"
	"github.com/taskboard-pro/backend/internal/repositories"
	"github.com/taskboard-pro/backend/pkg/auth"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

var (
	ErrUserNotFound    = errors.New("user not found")
	ErrEmailTaken      = errors.New("email already taken")
	ErrInvalidPassword = errors.New("invalid password")
	ErrTokenRevoked    = errors.New("token has been revoked")
)

type RegisterInput struct {
	Name     string `json:"name"     binding:"required,min=2,max=100"`
	Email    string `json:"email"    binding:"required,email"`
	Password string `json:"password" binding:"required,min=8"`
}

type LoginInput struct {
	Email    string `json:"email"    binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type AuthService interface {
	Register(ctx context.Context, in RegisterInput) (*models.User, *auth.TokenPair, error)
	Login(ctx context.Context, in LoginInput) (*models.User, *auth.TokenPair, error)
	Refresh(ctx context.Context, refreshToken string) (*auth.TokenPair, error)
	Logout(ctx context.Context, accessToken string) error
	GetUserByID(ctx context.Context, id uuid.UUID) (*models.User, error)
}

type authService struct {
	users    repositories.UserRepository
	jwtMgr   *auth.Manager
	rdb      *redis.Client
	tokenTTL time.Duration
}

func NewAuthService(users repositories.UserRepository, jwtMgr *auth.Manager, rdb *redis.Client, accessTTL time.Duration) AuthService {
	return &authService{users: users, jwtMgr: jwtMgr, rdb: rdb, tokenTTL: accessTTL}
}

func (s *authService) Register(ctx context.Context, in RegisterInput) (*models.User, *auth.TokenPair, error) {
	// Check uniqueness
	_, err := s.users.FindByEmail(ctx, in.Email)
	if err == nil {
		return nil, nil, ErrEmailTaken
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil, fmt.Errorf("check email: %w", err)
	}

	hashed, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, nil, fmt.Errorf("hash password: %w", err)
	}

	user := &models.User{
		Name:     in.Name,
		Email:    in.Email,
		Password: string(hashed),
		Role:     models.RoleMember,
	}

	if err := s.users.Create(ctx, user); err != nil {
		return nil, nil, err
	}

	tokens, err := s.jwtMgr.GenerateTokenPair(user.ID, user.Email, string(user.Role))
	if err != nil {
		return nil, nil, err
	}

	return user, tokens, nil
}

func (s *authService) Login(ctx context.Context, in LoginInput) (*models.User, *auth.TokenPair, error) {
	user, err := s.users.FindByEmail(ctx, in.Email)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil, ErrUserNotFound
		}
		return nil, nil, err
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(in.Password)); err != nil {
		return nil, nil, ErrInvalidPassword
	}

	now := time.Now()
	user.LastLoginAt = &now
	_ = s.users.Update(ctx, user)

	tokens, err := s.jwtMgr.GenerateTokenPair(user.ID, user.Email, string(user.Role))
	if err != nil {
		return nil, nil, err
	}

	return user, tokens, nil
}

func (s *authService) Refresh(ctx context.Context, refreshToken string) (*auth.TokenPair, error) {
	claims, err := s.jwtMgr.Validate(refreshToken)
	if err != nil {
		return nil, fmt.Errorf("invalid refresh token: %w", err)
	}
	if claims.TokenType != auth.RefreshToken {
		return nil, errors.New("not a refresh token")
	}

	user, err := s.users.FindByID(ctx, claims.UserID)
	if err != nil {
		return nil, ErrUserNotFound
	}

	return s.jwtMgr.GenerateTokenPair(user.ID, user.Email, string(user.Role))
}

// Logout adds the access token to a Redis deny-list until it naturally expires.
func (s *authService) Logout(ctx context.Context, accessToken string) error {
	claims, err := s.jwtMgr.Validate(accessToken)
	if err != nil {
		return nil // already invalid; nothing to do
	}
	ttl := time.Until(claims.ExpiresAt.Time)
	key := "revoked:" + accessToken
	return s.rdb.Set(ctx, key, 1, ttl).Err()
}

func (s *authService) GetUserByID(ctx context.Context, id uuid.UUID) (*models.User, error) {
	return s.users.FindByID(ctx, id)
}
