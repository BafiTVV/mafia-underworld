import { characters, roles, roleSets, cardDefs } from "./game-data.js";
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode = () => Array.from({length:5},()=>alphabet[Math.floor(Math.random()*alphabet.length)]).join('');
const uid = () => Math.random().toString(36).slice(2,10);
const shuffle = a => { const x=[...a]; for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];} return x; };
const cloneCard = d => ({...d,id:uid(),value:2+Math.floor(Math.random()*13)});
function makeDeck(){
 const out=[];
 for(const definition of cardDefs){
  for(let i=0;i<definition.qty;i++) out.push(cloneCard(definition));
 }
 return shuffle(out);
}

function publicState(room,viewer){
 const g=room.game;
 return {code:room.code,hostId:room.hostId,status:room.status,devMode:!!room.devMode,players:room.players.map(p=>({id:p.id,name:p.name,isBot:!!p.isBot,ready:p.ready,connected:!!p.connected,isHost:p.id===room.hostId,character:p.character?{name:p.character[0],hp:p.character[1],title:p.character[2],ability:p.character[3],portrait:`/assets/characters/character-${String(characters.findIndex(c=>c[0]===p.character[0])+1).padStart(2,'0')}.webp`}:null,alive:p.alive!==false,hp:p.hp,maxHp:p.maxHp,handCount:p.hand?.length||0,equipment:(p.equipment||[]).map(c=>({name:c.name,desc:c.desc,kind:c.kind,range:c.range,stored:viewer.id===p.id&&!!c.storedCard,storedName:viewer.id===p.id?c.storedCard?.name:null})),role:p.id===viewer.id||p.role==='Don'||p.alive===false?p.role:null,roleIsPublic:p.role==='Don'||p.alive===false,isYou:p.id===viewer.id,used:p.id===viewer.id?p.used:undefined})),
   game:g?{phase:g.phase,turnPlayerId:g.players[g.turn]?.id,round:g.round,deckCount:g.deck.length,discardTop:g.discard[g.discard.length-1]?{name:g.discard[g.discard.length-1].name,type:g.discard[g.discard.length-1].type,mark:g.discard[g.discard.length-1].mark}:null,discardCount:g.discard.length,hand:viewer.hand||[],role:viewer.role,characterChoices:viewer.choices||[],attackUsed:g.attackUsed,pending:g.pending?{attackerId:g.pending.attackerId,targetId:g.pending.targetId,card:{name:g.pending.card.name,type:g.pending.card.type,mark:g.pending.card.mark},redirectAvailable:viewer.id!==g.pending.targetId&&viewer.character?.[0]==='Marco Russo'&&viewer.alive&&viewer.used.marcoRound!==g.round,noDodge:!!g.pending.noDodge,defenseOptions:(viewer.id===g.pending.targetId?viewer.hand.filter(c=>(['dodge','falseTrail'].includes(c.kind)&&!(g.pending.noDodge&&c.kind==='dodge'))||(viewer.character?.[0]==='Frankie “Kulomet” Castellano'&&c.kind==='execution')||(viewer.character?.[0]==='“Teflonový” Johnny Rizzo'&&['blue','weapon'].includes(c.group))).map(c=>({id:c.id,name:c.name,desc:c.desc})):[])}:null,rescue:g.rescue?{targetId:g.rescue.targetId,options:viewer.id===g.rescue.targetId?{doctor:viewer.hand.some(c=>c.kind==='heal'),passport:viewer.equipment.some(c=>c.kind==='fakePassport')}:null}:null,duel:g.duel?{challengerId:g.duel.challengerId,targetId:g.duel.targetId,nextId:g.duel.nextId,canRespond:g.duel.nextId===viewer.id,popravas:viewer.hand.filter(c=>c.kind==='execution').map(c=>({id:c.id,name:c.name}))}:null,donSuccession:g.donSuccession||null,choice:g.choice?{targetId:g.choice.targetId,sourceId:g.choice.sourceId,kind:g.choice.kind,options:viewer.id===g.choice.targetId?viewer.hand.map(c=>({id:c.id,name:c.name,type:c.type})):null}:null,startChoice:g.startChoices?.length&&g.players[g.turn]?.id===viewer.id?g.startChoices[0]:null,log:g.log.slice(-35),winner:g.winner}:null};
}

