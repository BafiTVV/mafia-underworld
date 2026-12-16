# Cloudflare migration

This branch contains the Cloudflare Workers backend and Durable Object game engine.

## Implemented
- Worker HTTP routes and health endpoint.
- Durable Object room persistence.
- Native browser WebSocket transport.
- Lobby creation/joining, ready state and host transfer.
- Game start, role assignment, character selection, card drawing/playing, defense, character abilities, turn progression and win checks.
- Per-player private state and private information events.

## Validation
The GitHub Actions workflow runs a Wrangler dry-run and a local multiplayer smoke test. The smoke test covers health, lobby creation/joining, WebSockets, ready state, game start, character selection, drawing and turn progression.

This does not replace full manual testing of every card, character ability, reconnect case or a real multi-device game. Keep this branch isolated from main until those checks pass.

Cloudflare Git integration trigger commit.
