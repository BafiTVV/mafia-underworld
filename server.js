'use strict';
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { characters, roles, roleSets, cardDefs } = require('./shared/gameData');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true, service: 'mafia-underworld', rooms: rooms.size }));
const rooms = new Map();
const socketRoom = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode = () => Array.from({length:5},()=>alphabet[Math.floor(Math.random()*alphabet.length)]).join('');
const uid = () => Math.random().toString(36).slice(2,10);
const shuffle = a => { const x=[...a]; for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];} return x; };
const cloneCard = d => ({...d,id:uid()});
function makeDeck(){ const tuned=cardDefs.map(c=>({...c}));
  // Initial balance pass: fewer high-impact steals/events, more answers to attacks.
  const qty={Přepadení:5,Přestřelka:3,Zúčtování:4,Překvapení:3,Zásah:3,Krytí:8,Úhyb:4,'Pevná obrana':3,Revolver:3,Brokovnice:1,Puška:2,'Automatická pistole':2,'Lovecká puška':1,'Neprůstřelná vesta':2,'Únikové auto':2,'Luxusní hodinky':1,'Osobní strážce':2,Trezor:1,Úplatek:2,Výměna:2,Sabotáž:2,Zásoby:3,'Černý trh':2,Dohoda:1,Příležitost:2,Spojenectví:2,'Druhá šance':3,'Nouzové zásoby':2,Zrada:1,Přeskupení:2,'Výpadek proudu':1,'Policejní razie':1,Panika:2,'Klid před bouří':1,'Černý pátek':1};
  const out=[]; for(const d of tuned){const n=qty[d.name]??d.qty;for(let i=0;i<n;i++)out.push(cloneCard(d));} return shuffle(out);
}
function roomOf(socket){const code=socketRoom.get(socket.id); return code?rooms.get(code):null;}
function playerOf(room,socket){return room?.players.find(p=>p.socketId===socket.id)||null;}
function sendError(socket,message){socket.emit('ui:error',{message});}
function emitRoom(room){for(const p of room.players){const s=io.sockets.sockets.get(p.socketId);if(s)s.emit('room:state',publicState(room,p));}}
function publicState(room,viewer){
 const g=room.game;
 return {code:room.code,hostId:room.hostId,status:room.status,players:room.players.map(p=>({id:p.id,name:p.name,ready:p.ready,connected:!!io.sockets.sockets.get(p.socketId),isHost:p.id===room.hostId,character:p.character?{name:p.character[0],hp:p.character[1],title:p.character[2],ability:p.character[3],portrait:`/assets/characters/character-${String(characters.findIndex(c=>c[0]===p.character[0])+1).padStart(2,'0')}.webp`}:null,alive:p.alive!==false,hp:p.hp,maxHp:p.max,handCount:p.hand?.length||0,equipment:(p.equipment||[]).map(c=>({name:c.name,desc:c.desc,kind:c.kind,range:c.range})),role:p.id===viewer.id||p.role==='Don'?p.role:null,roleIsPublic:p.role==='Don',isYou:p.id===viewer.id,used:p.id===viewer.id?p.used:undefined})),
   game:g?{phase:g.phase,turnPlayerId:g.players[g.turn]?.id,round:g.round,deckCount:g.deck.length,discardTop:g.discard[g.discard.length-1]?{name:g.discard[g.discard.length-1].name,type:g.discard[g.discard.length-1].type,mark:g.discard[g.discard.length-1].mark}:null,discardCount:g.discard.length,hand:viewer.hand||[],role:viewer.role,characterChoices:viewer.choices||[],attackUsed:g.attackUsed,pending:g.pending?{attackerId:g.pending.attackerId,targetId:g.pending.targetId,card:{name:g.pending.card.name,type:g.pending.card.type,mark:g.pending.card.mark},redirectAvailable:viewer.id!==g.pending.targetId&&viewer.character?.[0]==='Marco Russo'&&viewer.alive&&viewer.used.marcoRound!==g.round,defenseOptions:(viewer.id===g.pending.targetId?viewer.hand.filter(c=>['defense','defenseDraw','defenseDiscard'].includes(c.kind)).map(c=>({id:c.id,name:c.name,desc:c.desc})):[])}:null,log:g.log.slice(-35),winner:g.winner}:null};
}
function log(g,text){g.log.push({id:uid(),text,at:Date.now()});}
function team(role){return roles[role]?.team;}
function living(g){return g.players.filter(p=>p.alive);}
function distance(g,a,b){const alive=living(g),i=alive.findIndex(p=>p.id===a.id),j=alive.findIndex(p=>p.id===b.id);if(i<0||j<0)return 99;let d=Math.abs(i-j);return Math.min(d,alive.length-d)+((a.equipment.some(x=>x.kind==='car')||b.equipment.some(x=>x.kind==='car'))?1:0);}
function current(g,p){return g.players[g.turn]===p;}
function draw(g,p,n=1){let got=0;for(let i=0;i<n;i++){if(!g.deck.length){if(!g.discard.length)break;g.deck=shuffle(g.discard);g.discard=[];log(g,'Odhazovací balíček byl zamíchán do nového dobíracího balíčku.');}p.hand.push(g.deck.pop());got++;}return got;}
function discard(g,p,c){const i=p.hand.findIndex(x=>x.id===c.id);if(i<0)return false;g.discard.push(p.hand.splice(i,1)[0]);return true;}
function weapon(p){return [...p.equipment].reverse().find(x=>['weapon','weaponShotgun'].includes(x.kind))||{range:1,kind:'none'};}
function winCheck(g){const don=g.players.find(p=>p.role==='Don');const law=living(g).filter(p=>team(p.role)==='law');const mafia=living(g).filter(p=>team(p.role)==='mafia');if(!don?.alive){g.winner='Vyšetřovatelé';g.phase='finished';}else if(!law.length){g.winner='Mafie';g.phase='finished';}else if(!mafia.length){g.winner='Vyšetřovatelé';g.phase='finished';}if(g.phase==='finished')log(g,`Partie skončila. Vítězí ${g.winner}.`);}
function applyDamage(g,attacker,target,card){
 if(target.equipment.some(e=>e.kind==='vest')&&!target.used.vest){target.used.vest=true;log(g,`${target.name} zrušil útok neprůstřelnou vestou.`);return 'blocked';}
 if(target.equipment.some(e=>e.kind==='guard')&&!target.used.guard){target.used.guard=true;log(g,`${target.name} zrušil útok osobním strážcem.`);return 'blocked';}
 if(target.character?.[0]==='Alberto Marino'&&!target.used.lawyer&&target.hp===1){target.used.lawyer=true;target.hp=1;log(g,`${target.name} přežil díky schopnosti Právník.`);return 'saved';}
 target.hp--; if(target.role==='Don'&&target.bonus){target.bonus=false;log(g,`${target.name} přišel o bonusový život Dona.`);} log(g,`${target.name} ztratil 1 život.`);
 if(card.weaponKind==='weaponShotgun'&&target.hand.length){const lost=target.hand.splice(Math.floor(Math.random()*target.hand.length),1)[0];g.discard.push(lost);log(g,`${target.name} odhodil kartu kvůli brokovnici.`);}
 if(target.hp<=0){target.alive=false;if(g.calmUntil===target.id)g.calmUntil=null;for(const c of [...target.hand,...target.equipment])g.discard.push(c);target.hand=[];target.equipment=[];log(g,`${target.name} byl vyřazen. Jeho role zůstává tajná.`);for(const p of living(g)){if(p.character?.[0]==='Jack Malone'&&!p.used.malone){p.used.malone=true;draw(g,p,1);}}}
 for(const p of living(g)){if(p.id!==target.id&&p.character?.[0]==='Rosa Moretti'&&p.used.rosaRound!==g.round){p.used.rosaRound=g.round;draw(g,p,1);}}
 winCheck(g);return 'hit';
}
function startGame(room){
 const count=room.players.length;if(count<4||count>10)throw Error('Partie potřebuje 4 až 10 hráčů.');
 const rolesList=shuffle(roleSets[count]); const g={players:room.players,deck:makeDeck(),discard:[],turn:0,round:1,phase:'character-select',attackUsed:false,pending:null,log:[],winner:null,calmUntil:null};
 g.players.forEach((p,i)=>{p.role=rolesList[i];p.character=null;p.alive=true;p.hand=[];p.equipment=[];p.used={vest:false,guard:false,vestRound:1,guardRound:1};p.hp=0;p.maxHp=0;p.bonus=p.role==='Don';p.choices=shuffle([...characters]).slice(0,3);p.drewThisTurn=false;p.playedThisTurn=0;p.ready=true;});
 room.game=g;room.status='character-select';log(g,'Role byly tajně rozdány. Don je jediná veřejná role. Každý hráč vybírá jednu ze tří postav.');emitRoom(room);
}
function finishCharacterSelect(room){const g=room.game;if(g.players.some(p=>!p.character))return;g.players.forEach(p=>{p.maxHp=p.character[1];p.hp=p.maxHp+(p.role==='Don'?1:0);draw(g,p,4);if(p.character[0]==='Richard Hayes')draw(g,p,2);});g.phase='draw';room.status='playing';log(g,'Všichni vybrali postavy. Partie začíná.');beginTurn(g);emitRoom(room);}
function beginTurn(g){const p=g.players[g.turn];if(!p?.alive){nextTurn(g);return;}if(g.calmUntil===p.id)g.calmUntil=null;g.phase='draw';g.attackUsed=false;p.drewThisTurn=false;p.playedThisTurn=0;const c=p.character?.[0];log(g,`Začíná tah hráče ${p.name}.`);}
function nextTurn(g){if(g.phase==='finished')return;let loops=0;do{g.turn=(g.turn+1)%g.players.length;if(g.turn===0)g.round++;}while(!g.players[g.turn].alive&&loops++<g.players.length);g.players.forEach(p=>{if(p.used.vestRound!==g.round){p.used.vest=false;p.used.guard=false;p.used.vestRound=g.round;}});beginTurn(g);}
function cardPlay(room,p,cardId,targetId){const g=room.game;if(g.phase!=='action'||!current(g,p))throw Error('Teď není tvůj tah.');const c=p.hand.find(x=>x.id===cardId);if(!c)throw Error('Tuto kartu nemáš v ruce.');
 if(c.kind==='attack'){if(g.calmUntil!==null)throw Error('Klid před bouří: útoky jsou dočasně zakázány.');if(g.attackUsed)throw Error('V tomto tahu už jsi zaútočil.');const t=g.players.find(x=>x.id===targetId&&x.alive);if(!t||t.id===p.id)throw Error('Vyber platný cíl.');if(distance(g,p,t)>weapon(p).range)throw Error('Cíl je mimo dostřel.');discard(g,p,c);g.attackUsed=true;g.pending={attackerId:p.id,targetId:t.id,card:c,weaponKind:weapon(p).kind};g.phase='defense';log(g,`${p.name} zaútočil na ${t.name}.`);if(t.equipment.some(e=>e.kind==='vest')&&!t.used.vest){t.used.vest=true;g.pending=null;g.phase='action';log(g,`${t.name} automaticky zrušil útok neprůstřelnou vestou.`);}else if(t.equipment.some(e=>e.kind==='guard')&&!t.used.guard){t.used.guard=true;g.pending=null;g.phase='action';log(g,`${t.name} automaticky zrušil útok osobním strážcem.`);}return;}
 if(['defense','defenseDraw','defenseDiscard'].includes(c.kind))throw Error('Obrannou kartu lze zahrát pouze při reakci na útok.');
 if(c.kind==='weapon'||c.kind==='weaponShotgun'){const old=p.equipment.find(x=>['weapon','weaponShotgun'].includes(x.kind));if(old){p.equipment.splice(p.equipment.indexOf(old),1);g.discard.push(old);}discard(g,p,c);p.equipment.push(c);log(g,`${p.name} vyložil ${c.name}.`);return;}
 if(['vest','car','watch','guard','safe'].includes(c.kind)){if(p.equipment.some(x=>x.kind===c.kind))throw Error('Toto vybavení už máš.');discard(g,p,c);p.equipment.push(c);log(g,`${p.name} vyložil ${c.name}.`);return;}
 if(c.kind==='draw2'){discard(g,p,c);draw(g,p,2);}
 else if(c.kind==='heal'){if(p.hp>=p.maxHp)throw Error('Máš plný počet běžných životů.');discard(g,p,c);p.hp=Math.min(p.maxHp,p.hp+1);}
 else if(c.kind==='lowDraw'){if(p.hp>2)throw Error('Tuto kartu lze použít pouze při nejvýše 2 životech.');discard(g,p,c);draw(g,p,3);}
 else if(c.kind==='recycle'){if(!g.discard.length)throw Error('Odhazovací balíček je prázdný.');const recovered=g.discard.pop();discard(g,p,c);p.hand.push(recovered);}
 else if(c.kind==='eventDraw'){discard(g,p,c);g.players.filter(x=>x.alive).forEach(x=>draw(g,x,1));}
 else if(c.kind==='eventHeal'){discard(g,p,c);g.players.filter(x=>x.alive).forEach(x=>x.hp=Math.min(x.maxHp,x.hp+1));}
 else if(c.kind==='eventDiscard'){discard(g,p,c);g.players.filter(x=>x.alive&&x.hand.length).forEach(x=>{const xcard=x.hand.splice(Math.floor(Math.random()*x.hand.length),1)[0];g.discard.push(xcard);});}
 else if(c.kind==='eventGear'){discard(g,p,c);g.players.filter(x=>x.alive&&x.equipment.length).forEach(x=>g.discard.push(x.equipment.pop()));}
 else if(c.kind==='eventCalm'){discard(g,p,c);g.calmUntil=p.id;}
 else if(c.kind==='leftSwap'){const alive=living(g),i=alive.indexOf(p),left=alive[(i+1)%alive.length];if(p.hand.length<2||!left.hand.length)throw Error('Ty i hráč po levici potřebujete alespoň jednu další kartu.');discard(g,p,c);const a=p.hand[0],b=left.hand[0];p.hand[0]=b;left.hand[0]=a;}
 else if(['steal','discardTarget','strip','swap','gift','bothDraw'].includes(c.kind)){
  const t=g.players.find(x=>x.id===targetId&&x.alive&&x.id!==p.id);if(!t)throw Error('Vyber živého soupeře.');
  if(c.kind==='steal'&&!t.hand.length)throw Error('Tento hráč nemá žádnou kartu.');if(c.kind==='discardTarget'&&!t.hand.length)throw Error('Tento hráč nemá kartu k odhození.');if(c.kind==='strip'&&!t.equipment.length)throw Error('Tento hráč nemá vybavení.');if(c.kind==='gift'&&!t.hand.length)throw Error('Tento hráč nemá kartu.');if(c.kind==='swap'&&(!t.hand.length||p.hand.length<2))throw Error('Pro výměnu potřebuješ další kartu v ruce a soupeř musí mít kartu.');
  if(['Lucia Bellini','Daniel Brooks'].includes(t.character?.[0])&&t.used.protectionRound!==g.round){t.used.protectionRound=g.round;discard(g,p,c);log(g,`${t.name} zrušil účinek karty díky své schopnosti.`);return;}
  discard(g,p,c);
  if(c.kind==='steal'){if(!t.hand.length)throw Error('Cíl nemá kartu.');p.hand.push(t.hand.splice(Math.floor(Math.random()*t.hand.length),1)[0]);}
  if(c.kind==='discardTarget'){if(t.hand.length)g.discard.push(t.hand.splice(Math.floor(Math.random()*t.hand.length),1)[0]);}
  if(c.kind==='strip'){t.equipment.forEach(x=>g.discard.push(x));t.equipment=[];}
  if(c.kind==='swap'&&t.hand.length&&p.hand.length){const a=p.hand[Math.floor(Math.random()*p.hand.length)],b=t.hand[Math.floor(Math.random()*t.hand.length)];p.hand.splice(p.hand.indexOf(a),1,b);t.hand.splice(t.hand.indexOf(b),1,a);}
  if(c.kind==='gift'){if(t.hand.length)p.hand.push(t.hand.splice(Math.floor(Math.random()*t.hand.length),1)[0]);}
  if(c.kind==='bothDraw'){draw(g,p,1);draw(g,t,1);}

 } else if(c.kind==='tradeDraw'){discard(g,p,c);draw(g,p,2);}
 else if(c.kind==='info'){throw Error('Tato karta byla vyřazena z online testovací sady.');}
 else throw Error('Efekt této karty zatím není v online testovací sadě.');
 
 log(g,`${p.name} zahrál kartu ${c.name}.`);winCheck(g);
}
function defend(room,p,mode,cardId){const g=room.game;if(g.phase!=='defense'||!g.pending)throw Error('Na obranu právě nereaguješ.');const attack=g.pending;const attacker=g.players.find(x=>x.id===attack.attackerId);if(mode==='redirect'){if(p.id===attack.targetId||p.character?.[0]!=='Marco Russo'||!p.alive||p.used.marcoRound===g.round)throw Error('Nemůžeš převzít tento útok.');p.used.marcoRound=g.round;attack.targetId=p.id;log(g,`${p.name} převzal útok díky schopnosti Ochránce.`);return;}if(attack.targetId!==p.id)throw Error('Tento útok není namířen na tebe.');g.pending=null;g.phase='action';
 if(mode==='card'){const c=p.hand.find(x=>x.id===cardId&&['defense','defenseDraw','defenseDiscard'].includes(x.kind));if(!c)throw Error('Vybraná obranná karta není v ruce.');discard(g,p,c);if(c.kind==='defenseDraw')draw(g,p,1);if(c.kind==='defenseDiscard'&&p.hand.length)g.discard.push(p.hand.shift());log(g,`${p.name} se ubránil kartou ${c.name}.`);}
 else if(mode==='take'){const result=applyDamage(g,attacker,p,{...attack.card,weaponKind:attack.weaponKind});log(g,result==='blocked'?`${p.name} útok automaticky zrušil vybavením.`:`${p.name} se nebránil.`);}
 else throw Error('Neplatná obranná volba.');winCheck(g);
}
function useAbility(room,p,payload){const g=room.game;if(g.phase!=='action'||!current(g,p))throw Error('Schopnost lze použít pouze během vlastního tahu.');const name=p.character?.[0],target=g.players.find(x=>x.id===payload.targetId&&x.alive&&x.id!==p.id);const chosen=p.hand.find(x=>x.id===payload.cardId);
 const onceTurn=['Isabella Moretti','Elena Rossi','Bruno Costa','Vera Conti','Vittorio Romano','Giuseppe Moretti','Samuel Cooper','Lorenzo De Luca','Edward Collins','Charles Bennett'];const onceRound=['Nico Ferraro'];const onceGame=['Antonio Bellucci'];
 if(onceTurn.includes(name)&&p.used.abilityTurn===g.round+':'+p.id)throw Error('Tuto schopnost už jsi v tomto tahu použil.');if(onceRound.includes(name)&&p.used.abilityRound===g.round)throw Error('Tuto schopnost už jsi použil v tomto kole.');if(onceGame.includes(name)&&p.used.abilityGame)throw Error('Tuto schopnost už jsi použil v této partii.');
 if(['Isabella Moretti','Bruno Costa','Elena Rossi','Samuel Cooper','Giuseppe Moretti'].includes(name)){if(!chosen)throw Error('Vyber kartu, kterou odhodíš.');if(name==='Samuel Cooper'&&p.hp>=p.maxHp)throw Error('Máš plný počet životů.');discard(g,p,chosen);if(name==='Isabella Moretti')draw(g,p,2);else if(name==='Samuel Cooper')p.hp=Math.min(p.maxHp,p.hp+1);else draw(g,p,1);}
 else if(name==='Nico Ferraro'){if(!target||!target.hand.length)throw Error('Vyber hráče, který má kartu.');const secret=target.hand[Math.floor(Math.random()*target.hand.length)];const sock=io.sockets.sockets.get(p.socketId);if(sock)sock.emit('private:peek',{player:target.name,card:secret.name});}
 else if(name==='Vera Conti'){if(!target||target.hand.length<4)throw Error('Vyber hráče, který má alespoň 4 karty.');p.hand.push(target.hand.splice(Math.floor(Math.random()*target.hand.length),1)[0]);}
 else if(name==='Vittorio Romano'){if(!p.playedThisTurn)throw Error('Nejdřív zahraj kartu.');draw(g,p,1);}
 else if(name==='Giuseppe Moretti'){if(!chosen)throw Error('Vyber kartu k odhození.');discard(g,p,chosen);draw(g,p,1);}
 else if(name==='Charles Bennett'){if(p.hp!==2||!chosen)throw Error('Schopnost vyžaduje přesně 2 životy a kartu k odhození.');discard(g,p,chosen);draw(g,p,1);}
 else if(name==='Lorenzo De Luca'){if(!target||!target.hand.length||!p.hand.length)throw Error('Pro výměnu potřebuješ kartu ty i soupeř.');const a=p.hand[Math.floor(Math.random()*p.hand.length)],b=target.hand[Math.floor(Math.random()*target.hand.length)];p.hand.splice(p.hand.indexOf(a),1,b);target.hand.splice(target.hand.indexOf(b),1,a);}
 else if(name==='Antonio Bellucci') {draw(g,p,2);p.used.abilityGame=true;}
 else if(name==='Edward Collins'){const peek=p.peekChoices||g.deck.slice(-2);if(!peek.length)throw Error('Dobírací balíček je prázdný.');if(payload.peekIndex===undefined){p.peekChoices=peek.map(c=>({id:c.id,name:c.name,type:c.type,desc:c.desc}));const sock=io.sockets.sockets.get(p.socketId);if(sock)sock.emit('private:peek-options',{cards:p.peekChoices});return;}const chosenIndex=Math.max(0,Math.min(peek.length-1,Number(payload.peekIndex)||0));const selectedId=peek[chosenIndex].id;const c=g.deck.find(x=>x.id===selectedId);if(!c)throw Error('Vybraná karta už není v balíčku.');g.deck.splice(g.deck.indexOf(c),1);p.hand.push(c);p.peekChoices=null;}
 else throw Error('Tato schopnost je pasivní nebo reakční.');
 if(onceTurn.includes(name))p.used.abilityTurn=g.round+':'+p.id;if(onceRound.includes(name))p.used.abilityRound=g.round;log(g,`${p.name} použil schopnost postavy ${name}.`);
}
function endTurn(room,p){const g=room.game;if(g.phase!=='action'||!current(g,p))throw Error('Teď nemůžeš ukončit tah.');const limit=p.hp+(p.equipment.some(x=>x.kind==='safe')?1:0);while(p.hand.length>limit)g.discard.push(p.hand.shift());log(g,`${p.name} ukončil tah.`);nextTurn(g);}
function action(socket,event,fn){const room=roomOf(socket),p=room&&playerOf(room,socket);if(!room||!p)return sendError(socket,'Nejsi v místnosti.');try{fn(room,p);emitRoom(room);}catch(e){sendError(socket,e.message||'Akci se nepodařilo provést.');}}
io.on('connection',socket=>{
 console.log(`[socket] connected ${socket.id}`);
 socket.on('lobby:create',(payload={})=>{try{const name=payload&&payload.name;const n=String(name||'').trim().slice(0,18);if(!n)throw Error('Zadej přezdívku.');let code;do{code=randomCode();}while(rooms.has(code));const p={id:uid(),socketId:socket.id,name:n,ready:false,role:null,character:null,hand:[],equipment:[],alive:true,used:{}};const room={code,hostId:p.id,players:[p],status:'lobby',game:null};rooms.set(code,room);socketRoom.set(socket.id,code);socket.join(code);emitRoom(room);}catch(e){sendError(socket,e.message);}});
 socket.on('lobby:join',(payload={})=>{try{const code=payload&&payload.code,name=payload&&payload.name;const room=rooms.get(String(code||'').trim().toUpperCase());if(!room)throw Error('Místnost s tímto kódem neexistuje.');if(room.status!=='lobby')throw Error('Tato hra už začala.');if(room.players.length>=10)throw Error('Místnost je plná.');const n=String(name||'').trim().slice(0,18);if(!n)throw Error('Zadej přezdívku.');if(room.players.some(p=>p.name.toLowerCase()===n.toLowerCase()))throw Error('Tato přezdívka už v místnosti je.');const p={id:uid(),socketId:socket.id,name:n,ready:false,role:null,character:null,hand:[],equipment:[],alive:true,used:{}};room.players.push(p);socketRoom.set(socket.id,room.code);socket.join(room.code);emitRoom(room);}catch(e){sendError(socket,e.message);}});
 socket.on('lobby:leave',()=>{const code=socketRoom.get(socket.id),r=code&&rooms.get(code);if(!r)return;const p=playerOf(r,socket);r.players=r.players.filter(x=>x.id!==p?.id);socketRoom.delete(socket.id);socket.leave(code);if(!r.players.length){rooms.delete(code);return;}if(r.hostId===p?.id)r.hostId=r.players[0].id;emitRoom(r);});
 socket.on('lobby:ready',()=>{const r=roomOf(socket),p=r&&playerOf(r,socket);if(!r||!p||r.status!=='lobby')return;p.ready=!p.ready;emitRoom(r);});
 socket.on('game:start',()=>{const r=roomOf(socket),p=r&&playerOf(r,socket);if(!r||!p)return;if(p.id!==r.hostId)return sendError(socket,'Pouze zakladatel místnosti může spustit hru.');if(r.players.length<4)return sendError(socket,'Pro spuštění potřebujete alespoň 4 skutečné hráče.');if(r.players.length>10)return sendError(socket,'Maximum je 10 hráčů.');if(r.players.some(x=>!x.ready&&x.id!==r.hostId))return sendError(socket,'Všichni hráči musí být připraveni.');try{startGame(r);}catch(e){sendError(socket,e.message);}});
 socket.on('character:choose',({characterName})=>action(socket,'character:choose',(r,p)=>{if(r.status!=='character-select'||p.character)throw Error('Výběr postavy už není dostupný.');const c=p.choices.find(x=>x[0]===characterName);if(!c)throw Error('Tuto postavu nemáš v nabídce.');if(r.players.some(x=>x.character?.[0]===c[0]))throw Error('Tato postava už byla vybrána.');p.character=c;p.choices=[];const usedNames=r.players.filter(x=>x.character).map(x=>x.character[0]);for(const waiting of r.players.filter(x=>!x.character)){waiting.choices=shuffle(characters.filter(x=>!usedNames.includes(x[0]))).slice(0,3);}log(r.game,`${p.name} vybral postavu.`);finishCharacterSelect(r);}));
 socket.on('game:draw',()=>action(socket,'game:draw',(r,p)=>{const g=r.game;if(!g||g.phase!=='draw'||!current(g,p)||p.drewThisTurn)throw Error('Dobírání teď není dostupné.');const c=p.character?.[0];let n=2;if(['Paolo Vitale','Thomas Reed'].includes(c)&&p.hand.length<=2)n++;if(c==='Frank Sullivan'&&!p.hand.some(x=>x.kind.startsWith('defense')))n++;if(c==='Catherine Walsh')n++;if(p.equipment.some(x=>x.kind==='watch'))n++;draw(g,p,n);if(c==='Catherine Walsh'&&p.hand.length)g.discard.push(p.hand.splice(Math.floor(Math.random()*p.hand.length),1)[0]);if(p.equipment.some(x=>x.kind==='watch')&&p.hand.length)g.discard.push(p.hand.splice(Math.floor(Math.random()*p.hand.length),1)[0]);p.drewThisTurn=true;g.phase='action';log(g,`${p.name} si dobral ${n} karty.`);}));
 socket.on('card:play',({cardId,targetId})=>action(socket,'card:play',(r,p)=>{const g=r.game;if(!g||!p.drewThisTurn)throw Error('Nejdřív si dober karty.');const c=p.hand.find(x=>x.id===cardId);if(!c)throw Error('Tuto kartu nemáš.');cardPlay(r,p,cardId,targetId);p.playedThisTurn=(p.playedThisTurn||0)+1;}));
 socket.on('defense:respond',({mode,cardId})=>action(socket,'defense:respond',(r,p)=>defend(r,p,mode,cardId)));
 socket.on('ability:use',payload=>action(socket,'ability:use',(r,p)=>useAbility(r,p,payload||{})));
 socket.on('turn:end',()=>action(socket,'turn:end',(r,p)=>{if(!p.drewThisTurn)throw Error('Nejdřív si dober karty.');endTurn(r,p);}));
 socket.on('disconnect',reason=>{console.log(`[socket] disconnected ${socket.id}: ${reason}`);const code=socketRoom.get(socket.id);socketRoom.delete(socket.id);const r=code&&rooms.get(code);if(!r)return;const p=r.players.find(x=>x.socketId===socket.id);if(p){p.socketId=null;log(r.game||{log:[]},`${p.name} se odpojil.`);if(r.status==='lobby'){r.players=r.players.filter(x=>x.id!==p.id);if(!r.players.length){rooms.delete(code);return;}if(r.hostId===p.id)r.hostId=r.players[0].id;}emitRoom(r);}});
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log(`MAFIA: UNDERWORLD online server běží na portu ${PORT}`));
