package database

import (
	"context"
	"fmt"

	"github.com/redis/go-redis/v9"
	"github.com/taskboard-pro/backend/internal/config"
	"go.uber.org/zap"
)

func ConnectRedis(cfg config.RedisConfig, log *zap.Logger) (*redis.Client, error) {
	rdb := redis.NewClient(&redis.Options{
		Addr:     fmt.Sprintf("%s:%d", cfg.Host, cfg.Port),
		Password: cfg.Password,
		DB:       cfg.DB,
	})

	if err := rdb.Ping(context.Background()).Err(); err != nil {
		return nil, fmt.Errorf("redis ping: %w", err)
	}

	log.Info("redis connected", zap.String("host", cfg.Host))
	return rdb, nil
}