function log(g,text){g.log.push({id:uid(),text,at:Date.now()});}
function team(role){return roles[role]?.team;}
function living(g){return g.players.filter(p=>p.alive);}
function distance(g,a,b){const alive=living(g),i=alive.findIndex(p=>p.id===a.id),j=alive.findIndex(p=>p.id===b.id);if(i<0||j<0)return 99;const base=Math.min(Math.abs(i-j),alive.length-Math.abs(i-j));const limousine=b.equipment.some(x=>x.kind==='limousine')?1:0;const shadow=b.character?.[0]==='Tony “Stín” Gambino'?1:0;const blacklist=b.equipment.some(x=>x.kind==='blacklist')&&b.character?.[0]!=='Tony “Stín” Gambino'?-1:0;const spy=a.character?.[0]==='Elena “Špionka” Vance'?-1:0;return Math.max(1,base+limousine+shadow+blacklist+spy);}
function current(g,p){return g.players[g.turn]===p;}
function draw(g,p,n=1){let got=0;for(let i=0;i<n;i++){if(!g.deck.length){if(!g.discard.length)break;g.deck=shuffle(g.discard);g.discard=[];log(g,'Odhazovací balíček byl zamíchán do nového dobíracího balíčku.');}p.hand.push(g.deck.pop());got++;}return got;}
function discard(g,p,c){const i=p.hand.findIndex(x=>x.id===c.id);if(i<0)return false;g.discard.push(p.hand.splice(i,1)[0]);return true;}
function weapon(p){return [...p.equipment].reverse().find(x=>x.kind.startsWith('weapon'))||{range:1,kind:'none'};}
function winCheck(g){
 if(g.phase==='finished')return;
 const alive=living(g),don=alive.find(p=>p.role==='Don')||g.players.find(p=>p.role==='Don'),law=alive.filter(p=>team(p.role)==='law'),mafia=alive.filter(p=>team(p.role)==='mafia'),assassins=alive.filter(p=>p.role==='Nájemný vrah');
 if(alive.length===1&&alive[0].role==='Nájemný vrah'){g.winner=alive[0].name+' (Nájemný vrah)';g.phase='finished';}
 else if(!don?.alive){g.winner='Vyšetřovatelé';g.phase='finished';}
 else if(!law.length&&!assassins.length){g.winner='Mafie';g.phase='finished';}
 else if(!mafia.length&&don?.alive===false){g.winner='Vyšetřovatelé';g.phase='finished';}
 if(g.phase==='finished')log(g,`Partie skončila. Vítězí ${g.winner}.`);
}
function eliminatePlayer(g,attacker,target,weaponKind){
 const bombCount=target.equipment.filter(x=>x.kind==='carBomb').length;const dropped=[...target.hand,...target.equipment];target.alive=false;if(bombCount)log(g,'Časovaná nálož hráče '+target.name+' byla po jeho vyřazení odhozena.');if(g.calmUntil===target.id)g.calmUntil=null;
 const knifeLoot=weaponKind==='weaponKnife'&&attacker?.alive?[...target.hand]:[];
 if(knifeLoot.length)attacker.hand.push(...knifeLoot);
 for(const c of dropped){if(!knifeLoot.includes(c))g.discard.push(c);}target.hand=[];target.equipment=[];
 log(g,target.name+' byl vyřazen. Jeho role: '+target.role+'.');
 if(target.role==='Don'){const successor=living(g).find(p=>p.role==='Pravá ruka');if(successor){successor.role='Don';successor.bonus=false;successor.maxHp=successor.character?.[1]||successor.maxHp;successor.hp=Math.min(successor.hp,successor.maxHp);for(const holder of living(g)){const cop=holder.equipment.find(x=>x.kind==='corruptCop'&&x.targetId===successor.id);if(cop){holder.equipment.splice(holder.equipment.indexOf(cop),1);g.discard.push(cop);}}g.donSuccession={playerId:successor.id,name:successor.name};log(g,'Novým Donem se stává '+successor.name+'.');}}
 if(team(target.role)==='law'&&attacker?.alive){draw(g,attacker,3);log(g,attacker.name+' získal 3 karty za vyřazení vyšetřovatele.');}
 if(attacker?.role==='Don'&&team(target.role)==='mafia'&&!['carBomb','gangWar','raid'].includes(weaponKind)){for(const c of [...attacker.hand,...attacker.equipment])g.discard.push(c);attacker.hand=[];attacker.equipment=[];log(g,'Don byl potrestán za vyřazení člena vlastní mafie.');}
 for(const p of living(g)){if(p.character?.[0]==='Jack Malone'&&!p.used.malone){p.used.malone=true;draw(g,p,2);}if(p.character?.[0]==='Matteo “Hrobař” Greco'&&p.id!==target.id){p.hp=Math.min(p.maxHp,p.hp+1);p.hand.push(...dropped.filter(c=>c.group==='brown'||c.group==='blue'||c.group==='weapon'));}}
 winCheck(g);
}
function applyDamage(g,attacker,target,card={}){
 if(!card.ignoreEquipment&&!card.ignoreLimousine&&target.equipment.some(e=>e.kind==='limousine')&&!target.used.limousineRound){target.used.limousineRound=g.round;log(g,target.name+' zrušil útok díky Neprůstřelné limuzíně.');return 'blocked';}
 if(!card.ignoreEquipment&&target.equipment.some(e=>e.kind==='guard')&&!target.used.guard){target.used.guard=true;log(g,target.name+' zrušil útok osobním strážcem.');return 'blocked';}
 const damage=card.damage||1;if(target.character?.[0]==='Alberto Marino'&&!target.used.lawyer&&target.hp-damage<=0){target.used.lawyer=true;target.hp=1;log(g,target.name+' přežil díky schopnosti Právník a zůstává na 1 životě.');return 'saved';}
 target.hp-=damage;if(target.role==='Don'&&target.bonus&&target.hp<=target.maxHp){target.bonus=false;target.maxHp=target.character?.[1]||target.maxHp;target.hp=Math.min(target.hp,target.maxHp);log(g,target.name+' přišel o bonusový život Dona. Maximum se vrací na '+target.maxHp+' životů.');}
 log(g,target.name+' ztratil '+damage+' život(y).');
 if(target.hp<=0){if(living(g).length>2&&(target.hand.some(c=>c.kind==='heal')||target.equipment.some(c=>c.kind==='fakePassport'))){g.rescue={targetId:target.id,attackerId:attacker?.id||null,weaponKind:card.weaponKind||null};g.phase='rescue';log(g,target.name+' má možnost zachránit se na 1 život.');return 'rescue';}eliminatePlayer(g,attacker,target,card.weaponKind);}
 else{if(target.character?.[0]==='Vinny “Pojistka” Mancini')draw(g,target,1);for(const p of living(g)){if(p.id!==target.id&&p.character?.[0]==='Rosa Moretti'&&p.used.rosaRound!==g.round){p.used.rosaRound=g.round;draw(g,p,1);}}}
 return 'hit';
}
function startGame(room){
 const count=room.players.length;if(count<4||count>10)throw Error('Pro tři zcela unikátní postavy na hráče je nyní potřeba 4 až 10 hráčů. ');
 const rolesList=shuffle(roleSets[count]); const g={players:room.players,deck:makeDeck(),discard:[],turn:0,round:1,phase:'character-select',attackUsed:false,pending:null,log:[],winner:null,calmUntil:null};
 const characterPool=shuffle([...characters]);if(characterPool.length<count*3)throw Error('Není dostatek unikátních postav pro tři nabídky každému hráči.');g.players.forEach((p,i)=>{p.role=rolesList[i];p.character=null;p.alive=true;p.hand=[];p.equipment=[];p.used={vest:false,guard:false,vestRound:1,guardRound:1};p.hp=0;p.maxHp=0;p.bonus=p.role==='Don';p.choices=characterPool.slice(i*3,i*3+3);p.drewThisTurn=false;p.playedThisTurn=0;p.ready=true;});g.turn=g.players.findIndex(p=>p.role==='Don');
 room.game=g;room.status='character-select';for(const p of g.players){if(p.isBot&&p.choices?.length){p.character=p.choices[0];p.choices=[];}}log(g,'Role byly tajně rozdány. Don je jediná veřejná role. Každý hráč vybírá jednu ze tří postav.');if(g.players.every(p=>p.character))finishCharacterSelect(room);
}
function finishCharacterSelect(room){const g=room.game;if(g.players.some(p=>!p.character))return;g.players.forEach(p=>{p.maxHp=p.character[1];p.hp=p.maxHp+(p.role==='Don'?1:0);draw(g,p,p.role==='Don'?5:4);if(p.character[0]==='Richard Hayes')draw(g,p,2);});g.phase='draw';room.status='playing';log(g,'Všichni vybrali postavy. Partie začíná.');beginTurn(g);}
function beginTurn(g){const p=g.players[g.turn];if(!p?.alive){nextTurn(g);return;}if(g.calmUntil===p.id)g.calmUntil=null;g.phase='draw';g.attackUsed=false;p.drewThisTurn=false;p.playedThisTurn=0;const c=p.character?.[0];log(g,`Začíná tah hráče ${p.name}.`);const effects=[];for(const holder of living(g)){for(const card of holder.equipment.filter(x=>x.kind==='corruptCop'&&x.targetId===p.id))effects.push({kind:'corruptCop',holderId:holder.id});}if(p.equipment.some(x=>x.kind==='familySpy'))effects.push({kind:'familySpy'});if(effects.length){g.startChoices=effects;g.phase='start-choice';}}
function nextTurn(g){if(g.phase==='finished')return;let loops=0;do{g.turn=(g.turn+1)%g.players.length;if(g.turn===0)g.round++;}while(!g.players[g.turn].alive&&loops++<g.players.length);g.players.forEach(p=>{if(p.used.vestRound!==g.round){p.used.vest=false;p.used.guard=false;p.used.vestRound=g.round;}});beginTurn(g);}
function cardPlay(room,p,cardId,targetId,payload={}){
 const g=room.game;if(g.phase!=='action'||!current(g,p))throw Error('Teď není tvůj tah.');if(p.skipActionThisTurn)throw Error('Kvůli Zkorumpovanému poldovi musíš vynechat hraní karet.');
 let c=p.hand.find(x=>x.id===cardId);if(!c)throw Error('Tuto kartu nemáš v ruce.');
 const target=g.players.find(x=>x.id===targetId&&x.alive&&x.id!==p.id);
 if(c.kind==='execution'||c.kind==='ambush'){
  if(g.calmUntil!==null)throw Error('Útoky jsou dočasně zakázány.');
  if(g.attackUsed&&weapon(p).kind!=='weaponTommy')throw Error('V tomto tahu už jsi zaútočil.');if(g.attackUsed&&weapon(p).kind==='weaponTommy'){if(p.hand.length<2)throw Error('Na další výstřel potřebuješ kartu jako munici.');const ammo=p.hand.find(x=>x.id!==c.id);if(ammo)discard(g,p,ammo);}
  if(!target)throw Error('Vyber platný cíl.');
  const range=weapon(p).range+(p.character?.[0]==='Luca “Dvojitá hlaveň” Rossi'&&weapon(p).kind.startsWith('weapon')&&weapon(p).range===1?1:0);if(distance(g,p,target)>range)throw Error('Cíl je mimo dostřel.');
  if(p.role==='Pravá ruka'&&target.role==='Don')throw Error('Pravá ruka nesmí přímo zaútočit na Dona.');
  discard(g,p,c);g.attackUsed=true;g.pending={attackerId:p.id,targetId:target.id,card:c,weaponKind:weapon(p).kind,damage:(weapon(p).kind==='weaponSniper'&&p.playedThisTurn===0?2:1)+(p.character?.[0]==='Luca “Dvojitá hlaveň” Rossi'&&distance(g,p,target)===1&&!target.equipment.length?1:0),noDodge:p.character?.[0]==='Vito “Řezník” Moretti'&&c.kind==='execution'&&p.playedThisTurn===0};g.phase='defense';
  log(g,p.name+' zahrál '+c.name+' proti hráči '+target.name+'.');
  if(c.kind==='ambush'||weapon(p).kind==='weaponKnife'){g.pending.unblockableEquipment=true;}
  return;
 }
 if(c.kind==='dodge'&&p.character?.[0]==='Frankie “Kulomet” Castellano'){c={...c,kind:'execution'};}if(c.kind==='execution'&&p.character?.[0]==='Frankie “Kulomet” Castellano'&&payload?.asDefense)throw Error('Tuto kartu zahraj v reakci na útok.');if(c.kind==='dodge'||c.kind==='falseTrail')throw Error('Obrannou kartu lze zahrát pouze při reakci na útok.');
 if(c.kind.startsWith('weapon')){const old=p.equipment.find(x=>x.kind.startsWith('weapon'));if(old){p.equipment.splice(p.equipment.indexOf(old),1);g.discard.push(old);}discard(g,p,c);p.equipment.push(c);log(g,p.name+' vyložil '+c.name+'.');return;}
 if(c.group==='blue'){if(p.equipment.some(x=>x.name===c.name))throw Error('Tuto modrou kartu už máš vyloženou.');if(['corruptCop','blacklist'].includes(c.kind)&&!target)throw Error('Vyber hráče, před kterého kartu vyložíš.');discard(g,p,c);if(['corruptCop','blacklist'].includes(c.kind)){const placed={...c,targetId:target.id};target.equipment.push(placed);}else if(c.kind==='carBomb'){p.equipment.push({...c,cards:[]});}else p.equipment.push(c);log(g,p.name+' vyložil '+c.name+'.');return;}
 if(c.kind==='heal'){if(p.hp>=p.maxHp)throw Error('Máš plný počet běžných životů.');discard(g,p,c);p.hp=Math.min(p.maxHp,p.hp+1);}
 else if(c.kind==='feast'){discard(g,p,c);living(g).forEach(x=>x.hp=Math.min(x.maxHp,x.hp+1));draw(g,p,1);}
 else if(c.kind==='extortion'){if(!target||distance(g,p,target)!==1)throw Error('Výpalné lze použít pouze na hráče ve vzdálenosti 1.');discard(g,p,c);if(target.hand.length){g.choice={kind:'extortion',targetId:target.id,sourceId:p.id};g.phase='choice';log(g,target.name+' musí vybrat kartu, kterou odevzdá za Výpalné.');return;}else applyDamage(g,p,target,{});}
 else if(c.kind==='arson'){if(!target)throw Error('Vyber soupeře.');discard(g,p,c);if(target.equipment.length){const lost=target.equipment.shift();g.discard.push(lost);}else if(target.hand.length)g.discard.push(target.hand.shift());if(p.character?.[0]==='Sal “Pyroman” DeLuca')draw(g,p,1);}
 else if(c.kind==='settleScore'){if(!target)throw Error('Vyber soupeře.');if(!p.hand.some(x=>x.kind==='execution'))throw Error('Na zahájení souboje potřebuješ Popravu.');discard(g,p,c);g.duel={challengerId:p.id,targetId:target.id,nextId:target.id};g.phase='duel';log(g,p.name+' vyzval '+target.name+' na Vyřizování účtů. '+target.name+' musí odhodit Popravu, nebo ztrácí 1 život.');return;}
 else if(c.kind==='launder'){discard(g,p,c);const count=Math.min(3,p.hand.length,1);for(let i=0;i<count;i++)g.discard.push(p.hand.shift());draw(g,p,count+1);}
 else if(c.kind==='raid'){discard(g,p,c);for(const t of living(g)){if(t.id===p.id)continue;const gear=t.equipment.find(x=>x.group==='blue');if(gear){t.equipment.splice(t.equipment.indexOf(gear),1);g.discard.push(gear);}else if(t.hand.length>=2){g.discard.push(t.hand.pop(),t.hand.pop());}else applyDamage(g,p,t,{weaponKind:'raid'});}}
 else if(c.kind==='gangWar'){discard(g,p,c);for(const t of living(g)){if(t.id===p.id)continue;const answer=t.hand.find(x=>x.kind==='execution'||x.kind==='dodge');if(answer)discard(g,t,answer);else applyDamage(g,p,t,{weaponKind:'gangWar'});}}
 else throw Error('Efekt této karty zatím není podporován.');
 log(g,p.name+' zahrál kartu '+c.name+'.');winCheck(g);
}
function defend(room,p,mode,cardId){
 const g=room.game;if(g.phase!=='defense'||!g.pending)throw Error('Na obranu právě nereaguješ.');
 const attack=g.pending,attacker=g.players.find(x=>x.id===attack.attackerId);
 if(mode==='redirect'){if(p.id===attack.targetId||p.character?.[0]!=='Marco Russo'||!p.alive||p.used.marcoRound===g.round)throw Error('Nemůžeš převzít tento útok.');p.used.marcoRound=g.round;attack.targetId=p.id;log(g,p.name+' převzal útok díky schopnosti Ochránce.');return;}
 if(attack.targetId!==p.id)throw Error('Tento útok není namířen na tebe.');
 if(mode==='card'){const c=p.hand.find(x=>x.id===cardId&&(['dodge','falseTrail'].includes(x.kind)||(p.character?.[0]==='Frankie “Kulomet” Castellano'&&x.kind==='execution')||(p.character?.[0]==='“Teflonový” Johnny Rizzo'&&['blue','weapon'].includes(x.group))));if(!c)throw Error('Vybraná obranná karta není v ruce.');if(attack.noDodge&&c.kind==='dodge')throw Error('Tento útok nelze zrušit Úhybem do stínu.');discard(g,p,c);g.pending=null;g.phase='action';if(c.kind==='falseTrail'&&attacker?.hand.length){const lost=attacker.hand.splice(Math.floor(Math.random()*attacker.hand.length),1)[0];g.discard.push(lost);}log(g,p.name+' se ubránil kartou '+c.name+'.');}
 else if(mode==='take'){g.pending=null;g.phase='action';const result=applyDamage(g,attacker,p,{...attack.card,damage:attack.damage,weaponKind:attack.weaponKind,ignoreEquipment:!!attack.unblockableEquipment,ignoreLimousine:attack.weaponKind==='weaponCarbine'});log(g,result==='blocked'?p.name+' útok zrušil vybavením.':p.name+' se nebránil.');}
 else throw Error('Neplatná obranná volba.');winCheck(g);
}
function useAbility(room,p,payload,sendPrivate){const g=room.game;if(g.phase!=='action'||!current(g,p))throw Error('Schopnost lze použít pouze během vlastního tahu.');if(p.skipActionThisTurn)throw Error('Kvůli Zkorumpovanému poldovi musíš vynechat fázi hraní karet.');const name=p.character?.[0],target=g.players.find(x=>x.id===payload.targetId&&x.alive&&x.id!==p.id);const chosen=p.hand.find(x=>x.id===payload.cardId);
 const onceTurn=['Isabella Moretti','Elena Rossi','Bruno Costa','Vera Conti','Vittorio Romano','Giuseppe Moretti','Samuel Cooper','Lorenzo De Luca','Edward Collins','Charles Bennett'];const onceRound=['Nico Ferraro'];const onceGame=['Antonio Bellucci'];
 if(onceTurn.includes(name)&&p.used.abilityTurn===g.round+':'+p.id)throw Error('Tuto schopnost už jsi v tomto tahu použil.');if(onceRound.includes(name)&&p.used.abilityRound===g.round)throw Error('Tuto schopnost už jsi použil v tomto kole.');if(onceGame.includes(name)&&p.used.abilityGame)throw Error('Tuto schopnost už jsi použil v této partii.');
 if(name==='Samuel Cooper'){const ids=Array.isArray(payload.cardIds)?[...new Set(payload.cardIds)]:[];const selected=ids.map(id=>p.hand.find(c=>c.id===id)).filter(Boolean);if(selected.length!==2)throw Error('Samuel musí odhodit přesně 2 karty.');if(p.hp>=p.maxHp)throw Error('Máš plný počet životů.');for(const c of selected)discard(g,p,c);p.hp=Math.min(p.maxHp,p.hp+1);}
 else if(['Isabella Moretti','Bruno Costa','Elena Rossi','Giuseppe Moretti'].includes(name)){if(!chosen)throw Error('Vyber kartu, kterou odhodíš.');discard(g,p,chosen);if(name==='Isabella Moretti')draw(g,p,2);else draw(g,p,1);}
 else if(name==='Nico Ferraro'){if(!target||!target.hand.length)throw Error('Vyber hráče, který má kartu.');const secret=target.hand[Math.floor(Math.random()*target.hand.length)];sendPrivate(p.id,'private:peek',{player:target.name,card:secret.name});}
 else if(name==='Vera Conti'){if(!target||target.hand.length<4)throw Error('Vyber hráče, který má alespoň 4 karty.');p.hand.push(target.hand.splice(Math.floor(Math.random()*target.hand.length),1)[0]);}
 else if(name==='Vittorio Romano'){const alive= living(g),i=alive.findIndex(x=>x.id===p.id);const neighbors=[alive[(i-1+alive.length)%alive.length],alive[(i+1)%alive.length]].filter(x=>x&&x.id!==p.id);if(!target||!neighbors.some(x=>x.id===target.id))throw Error('Vyber hráče, který sedí přímo vedle tebe.');if(!target.hand.length)throw Error('Tento soused nemá žádnou kartu v ruce.');const taken=target.hand.splice(Math.floor(Math.random()*target.hand.length),1)[0];p.hand.push(taken);log(g,p.name+' vzal jednu náhodnou kartu hráči '+target.name+' díky své schopnosti.');}
 else if(name==='Giuseppe Moretti'){if(!chosen)throw Error('Vyber kartu k odhození.');discard(g,p,chosen);draw(g,p,1);}
 else if(name==='Charles Bennett'){if(p.hp!==2||!chosen)throw Error('Schopnost vyžaduje přesně 2 životy a kartu k odhození.');discard(g,p,chosen);draw(g,p,1);}
 else if(name==='Lorenzo De Luca'){if(!target||!target.hand.length||!p.hand.length)throw Error('Pro výměnu potřebuješ kartu ty i soupeř.');const a=p.hand[Math.floor(Math.random()*p.hand.length)],b=target.hand[Math.floor(Math.random()*target.hand.length)];p.hand.splice(p.hand.indexOf(a),1,b);target.hand.splice(target.hand.indexOf(b),1,a);}
 else if(name==='Antonio Bellucci') {draw(g,p,2);p.used.abilityGame=true;}
 else if(name==='Edward Collins'){const peek=p.peekChoices||g.deck.slice(-2);if(!peek.length)throw Error('Dobírací balíček je prázdný.');if(payload.peekIndex===undefined){p.peekChoices=peek.map(c=>({id:c.id,name:c.name,type:c.type,desc:c.desc}));sendPrivate(p.id,'private:peek-options',{cards:p.peekChoices});return;}const chosenIndex=Math.max(0,Math.min(peek.length-1,Number(payload.peekIndex)||0));const selectedId=peek[chosenIndex].id;const c=g.deck.find(x=>x.id===selectedId);if(!c)throw Error('Vybraná karta už není v balíčku.');g.deck.splice(g.deck.indexOf(c),1);p.hand.push(c);p.peekChoices=null;}
 else throw Error('Tato schopnost je pasivní nebo reakční.');
 if(onceTurn.includes(name))p.used.abilityTurn=g.round+':'+p.id;if(onceRound.includes(name))p.used.abilityRound=g.round;log(g,`${p.name} použil schopnost postavy ${name}.`);
}
function advanceCarBombs(g){
 const bombs=living(g).flatMap(owner=>owner.equipment.filter(c=>c.kind==='carBomb').map(card=>({owner,card})));
 for(const {owner,card} of bombs){
  if(!owner.alive||!owner.equipment.includes(card))continue;
  if(!g.discard.length)continue;
  const fuel=g.discard.pop();
  card.cards=Array.isArray(card.cards)?card.cards:[];
  card.cards.push(fuel);
  const alive=living(g),index=alive.findIndex(x=>x.id===owner.id),next=alive[(index+1)%alive.length];
  if(!next||next.id===owner.id)continue;
  owner.equipment.splice(owner.equipment.indexOf(card),1);
  next.equipment.push(card);
  log(g,'Časovaná nálož byla předána hráči '+next.name+'.');
  if(card.cards.length>=3){
   next.equipment.splice(next.equipment.indexOf(card),1);
   g.discard.push(card,...card.cards);
   log(g,'Časovaná nálož u hráče '+next.name+' explodovala.');
   applyDamage(g,owner,next,{damage:2,weaponKind:'carBomb',ignoreEquipment:true});
  }
 }
}
function endTurn(room,p){const g=room.game;if(g.phase!=='action'||!current(g,p))throw Error('Teď nemůžeš ukončit tah.');if(p.skipActionThisTurn){p.skipActionThisTurn=false;}if(p.character?.[0]==='Paolo Vitale'&&p.hand.length===0)draw(g,p,2);const limit=p.hp;while(p.hand.length>limit)g.discard.push(p.hand.shift());log(g,`${p.name} ukončil tah.`);advanceCarBombs(g);winCheck(g);if(g.phase!=='finished')nextTurn(g);}

