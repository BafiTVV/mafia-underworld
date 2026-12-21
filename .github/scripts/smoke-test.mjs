import assert from "node:assert/strict";
import { Script } from "node:vm";

const base = "http://127.0.0.1:8787";
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function until(fn, label, timeout = 15000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try { const value = await fn(); if (value) return value; } catch (error) { last = error; }
    await wait(250);
  }
  throw new Error(`Timeout waiting for ${label}: ${last?.message || "no result"}`);
}

async function post(path, body) {
  const response = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  assert.equal(response.ok, true, data.error || `POST ${path} failed`);
  return data;
}

async function assertSocketRejectsMissingToken(code, playerId) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/ws/${code}?playerId=${encodeURIComponent(playerId)}`);
  const result = await new Promise(resolve => {
    const timer = setTimeout(() => resolve("timeout"), 3000);
    ws.addEventListener("open", () => { clearTimeout(timer); resolve("opened"); }, { once: true });
    ws.addEventListener("error", () => { clearTimeout(timer); resolve("rejected"); }, { once: true });
    ws.addEventListener("close", () => { clearTimeout(timer); resolve("closed"); }, { once: true });
  });
  try { ws.close(); } catch {}
  assert.notEqual(result, "opened", "WebSocket must reject a connection without a player token");
}

function connect(code, playerId, playerToken) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/ws/${code}?playerId=${playerId}&playerToken=${encodeURIComponent(playerToken)}`);
  const messages = [];
  const waiters = [];
  ws.addEventListener("message", event => {
    const packet = JSON.parse(event.data);
    messages.push(packet);
    for (let i = waiters.length - 1; i >= 0; i--) {
      if (waiters[i].predicate(packet)) {
        const waiter = waiters.splice(i, 1)[0];
        clearTimeout(waiter.timer);
        waiter.resolve(packet.payload);
      }
    }
  });
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("WebSocket open timed out")), 10000);
    ws.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener("error", () => { clearTimeout(timer); reject(new Error("WebSocket failed")); }, { once: true });
  });
  return {
    ws, messages, ready,
    send(event, payload = {}) { ws.send(JSON.stringify({ event, payload })); },
    next(predicate, timeout = 10000) {
      const existing = [...messages].reverse().find(predicate);
      if (existing) return Promise.resolve(existing.payload);
      return new Promise((resolve, reject) => {
        const waiter = { predicate, resolve, reject, timer: setTimeout(() => {
          const i = waiters.indexOf(waiter); if (i >= 0) waiters.splice(i, 1);
          reject(new Error("Timed out waiting for WebSocket event"));
        }, timeout) };
        waiters.push(waiter);
      });
    },
    close() { try { ws.close(); } catch {} }
  };
}

await until(async () => (await fetch(base + "/health")).ok, "Worker health");
const page = await (await fetch(base + "/")).text();
const inlineScript = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
assert.ok(inlineScript, "The browser client script should be present");
new Script(inlineScript, { filename: "public/index.html:inline-script" });
const browserData = await (await fetch(base + "/game-data.js")).text();
new Script(browserData, { filename: "public/game-data.js" });
assert.match(browserData, /window\.GAME_DATA\s*=/, "Browser game data should use the global export");

const created = await post("/api/lobby/create", { name: "SmokeHost" });
await assertSocketRejectsMissingToken(created.code, created.playerId);\nconst clients = [];
const host = connect(created.code, created.playerId, created.playerToken);
clients.push(host);
await host.ready;
await host.next(p => p.event === "room:state");

for (let i = 1; i < 4; i++) {
  const joined = await post(`/api/lobby/${created.code}/join`, { name: `SmokePlayer${i}` });
  const client = connect(created.code, joined.playerId, joined.playerToken);
  clients.push(client);
  await client.ready;
  await client.next(p => p.event === "room:state");
}

for (let i = 1; i < clients.length; i++) {
  clients[i].send("lobby:ready");
  await clients[0].next(p => p.event === "room:state" && p.payload.players.filter(x => x.ready).length >= i);
}
clients[0].send("game:start");
let states = await Promise.all(clients.map(c => c.next(p => p.event === "room:state" && p.payload.status === "character-select")));
assert.equal(states.length, 4);

for (let i = 0; i < clients.length; i++) {
  const state = await clients[i].next(p => p.event === "room:state" && p.payload.status === "character-select");
  const choices = state.game.characterChoices;
  assert.equal(choices.length, 3, "Each player should receive three character choices");
  clients[i].send("character:choose", { characterName: choices[0][0] });
  await clients[0].next(p => p.event === "room:state" && p.payload.players.filter(x => x.character).length >= i + 1);
}

states = await Promise.all(clients.map(c => c.next(p => p.event === "room:state" && p.payload.status === "playing")));
assert.equal(states.length, 4);
const currentId = states[0].game.turnPlayerId;
const currentIndex = states[0].players.findIndex(p => p.id === currentId);
assert.ok(currentIndex >= 0, "A current player should be selected");
clients[currentIndex].send("game:draw");
const actionState = await clients[currentIndex].next(p => p.event === "room:state" && p.payload.game?.phase === "action");
assert.equal(actionState.game.phase, "action");
clients[currentIndex].send("turn:end");
const nextState = await clients[currentIndex].next(p => p.event === "room:state" && p.payload.game?.phase === "draw" && p.payload.game.turnPlayerId !== currentId);
assert.notEqual(nextState.game.turnPlayerId, currentId);

for (const client of clients) client.close();
console.log("PASS: health, create/join, WebSockets, ready, game start, character selection, draw and turn progression.");
