import { createPlayer, publicRoomState, handleGameEvent } from "./game-engine.js";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS }); }
function roomCode() { const bytes = new Uint8Array(5); crypto.getRandomValues(bytes); return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join(""); }

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") return json({ ok: true, service: "mafia-underworld", runtime: "cloudflare-workers" });

    if (url.pathname === "/api/lobby/create" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const name = String(body.name || "").trim().slice(0, 18);
      if (!name) return json({ error: "Zadej přezdívku." }, 400);
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = roomCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const response = await stub.fetch("https://room.internal/create", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ name, code }) });
        if (response.status === 201) return response;
        if (response.status !== 409) return response;
      }
      return json({ error: "Nepodařilo se vytvořit místnost. Zkus to znovu." }, 503);
    }

    const reconnectMatch = url.pathname.match(/^\/api\/lobby\/([A-Z0-9]{5})\/reconnect$/);
    if (reconnectMatch && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      return env.ROOMS.get(env.ROOMS.idFromName(reconnectMatch[1])).fetch("https://room.internal/reconnect", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) });
    }
    const wsMatch = url.pathname.match(/^\/ws\/([A-Z0-9]{5})$/);
    if (wsMatch) return env.ROOMS.get(env.ROOMS.idFromName(wsMatch[1])).fetch(new Request("https://room.internal/ws" + url.search, request));
    const joinMatch = url.pathname.match(/^\/api\/lobby\/([A-Z0-9]{5})\/join$/);
    if (joinMatch && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      return env.ROOMS.get(env.ROOMS.idFromName(joinMatch[1])).fetch("https://room.internal/join", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(body)
      });
    }
    const stateMatch = url.pathname.match(/^\/api\/lobby\/([A-Z0-9]{5})$/);
    if (stateMatch && request.method === "GET") {
      return env.ROOMS.get(env.ROOMS.idFromName(stateMatch[1])).fetch("https://room.internal/state");
    }
    return env.ASSETS.fetch(request);
  }
};

export class RoomDurableObject {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/create" && request.method === "POST") {
      if (await this.ctx.storage.get("room")) return json({ error: "Místnost už existuje." }, 409);
      const body = await request.json();
      const name = String(body.name || "").trim().slice(0, 18);
      if (!name) return json({ error: "Zadej přezdívku." }, 400);
      const player = createPlayer(crypto.randomUUID(), name);
      player.token = crypto.randomUUID();
      const room = { code: body.code, hostId: player.id, status: "lobby", players: [player], createdAt: Date.now() };
      await this.ctx.storage.put("room", room);
      return json({ code: room.code, playerId: player.id, playerToken: player.token, room }, 201);
    }

    if (url.pathname === "/state") {
      const room = await this.ctx.storage.get("room");
      return room ? json(room) : json({ error: "Místnost neexistuje." }, 404);
    }

    if (url.pathname === "/join" && request.method === "POST") {
      const room = await this.ctx.storage.get("room");
      if (!room) return json({ error: "Místnost neexistuje." }, 404);
      if (room.status !== "lobby") return json({ error: "Tato hra už začala." }, 409);
      if (room.players.length >= 10) return json({ error: "Místnost je plná." }, 409);
      const body = await request.json();
      const name = String(body.name || "").trim().slice(0, 18);
      if (!name) return json({ error: "Zadej přezdívku." }, 400);
      if (room.players.some(p => p.name.toLowerCase() === name.toLowerCase())) return json({ error: "Tato přezdívka už v místnosti je." }, 409);
      const player = createPlayer(crypto.randomUUID(), name);
      player.token = crypto.randomUUID();
      room.players.push(player);
      await this.ctx.storage.put("room", room);
      this.broadcast(room);
      return json({ playerId: player.id, playerToken: player.token, room }, 201);
    }

    if (url.pathname === "/reconnect" && request.method === "POST") {
      const room = await this.ctx.storage.get("room");
      if (!room) return json({ error: "Místnost neexistuje." }, 404);
      const body = await request.json().catch(() => ({}));
      const player = room.players.find(p => p.token && p.token === body.playerToken);
      if (!player) return json({ error: "Hráčský token není platný." }, 403);
      return json({ playerId: player.id, code: room.code });
    }

    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
      const room = await this.ctx.storage.get("room");
      if (!room) return json({ error: "Místnost neexistuje." }, 404);
      const params = new URL(request.url).searchParams;
      const playerId = params.get("playerId");
      const playerToken = params.get("playerToken");
      const player = room.players.find(p => p.id === playerId && (!playerToken || p.token === playerToken)) || room.players.find(p => p.token && p.token === playerToken);
      if (!player) return json({ error: "Hráč v místnosti neexistuje nebo token není platný." }, 403);
      const pair = new WebSocketPair();
      const client = pair[0], server = pair[1];
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ playerId: player.id });
      player.connected = true;
      await this.ctx.storage.put("room", room);
      server.send(JSON.stringify({ event: "room:state", payload: publicRoomState(room, player.id) }));
      this.broadcast(room);
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response("Not found", { status: 404 });
  }

  async webSocketMessage(ws, message) {
    let packet;
    try { packet = JSON.parse(message); }
    catch { ws.send(JSON.stringify({ event: "ui:error", payload: { message: "Neplatná zpráva." } })); return; }
    const attachment = ws.deserializeAttachment() || {};
    const room = await this.ctx.storage.get("room");
    if (!room) return;
    const player = room.players.find(p => p.id === attachment.playerId);
    if (!player) return;
    const actionId = String(packet.actionId || "");
    if (actionId) {
      player.actionIds = Array.isArray(player.actionIds) ? player.actionIds : [];
      if (player.actionIds.includes(actionId)) return;
      player.actionIds.push(actionId);
      if (player.actionIds.length > 100) player.actionIds.splice(0, player.actionIds.length - 100);
    }

    try {
      const result = handleGameEvent(room, attachment.playerId, packet.event, packet.payload || {}, (targetId, event, payload) => {
        for (const client of this.ctx.getWebSockets()) {
          const info = client.deserializeAttachment() || {};
          if (info.playerId === targetId) client.send(JSON.stringify({ event, payload }));
        }
      });
      if (result === "delete") await this.ctx.storage.delete("room");
      else await this.ctx.storage.put("room", room);
      this.broadcast(room);
      if (packet.event === "lobby:leave") ws.close(1000, "left");
    } catch (error) {
      ws.send(JSON.stringify({ event: "ui:error", payload: { message: error.message || "Akci se nepodařilo provést." } }));
    }
    return;
    ws.send(JSON.stringify({ event: "ui:error", payload: { message: "Tato herní akce ještě nebyla migrována." } }));
  }

  async webSocketClose(ws) {
    const attachment = ws.deserializeAttachment() || {};
    const room = await this.ctx.storage.get("room");
    if (!room) return;
    const player = room.players.find(p => p.id === attachment.playerId);
    if (player) {
      player.connected = false;
      await this.ctx.storage.put("room", room);
      this.broadcast(room);
    }
  }
  async webSocketError(ws) { await this.webSocketClose(ws); }
  broadcast(room) {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const attachment = ws.deserializeAttachment() || {};
        ws.send(JSON.stringify({ event: "room:state", payload: publicRoomState(room, attachment.playerId) }));
      } catch { /* socket already closed */ }
    }
  }
}