export function createPlayer(id,name) { return { id,name,ready:false,connected:false,role:null,character:null,hand:[],equipment:[],alive:true,used:{} }; }
export function publicRoomState(room,viewerId) { const viewer=room.players.find(p=>p.id===viewerId); return viewer?publicState(room,viewer):null; }
export function handleGameEvent(room,playerId,event,payload={},sendPrivate=()=>{}) {
 const p=room.players.find(x=>x.id===playerId); if(!p) throw Error("Nejsi v místnosti.");
 if(event==="lobby:ready"){if(room.status!=="lobby")throw Error("Lobby už není otevřené.");p.ready=!p.ready;return;}
 if(event==="lobby:leave"){if(room.devMode&&room.hostId===p.id)return "delete";room.players=room.players.filter(x=>x.id!==p.id);if(!room.players.length)return "delete";if(room.hostId===p.id)room.hostId=room.players[0].id;return;}
 if(event==="game:start"){if(p.id!==room.hostId)throw Error("Pouze zakladatel místnosti může spustit hru.");if(room.players.length<4)throw Error("Pro spuštění potřebujete alespoň 4 skutečné hráče.");if(room.players.length>10)throw Error("Maximum je 10 hráčů.");if(room.players.some(x=>!x.ready&&x.id!==room.hostId))throw Error("Všichni hráči musí být připraveni.");startGame(room);return;}
 if(event==="character:choose"){if(room.status!=="character-select"||p.character)throw Error("Výběr postavy už není dostupný.");const c=p.choices.find(x=>x[0]===payload.characterName);if(!c)throw Error("Tuto postavu nemáš v nabídce.");if(room.players.some(x=>x.character?.[0]===c[0]))throw Error("Tato postava už byla vybrána.");p.character=c;p.choices=[];log(room.game,`${p.name} vybral postavu.`);finishCharacterSelect(room);return;}
 if(event==="start:respond"){const g=room.game;if(!g||g.phase!=="start-choice"||!current(g,p)||!g.startChoices?.length)throw Error("Nemáš žádnou úvodní volbu.");const effect=g.startChoices[0];if(effect.kind==="corruptCop"){const holder=room.players.find(x=>x.id===effect.holderId);if(payload.choice==="skip"){p.skipActionThisTurn=true;log(g,p.name+" vynechá fázi hraní karet kvůli Zkorumpovanému poldovi.");}else if(payload.choice==="card"){if(p.hand.length){const c=p.hand.splice(Math.floor(Math.random()*p.hand.length),1)[0];g.discard.push(c);log(g,p.name+" odevzdal náhodnou kartu Zkorumpovanému poldovi.");}}else throw Error("Vyber jednu z možností.");}else if(effect.kind==="familySpy"){if(payload.choice==="deck"){const cards=g.deck.slice(-2).reverse();if(cards.length<2)throw Error("V balíčku nejsou dvě karty.");g.startChoices[0]={kind:"familySpyDeck",cards:cards.map(c=>({id:c.id,name:c.name,type:c.type,desc:c.desc}))};return;}if(payload.choice==="player"){const target=g.players.find(x=>x.id===payload.targetId&&x.alive&&x.id!==p.id);if(!target||target.hand.length<2)throw Error("Vyber soupeře s alespoň dvěma kartami.");const picked=shuffle(target.hand).slice(0,2);sendPrivate(p.id,"private:peek-options",{cards:picked.map(c=>({id:c.id,name:c.name,type:c.type,desc:c.desc})),viewOnly:true});}else throw Error("Vyber balíček nebo soupeře.");}else if(effect.kind==="familySpyDeck"){const selected=effect.cards.find(c=>c.id===payload.cardId);if(!selected)throw Error("Vyber jednu z nabídnutých karet.");const index=g.deck.findIndex(c=>c.id===selected.id);if(index<0)throw Error("Karta už není v balíčku.");const card=g.deck.splice(index,1)[0];p.hand.push(card);g.deck.unshift(effect.cards.find(c=>c.id!==selected.id)?g.deck.splice(g.deck.findIndex(c=>c.id===effect.cards.find(x=>x.id!==selected.id).id),1)[0]:undefined);g.deck=g.deck.filter(Boolean);log(g,p.name+" použil Špeha v rodině.");}g.startChoices.shift();if(!g.startChoices.length){g.startChoices=null;g.phase="draw";}return;}
 if(event==="game:draw"){const g=room.game;if(!g||g.phase!=="draw"||!current(g,p)||p.drewThisTurn)throw Error("Dobírání teď není dostupné.");const c=p.character?.[0];let n=2;if(c==="Thomas Reed"&&p.hand.length<=2)n++;if(c==="Frank Sullivan"&&!p.hand.some(x=>['dodge','falseTrail'].includes(x.kind)))n++;if(c==="Catherine Walsh")n++;draw(g,p,n);if(c==="Catherine Walsh"&&p.hand.length)g.discard.push(p.hand.splice(Math.floor(Math.random()*p.hand.length),1)[0]);p.drewThisTurn=true;g.phase="action";log(g,`${p.name} si dobral ${n} karty.`);return;}
 if(event==="card:play"){const g=room.game;if(!g||!p.drewThisTurn)throw Error("Nejdřív si dober karty.");if(!p.hand.find(x=>x.id===payload.cardId))throw Error("Tuto kartu nemáš v ruce.");cardPlay(room,p,payload.cardId,payload.targetId,payload);p.playedThisTurn=(p.playedThisTurn||0)+1;return;}
 if(event==="defense:respond"){defend(room,p,payload.mode,payload.cardId);return;}
 if(event==="duel:respond"){const g=room.game;if(!g||g.phase!=="duel"||!g.duel||g.duel.nextId!==p.id)throw Error("Teď nejsi na tahu ve Vyřizování účtů.");const c=p.hand.find(x=>x.id===payload.cardId&&x.kind==='execution');if(!c){const opponent=g.players.find(x=>x.id===(p.id===g.duel.challengerId?g.duel.targetId:g.duel.challengerId));g.duel=null;g.phase='action';log(g,p.name+' nemohl nebo nechtěl odhodit Popravu a ztrácí 1 život.');applyDamage(g,opponent,p,{});return;}discard(g,p,c);g.duel.nextId=p.id===g.duel.challengerId?g.duel.targetId:g.duel.challengerId;log(g,p.name+' odhodil Popravu. Souboj pokračuje.');return;}
 if(event==="choice:respond"){const g=room.game;if(!g||g.phase!=="choice"||g.choice?.targetId!==p.id)throw Error("Teď nemáš žádnou volbu.");const choice=g.choice;if(choice.kind==="extortion"){const c=p.hand.find(x=>x.id===payload.cardId);if(!c)throw Error("Vyber kartu ze své ruky.");p.hand.splice(p.hand.indexOf(c),1);const source=room.players.find(x=>x.id===choice.sourceId);if(source?.alive)source.hand.push(c);else g.discard.push(c);log(g,p.name+" odevzdal kartu "+c.name+" za Výpalné.");}g.choice=null;g.phase="action";return;}
 if(event==="rescue:respond"){const g=room.game;if(!g||g.phase!=="rescue"||g.rescue?.targetId!==p.id)throw Error("Teď se nemůžeš zachránit.");if(payload.method==="doctor"){const c=p.hand.find(x=>x.id===payload.cardId&&x.kind==="heal");if(!c)throw Error("Nemáš Podzemního doktora.");discard(g,p,c);}else if(payload.method==="passport"){const c=p.equipment.find(x=>x.kind==="fakePassport");if(!c)throw Error("Nemáš Falešný pas.");p.equipment.splice(p.equipment.indexOf(c),1);g.discard.push(c);}else if(payload.method!=="decline")throw Error("Neplatná možnost záchrany.");const rescue=g.rescue;g.rescue=null;if(payload.method==="decline"){const attacker=g.players.find(x=>x.id===rescue.attackerId);eliminatePlayer(g,attacker,p,rescue.weaponKind);}else{p.hp=1;g.phase="action";log(g,p.name+" se zachránil a zůstává na 1 životě.");}return;}
 if(event==="ability:use"){useAbility(room,p,payload,sendPrivate);return;}
 if(event==="stash:store"){const g=room.game;if(!g||g.phase!=="action"||!current(g,p))throw Error("Skrýš můžeš použít pouze během svého tahu.");const stash=p.equipment.find(x=>x.kind==="stash");const card=p.hand.find(x=>x.id===payload.cardId);if(!stash)throw Error("Nemáš vyloženou Tajnou skrýš.");if(stash.storedCard)throw Error("Ve skrýši už jednu kartu máš.");if(!card)throw Error("Vyber kartu z ruky.");p.hand.splice(p.hand.indexOf(card),1);stash.storedCard=card;log(g,p.name+" uložil kartu do Tajné skrýše.");return;}
 if(event==="stash:retrieve"){const g=room.game;if(!g||g.phase!=="action"||!current(g,p))throw Error("Skrýš můžeš otevřít pouze během svého tahu.");const stash=p.equipment.find(x=>x.kind==="stash"&&x.storedCard);if(!stash)throw Error("Ve skrýši není žádná karta.");p.hand.push(stash.storedCard);stash.storedCard=null;log(g,p.name+" vyzvedl kartu z Tajné skrýše.");return;}
 if(event==="consigliere:play"){const g=room.game;if(!g||g.phase!=="action"||!current(g,p))throw Error("Consigliere můžeš použít pouze během svého tahu.");if(!p.equipment.some(x=>x.kind==="consigliere"))throw Error("Nemáš vyloženého Consigliere.");if(p.used.consigliereTurn===g.round+":"+p.id)throw Error("Consigliere už jsi v tomto tahu použil.");const top=g.discard[g.discard.length-1];if(!top||top.group!=="brown")throw Error("Vrchní karta odhazovacího balíčku není hnědá.");if(["dodge","falseTrail","heal"].includes(top.kind))throw Error("Tuto kartu nelze zahrát jako akční kartu z odhazovacího balíčku.");if(["execution","ambush","extortion","arson","settleScore","corruptCop","blacklist"].includes(top.kind)&&!payload.targetId)throw Error("Vyber cíl této karty.");g.discard.pop();p.hand.push(top);try{cardPlay(room,p,top.id,payload.targetId,payload);}catch(error){const i=p.hand.findIndex(x=>x.id===top.id);if(i>=0)p.hand.splice(i,1);g.discard.push(top);throw error;}const i=g.discard.findIndex(x=>x.id===top.id);if(i>=0){const [played]=g.discard.splice(i,1);g.deck.unshift(played);}p.used.consigliereTurn=g.round+":"+p.id;log(g,p.name+" použil Consigliere.");return;}
 if(event==="turn:end"){if(!p.drewThisTurn)throw Error("Nejdřív si dober karty.");endTurn(room,p);return;}
 throw Error("Neznámá herní akce.");
}
