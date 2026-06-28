package logger

import (
	"os"

	"go.uber.org/zap"
	"go.uber.org/zap/zapcore"
)

// New returns a production-ready structured logger.
// In development (mode != "release") it outputs human-readable console lines.
func New(mode string) (*zap.Logger, error) {
	var cfg zap.Config
	if mode == "release" {
		cfg = zap.NewProductionConfig()
	} else {
		cfg = zap.NewDevelopmentConfig()
		cfg.EncoderConfig.EncodeLevel = zapcore.CapitalColorLevelEncoder
	}

	cfg.OutputPaths = []string{"stdout"}
	cfg.ErrorOutputPaths = []string{"stderr"}

	log, err := cfg.Build(zap.AddCallerSkip(0))
	if err != nil {
		return nil, err
	}
	return log, nil
}

// FromEnv is a convenience wrapper that reads TASKBOARD_SERVER_MODE.
func FromEnv() *zap.Logger {
	mode := os.Getenv("TASKBOARD_SERVER_MODE")
	log, _ := New(mode)
	return log
}
