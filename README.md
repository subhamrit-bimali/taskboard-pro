# TaskBoard Pro — Learning Project

A real-time collaborative project management platform (Jira/Trello style) built with **Angular 17** and **Go 1.22**.

---

## What you will learn

### Go Backend

| Concept | Where to find it |
|---|---|
| **Viper config** (env vars + YAML, 12-factor) | `internal/config/config.go` |
| **Zap structured logging** | `pkg/logger/logger.go` |
| **GORM** — models, hooks, soft-delete, relations, transactions | `internal/models/models.go`, `repositories/` |
| **Repository pattern** with interfaces | `internal/repositories/` |
| **Service layer** (business logic) | `internal/services/` |
| **Gin** HTTP router, groups, middleware chain | `cmd/server/main.go` |
| **JWT** generation + validation (golang-jwt) | `pkg/auth/jwt.go` |
| **bcrypt** password hashing | `internal/services/auth_service.go` |
| **Redis deny-list** for logout / token revocation | `internal/services/auth_service.go` |
| **Gorilla WebSocket** — hub/client pattern | `internal/websocket/` |
| **Goroutines & channels** — hub event loop | `internal/websocket/hub.go` |
| **Mutex + RWMutex** — concurrency-safe hub state | `internal/websocket/hub.go` |
| **Context propagation** | all handlers + repositories |
| **Graceful shutdown** | `cmd/server/main.go` |
| **Functional options / error wrapping** | throughout |
| **Rate limiting** (golang.org/x/time/rate) | `internal/middleware/middleware.go` |
| **CORS middleware** (gin-contrib/cors) | `cmd/server/main.go` |
| **Multi-stage Docker build** | `backend/Dockerfile` |

### Angular Frontend

| Concept | Where to find it |
|---|---|
| **Standalone components** (Angular 17) | every component |
| **Signals + computed()** | `auth.service.ts`, `board.component.ts` |
| **NgRx Store** — actions, reducers, effects, selectors | `src/app/store/` |
| **NgRx Entity** — normalised state adapter | `tasks.reducer.ts` |
| **NgRx Effects** — async side effects | `auth.effects.ts`, `tasks.effects.ts` |
| **Functional HTTP interceptors** | `core/interceptors/` |
| **Silent token refresh** on 401 | `auth.interceptor.ts` |
| **Route guards** (canActivate, guest, admin) | `core/guards/auth.guard.ts` |
| **Lazy-loaded routes** | `app.routes.ts` |
| **Reactive Forms** + `FormBuilder` | `login.component.ts`, `register.component.ts` |
| **Custom validators** (mustMatch, projectKey, hexColor, futureDate) | `shared/validators/` |
| **Angular CDK Drag & Drop** | `board.component.ts` |
| **Angular Material** (Card, Sidenav, Form, Dialog, Chips…) | all feature components |
| **Custom pipes** (PriorityColorPipe, TimeAgoPipe) | `shared/pipes/` |
| **Custom directives** (AutoFocus, ClickOutside) | `shared/directives/` |
| **WebSocket service** with auto-reconnect (rxjs/webSocket) | `core/services/websocket.service.ts` |
| **RxJS** — switchMap, mergeMap, exhaustMap, retryWhen, takeUntil | throughout |
| **Nginx SPA config** + reverse proxy | `nginx.conf` |

---

## Project structure

```
taskboard-pro/
├── backend/
│   ├── cmd/server/main.go           ← entry point, DI wiring
│   ├── internal/
│   │   ├── config/                  ← Viper config
│   │   ├── database/                ← GORM + Redis setup
│   │   ├── handlers/                ← HTTP handlers (Gin)
│   │   ├── middleware/              ← Auth, logger, rate-limit, recovery
│   │   ├── models/                  ← GORM models
│   │   ├── repositories/            ← Data access layer
│   │   ├── services/                ← Business logic
│   │   └── websocket/               ← WS hub + client pump
│   └── pkg/
│       ├── auth/                    ← JWT manager
│       └── logger/                  ← Zap factory
│
└── frontend/
    └── src/app/
        ├── core/
        │   ├── guards/              ← authGuard, guestGuard, adminGuard
        │   ├── interceptors/        ← authInterceptor, errorInterceptor
        │   ├── models/              ← TypeScript interfaces
        │   └── services/            ← AuthService, ProjectService, TaskService, WebSocketService
        ├── features/
        │   ├── auth/                ← Login, Register (standalone)
        │   ├── boards/              ← Kanban board with CDK drag-drop
        │   └── dashboard/           ← Project overview
        ├── shared/
        │   ├── directives/          ← AutoFocus, ClickOutside
        │   ├── pipes/               ← PriorityColor, TimeAgo
        │   └── validators/          ← mustMatch, projectKey, hexColor, futureDate
        └── store/
            ├── auth/                ← NgRx slice (actions/reducer/effects/selectors)
            └── tasks/               ← NgRx slice with Entity adapter
```

---

## Quick start

### Prerequisites
- Go 1.22+
- Node 20+
- Docker + Docker Compose

### With Docker (recommended)

```bash
cd taskboard-pro
docker compose up
# Frontend: http://localhost:4200
# Backend:  http://localhost:8080
```

### Manually

**Backend:**
```bash
cd backend
cp .env.example .env       # fill in DB/Redis credentials
go mod tidy
go run ./cmd/server
```

**Frontend:**
```bash
cd frontend
npm install
npm start                  # http://localhost:4200
```

---

## API Reference

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | ✗ | Create account |
| POST | `/api/v1/auth/login` | ✗ | Get token pair |
| POST | `/api/v1/auth/refresh` | ✗ | Refresh access token |
| POST | `/api/v1/auth/logout` | ✓ | Revoke token |
| GET  | `/api/v1/auth/me` | ✓ | Current user |
| CRUD | `/api/v1/projects` | ✓ | Project management |
| POST | `/api/v1/projects/:id/members` | ✓ | Invite member |
| CRUD | `/api/v1/tasks` | ✓ | Task management |
| POST | `/api/v1/tasks/:id/move` | ✓ | Move task (drag-drop) |
| POST | `/api/v1/tasks/:id/comments` | ✓ | Add comment |
| WS   | `/ws` | ✓ | Real-time events |

---

## Key learning exercises

1. **Add board CRUD** — implement `BoardService` + handler following the same project pattern
2. **Add activity log** — the `ActivityLog` model exists; wire it up in task service
3. **Add file attachments** — multipart upload endpoint in Go + presigned S3 URLs
4. **Add notifications** — extend the WebSocket hub to deliver personal messages
5. **Write tests** — use `mockgen` to mock repositories and test services in isolation
6. **Add Redis caching** — cache `GET /projects` responses with a 30s TTL
