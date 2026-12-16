import { createPlayer, publicRoomState, handleGameEvent } from "./game-engine.js";
import { cardDefs, characters, roles } from "./game-data.js";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS }); }
function b64url(bytes) { let binary=""; for (const b of bytes) binary+=String.fromCharCode(b); return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,""); }
function unb64url(value) { const raw=atob(value.replace(/-/g,"+").replace(/_/g,"/")); return Uint8Array.from(raw,c=>c.charCodeAt(0)); }
async function signDevPayload(payload, secret) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const body=b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig=b64url(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(body))));
  return body+"."+sig;
}
async function verifyDevToken(token, secret) {
  if(!token||!secret)return false;
  try {
    const [body,sig]=token.split(".");
    const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("HMAC",key,unb64url(sig),new TextEncoder().encode(body)))return false;
    const payload=JSON.parse(new TextDecoder().decode(unb64url(body)));
    return payload.exp>Date.now()&&payload.scope==="mafia-dev";
  } catch { return false; }
}
async function devAuthorized(request, env) {
  const token=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"")||new URL(request.url).searchParams.get("devSession");
  return verifyDevToken(token,env.DEV_SECRET);
}
function roomCode() { const bytes = new Uint8Array(5); crypto.getRandomValues(bytes); return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join(""); }

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") return json({ ok: true, service: "mafia-underworld", runtime: "cloudflare-workers" });
    if (url.pathname === "/api/dev/status") return json({ configured: !!(env.DEV_USERNAME && env.DEV_PASSWORD && env.DEV_SECRET), username: !!env.DEV_USERNAME, password: !!env.DEV_PASSWORD, secret: !!env.DEV_SECRET, environment: env.ENVIRONMENT || "unknown" });
    if (url.pathname === "/api/dev/auth" && request.method === "POST") {
      const body=await request.json().catch(()=>({}));
      if(!env.DEV_USERNAME||!env.DEV_PASSWORD||!env.DEV_SECRET) return json({error:"Dev režim není nakonfigurován. Nastav DEV_USERNAME, DEV_PASSWORD a DEV_SECRET v Cloudflare Worker secrets."},503);
      if(String(body.username||"")!==env.DEV_USERNAME||String(body.password||"")!==env.DEV_PASSWORD) return json({error:"Neplatné přihlašovací údaje."},401);
      const token=await signDevPayload({scope:"mafia-dev",exp:Date.now()+6*60*60*1000},env.DEV_SECRET);
      return json({token,expiresIn:21600});
    }
    if (url.pathname === "/api/dev/create" && request.method === "POST") {
      if(!await devAuthorized(request,env)) return json({error:"Dev relace vypršela nebo není platná."},401);
      const body=await request.json().catch(()=>({}));
      const count=Math.max(4,Math.min(10,Number(body.count)||4));
      for(let attempt=0;attempt<8;attempt++){
        const code=roomCode();
        const response=await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch("https://room.internal/dev-create",{method:"POST",headers:JSON_HEADERS,body:JSON.stringify({code,count})});
        if(response.status===201)return response;
        if(response.status!==409)return response;
      }
      return json({error:"Testovací místnost se nepodařila vytvořit."},503);
    }
    const devActionMatch=url.pathname.match(/^\/api\/dev\/([A-Z0-9]{5})\/action$/);
    if(devActionMatch&&request.method==="POST"){
      if(!await devAuthorized(request,env))return json({error:"Dev relace vypršela nebo není platná."},401);
      const body=await request.json().catch(()=>({}));
      return env.ROOMS.get(env.ROOMS.idFromName(devActionMatch[1])).fetch("https://room.internal/dev-action",{method:"POST",headers:JSON_HEADERS,body:JSON.stringify(body)});
    }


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
    if (wsMatch) {
      const params=new URLSearchParams(url.search);
      const devToken=params.get("devSession");
      if(devToken){
        if(!await verifyDevToken(devToken,env.DEV_SECRET))return json({error:"Dev relace není platná."},403);
        params.set("dev","1");
      }
      return env.ROOMS.get(env.ROOMS.idFromName(wsMatch[1])).fetch(new Request("https://room.internal/ws?"+params.toString(),request));
    }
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
    if (url.pathname === "/dev-create" && request.method === "POST") {
      if(await this.ctx.storage.get("room"))return json({error:"Místnost už existuje."},409);
      const body=await request.json().catch(()=>({}));
      const count=Math.max(4,Math.min(10,Number(body.count)||4));
      const host=createPlayer(crypto.randomUUID(),"Baf");
      host.token=crypto.randomUUID();
      const players=[host];
      for(let i=2;i<=count;i++){const bot=createPlayer(crypto.randomUUID(),"Testovací hráč "+i);bot.isBot=true;bot.ready=true;players.push(bot);}
      const room={code:body.code,hostId:host.id,status:"lobby",players,devMode:true,createdAt:Date.now()};
      await this.ctx.storage.put("room",room);
      return json({code:room.code,playerId:host.id,playerToken:host.token},201);
    }
    if (url.pathname === "/dev-action" && request.method === "POST") {
      const room=await this.ctx.storage.get("room");
      if(!room||!room.devMode)return json({error:"Toto není testovací místnost."},404);
      const body=await request.json().catch(()=>({}));
      const target=room.players.find(p=>p.id===body.playerId);
      if(body.action==="reset"||body.action==="restart"){
        for(const p of room.players){const id=p.id,name=p.name,token=p.token,isBot=!!p.isBot,ready=isBot;Object.assign(p,createPlayer(id,name),{token,isBot,ready});}
        room.status="lobby";delete room.game;await this.ctx.storage.put("room",room);this.broadcast(room);return json({ok:true});
      }
      if(!target)return json({error:"Testovací hráč nebyl nalezen."},404);
      if(!room.game)return json({error:"Nejdřív spusť testovací partii."},409);
      if(body.action==="add-card"){
        const definition=cardDefs.find(c=>c.name===body.cardName);
        if(!definition)return json({error:"Tato karta neexistuje."},400);
        target.hand.push({...definition,id:crypto.randomUUID(),value:2+Math.floor(Math.random()*13)});
      } else if(body.action==="set-health"){
        const hp=Number(body.hp);if(!Number.isFinite(hp)||hp<0||hp>20)return json({error:"Životy musí být v rozsahu 0 až 20."},400);
        target.hp=hp;if(hp>0)target.alive=true;else target.alive=false;
      } else if(body.action==="set-role"){
        if(!Object.prototype.hasOwnProperty.call(roles,body.role))return json({error:"Neznámá role."},400);
        target.role=body.role;target.bonus=body.role==="Don";
      } else if(body.action==="set-character"){
        const character=characters.find(c=>c[0]===body.characterName);
        if(!character)return json({error:"Neznámá postava."},400);
        if(room.game.players.some(p=>p.id!==target.id&&p.character?.[0]===character[0]))return json({error:"Tuto postavu už má jiný hráč."},409);
        target.character=character;target.maxHp=character[1];target.hp=Math.min(Math.max(1,target.hp||character[1]),target.maxHp+(target.role==="Don"?1:0));target.alive=true;
      } else return json({error:"Neznámá testovací akce."},400);
      await this.ctx.storage.put("room",room);this.broadcast(room);return json({ok:true});
    }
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
      const devView=params.get("dev")==="1"&&room.devMode;
      const player = devView?room.players.find(p=>p.id===playerId):room.players.find(p => p.id === playerId && (!playerToken || p.token === playerToken)) || room.players.find(p => p.token && p.token === playerToken);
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
