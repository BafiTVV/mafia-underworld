# Cloudflare migration

The migration branch now contains a Cloudflare Workers backend and a Durable Object game engine.

## Implemented
- Worker HTTP routes and health endpoint.
- Durable Object room persistence.
- Native browser WebSocket transport (Socket.IO removed from this branch's browser client).
- Lobby creation/joining, ready state and host transfer.
- Game start, hidden role assignment, character selection, card drawing/playing, defense, character abilities, turn progression and win checks.
- Per-player private state and private character information events.

## Important
This is a migration implementation, not yet production-verified. Run the Wrangler local tests and a multiplayer browser test with 4 real players before enabling deployment. The existing Node/Express server remains in server.js; the shared CommonJS game data module is intentionally preserved for it.
