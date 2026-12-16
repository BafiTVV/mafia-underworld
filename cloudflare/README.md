# Cloudflare migration (work in progress)

This is the first isolated Cloudflare Workers backend layer.

## Added in this step
- Worker entry point and health endpoint.
- One Durable Object per lobby code.
- Persistent lobby creation, joining, ready state and WebSocket room broadcasts.
- Existing Express/Socket.IO server remains unchanged.

## Not migrated yet
- Game start and character selection.
- Card play, defense, character abilities and turn progression.
- Browser client transport (the current client still uses Socket.IO).

Do not deploy this Worker as the live game yet. The client transport and all game events must be migrated and tested first. The migration branch is isolated from main.
