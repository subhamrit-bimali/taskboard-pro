package websocket

import (
	"sync"

	"github.com/gorilla/websocket"
	"go.uber.org/zap"
)

// Client represents a single WebSocket connection.
type Client struct {
	hub   *Hub
	conn  *websocket.Conn
	send  chan []byte
	rooms map[string]bool // rooms (project IDs) this client has joined
	mu    sync.RWMutex
}

// Hub maintains the set of active clients and broadcasts messages to rooms.
// All mutations go through channels to avoid race conditions.
type Hub struct {
	clients    map[*Client]bool
	rooms      map[string]map[*Client]bool // room -> set of clients
	broadcast  chan roomMessage
	register   chan *Client
	unregister chan *Client
	join       chan roomClient
	leave      chan roomClient
	mu         sync.RWMutex
	log        *zap.Logger
}

type roomMessage struct {
	room    string
	message []byte
}

type roomClient struct {
	client *Client
	room   string
}

func NewHub(log *zap.Logger) *Hub {
	return &Hub{
		clients:    make(map[*Client]bool),
		rooms:      make(map[string]map[*Client]bool),
		broadcast:  make(chan roomMessage, 256),
		register:   make(chan *Client),
		unregister: make(chan *Client),
		join:       make(chan roomClient, 64),
		leave:      make(chan roomClient, 64),
		log:        log,
	}
}

// Run processes all hub events in a single goroutine, making state mutations safe.
func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.mu.Lock()
			h.clients[client] = true
			h.mu.Unlock()

		case client := <-h.unregister:
			h.mu.Lock()
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				for room := range client.rooms {
					delete(h.rooms[room], client)
				}
				close(client.send)
			}
			h.mu.Unlock()

		case rc := <-h.join:
			h.mu.Lock()
			if h.rooms[rc.room] == nil {
				h.rooms[rc.room] = make(map[*Client]bool)
			}
			h.rooms[rc.room][rc.client] = true
			rc.client.mu.Lock()
			rc.client.rooms[rc.room] = true
			rc.client.mu.Unlock()
			h.mu.Unlock()

		case rc := <-h.leave:
			h.mu.Lock()
			if room, ok := h.rooms[rc.room]; ok {
				delete(room, rc.client)
			}
			rc.client.mu.Lock()
			delete(rc.client.rooms, rc.room)
			rc.client.mu.Unlock()
			h.mu.Unlock()

		case msg := <-h.broadcast:
			h.mu.RLock()
			for client := range h.rooms[msg.room] {
				select {
				case client.send <- msg.message:
				default:
					// slow client — drop and disconnect
					delete(h.rooms[msg.room], client)
					close(client.send)
				}
			}
			h.mu.RUnlock()
		}
	}
}

// Broadcast sends a message to all clients in the given room.
func (h *Hub) Broadcast(room string, message []byte) {
	h.broadcast <- roomMessage{room: room, message: message}
}

func (h *Hub) Register(c *Client)   { h.register <- c }
func (h *Hub) Unregister(c *Client) { h.unregister <- c }
func (h *Hub) Join(c *Client, room string) {
	h.join <- roomClient{client: c, room: room}
}
func (h *Hub) Leave(c *Client, room string) {
	h.leave <- roomClient{client: c, room: room}
}
