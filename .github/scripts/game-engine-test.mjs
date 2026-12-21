import assert from "node:assert/strict";
import { createPlayer, handleGameEvent } from "../../cloudflare/game-engine.js";
import { cardDefs } from "../../cloudflare/game-data.js";

function fixture() {
  const players = ["A","B","C","D"].map((name,i) => {
    const p = createPlayer("p"+i,name);
    p.alive=true; p.ready=true; p.role=["Don","Detektiv","Nájemný vrah","Detektiv"][i];
    p.character=["Test",3,"Test","Test"]; p.hp=3; p.maxHp=3; p.bonus=false;
    p.hand=[]; p.equipment=[]; p.used={}; p.drewThisTurn=true;
    return p;
  });
  const room={code:"TEST1",hostId:"p0",status:"playing",players,game:{
    players,deck:[],discard:[],turn:0,round:1,phase:"action",attackUsed:false,
    pending:null,log:[],winner:null,calmUntil:null
  }};
  return {room,players,g:room.game};
}
const card=(kind,id)=>({...cardDefs.find(x=>x.kind===kind),id:id||kind+"-id"});
const quiet=()=>{};

{
  const {room,players}=fixture(); const p=players[0];
  p.equipment.push(card("stash","stash-1")); p.hand.push(card("heal","heal-1"));
  handleGameEvent(room,p.id,"stash:store",{cardId:"heal-1"},quiet);
  assert.equal(p.hand.length,0); assert.equal(p.equipment[0].storedCard.id,"heal-1");
  handleGameEvent(room,p.id,"stash:retrieve",{},quiet);
  assert.equal(p.hand[0].id,"heal-1"); assert.equal(p.equipment[0].storedCard,null);
}

{
  const {room,players,g}=fixture(); const p=players[0];
  p.equipment.push(card("consigliere","cons-1")); p.hp=2;
  const heal=card("heal","discard-heal"); g.discard.push(heal); g.deck.push(card("execution","deck-1"));
  handleGameEvent(room,p.id,"consigliere:play",{},quiet);
  assert.equal(p.hp,3); assert.equal(g.discard.some(x=>x.id===heal.id),false);
  assert.equal(g.deck[0].id,heal.id);
}

{
  const {room,players,g}=fixture(); const spy=players[1];
  spy.equipment.push(card("familySpy","spy-1"));
  const bottom=card("execution","spy-bottom"),second=card("heal","spy-second"),top=card("dodge","spy-top");
  g.deck=[bottom,second,top];
  handleGameEvent(room,players[0].id,"turn:end",{},quiet);
  assert.equal(g.phase,"start-choice"); assert.equal(g.startChoices[0].kind,"familySpy");
  handleGameEvent(room,spy.id,"start:respond",{choice:"deck"},quiet);
  const choices=g.startChoices[0].cards;
  assert.equal(choices.length,2);
  const keep=choices[0],other=choices[1];
  handleGameEvent(room,spy.id,"start:respond",{cardId:keep.id},quiet);
  assert.equal(spy.hand.some(x=>x.id===keep.id),true);
  assert.equal(g.deck[0].id,other.id);
  assert.equal(g.phase,"draw");
}

{
  const {room,players,g}=fixture(); const spy=players[1];
  spy.equipment.push(card("familySpy","spy-skip"));
  handleGameEvent(room,players[0].id,"turn:end",{},quiet);
  assert.equal(g.phase,"start-choice");
  handleGameEvent(room,spy.id,"start:respond",{choice:"skip"},quiet);
  assert.equal(g.phase,"draw");
  assert.equal(g.startChoices,null);
}

{
  const {room,players,g}=fixture(); const p=players[0],target=players[1];
  p.equipment.push(card("corruptCop","cop-1"));
  p.equipment[0].targetId=target.id;
  handleGameEvent(room,p.id,"turn:end",{},quiet);
  assert.equal(g.phase,"start-choice"); assert.equal(g.turn,1);
  handleGameEvent(room,target.id,"start:respond",{choice:"skip"},quiet);
  assert.equal(g.phase,"draw"); assert.equal(target.skipActionThisTurn,true);
  handleGameEvent(room,target.id,"game:draw",{},quiet);
  assert.equal(g.phase,"action");
  assert.throws(()=>handleGameEvent(room,target.id,"card:play",{cardId:"missing"},quiet));
  handleGameEvent(room,target.id,"turn:end",{},quiet);
  assert.equal(target.skipActionThisTurn,false);
}

{
  const {room,players,g}=fixture(); const p=players[0],target=players[1];
  p.equipment.push(card("weaponSawed","sawed-1"));
  g.phase="defense"; g.pending={attackerId:p.id,targetId:target.id,card:card("execution"),weaponKind:"weaponSawed",damage:1};
  handleGameEvent(room,target.id,"defense:respond",{mode:"take"},quiet);
  assert.equal(g.phase,"weapon-choice");
  handleGameEvent(room,p.id,"weapon:respond",{choice:"damage"},quiet);
  assert.equal(target.hp,2); assert.equal(g.weaponChoice,null);
}

{
  const {room,players,g}=fixture(); const target=players[1];
  target.equipment.push({...card("blacklist","blacklist-1"),targetId:target.id});
  const defense=card("dodge","dodge-1"),extra=card("heal","extra-1");
  target.hand.push(defense,extra);
  g.phase="defense"; g.pending={attackerId:players[0].id,targetId:target.id,card:card("execution"),weaponKind:"none",damage:1};
  handleGameEvent(room,target.id,"defense:respond",{mode:"card",cardId:defense.id,extraCardId:extra.id},quiet);
  assert.equal(target.hand.length,0); assert.equal(g.discard.length,2);
}

{
  const {room,players,g}=fixture(); const bomb=card("carBomb","bomb-1");
  bomb.cards=[card("heal","fuel-1"),card("heal","fuel-2")];
  players[0].equipment.push(bomb); g.discard.push(card("heal","fuel-3"));
  handleGameEvent(room,players[0].id,"turn:end",{},quiet);
  assert.equal(players[1].hp,1); assert.equal(players[1].equipment.some(x=>x.kind==="carBomb"),false);
}

{
  const {room,players}=fixture(); const p=players[0];
  p.character=["Dr. Viktor “Řezník z přístavu” Kovács",4,"Doktor","Test"];
  p.hp=2; p.hand=[card("heal","doctor-brown-1"),card("execution","doctor-brown-2")];
  handleGameEvent(room,p.id,"ability:use",{cardIds:p.hand.map(x=>x.id)},quiet);
  assert.equal(p.hp,3); assert.equal(p.hand.length,0);
}

{
  const {room,players,g}=fixture(); const p=players[0];
  p.character=["Marco “Účetní” Ferretti",4,"Finančník","Test"];
  const previous=card("heal","marco-top"),discarded=card("execution","marco-discard");
  g.discard.push(previous); p.hand.push(discarded);
  handleGameEvent(room,p.id,"ability:use",{cardId:discarded.id},quiet);
  assert.equal(p.hand.length,1); assert.equal(p.hand[0].id,previous.id);
  assert.equal(g.discard.at(-1).id,discarded.id);
}

{
  const {room,players,g}=fixture(); const p=players[1];
  p.character=["Don Carlo “Pavouk” Conti",4,"Stratég","Test"];
  const a=card("execution","carlo-a"),b=card("heal","carlo-b"),c=card("dodge","carlo-c");
  g.deck=[a,b,c];
  handleGameEvent(room,players[0].id,"turn:end",{},quiet);
  assert.equal(g.startChoices[0].kind,"donCarlo");
  handleGameEvent(room,p.id,"start:respond",{choice:"peek"},quiet);
  const choices=g.startChoices[0].cards;
  assert.equal(choices.length,3);
  handleGameEvent(room,p.id,"start:respond",{cardIds:[choices[0].id,choices[1].id]},quiet);
  assert.equal(p.hand.length,2); assert.equal(g.discard.length,1); assert.equal(g.phase,"draw");
}

{
  const {room,players,g}=fixture(); const p=players[0];
  const launder=card("launder","launder-1");
  const selected=[card("heal","launder-a"),card("execution","launder-b")];
  const keep=card("dodge","launder-keep");
  p.hand=[launder,...selected,keep]; g.deck=[card("heal","draw-a"),card("heal","draw-b"),card("heal","draw-c")];
  handleGameEvent(room,p.id,"card:play",{cardId:launder.id,cardIds:selected.map(x=>x.id)},quiet);
  assert.equal(p.hand.length,4); assert.equal(g.discard.length,3); assert.equal(g.deck.length,0);
}

{
  const {room,players}=fixture(); const vinny=players[1],observer=players[2];
  vinny.character=["Vinny “Pojistka” Mancini",4,"Přeživší","Test"];
  observer.character=["Rosa Moretti",4,"Matriarcha","Test"];
  vinny.hp=1; vinny.hand=[];
  const attacker=players[0];
  const deckCard=card("execution","vinny-lethal-draw"),rosaCard=card("heal","rosa-lethal-draw");
  room.game.deck=[rosaCard,deckCard];
  room.game.turn=0;
  room.game.phase="action";
  // Lethal damage is resolved through the defense response path.
  room.game.pending={attackerId:attacker.id,targetId:vinny.id,card:card("execution"),weaponKind:"none",damage:1};
  room.game.phase="defense";
  handleGameEvent(room,vinny.id,"defense:respond",{mode:"take"},quiet);
  assert.equal(vinny.alive,false);
  assert.equal(observer.hand.length,1,"Rosa Moretti draws when another player loses a life, including lethal damage.");
  assert.equal(observer.hand[0].id,rosaCard.id);
}

{
  const {room,players,g}=fixture();
  const target=players[1],matteo=players[2];
  matteo.character=["Matteo “Hrobař” Greco",4,"Sběratel","Test"];
  matteo.hp=2;
  const handCard=card("execution","matteo-hand");
  const gear=card("stash","matteo-gear");
  const hidden=card("execution","matteo-stash");
  target.hand=[handCard];
  target.equipment=[{...gear,storedCard:hidden}];
  target.hp=1;
  g.phase="defense";
  g.pending={attackerId:players[0].id,targetId:target.id,card:card("execution"),weaponKind:"none",damage:1};
  handleGameEvent(room,target.id,"defense:respond",{mode:"take"},quiet);
  assert.equal(target.alive,false);
  assert.equal(matteo.hand.length,3,"Matteo must collect hand, equipment and the card stored under it.");
  assert.equal(matteo.hp,3,"Matteo heals one life after another player is eliminated.");
}

{
  const {room,players,g}=fixture();
  const gino=players[0],loser=players[1];
  gino.character=["Gino “Falešný hráč” Morelli",4,"Hazardér","Test"];
  g.deck=[card("heal","gino-duel-reward")];
  g.duel={challengerId:gino.id,targetId:loser.id,nextId:loser.id};
  g.phase="duel";
  handleGameEvent(room,loser.id,"duel:respond",{},quiet);
  assert.equal(gino.hand.length,1,"Gino draws one card after winning a duel.");
  assert.equal(gino.hand[0].id,"gino-duel-reward");
}

{
  const {room,players,g}=fixture();
  const attacker=players[0], first=players[1], second=players[2];
  const war=card("gangWar","gang-war-card"), defense=card("dodge","gang-war-dodge");
  attacker.hand=[war]; first.hand=[defense]; second.hand=[];
  handleGameEvent(room,attacker.id,"card:play",{cardId:war.id},quiet);
  assert.equal(g.phase,"gang-war");
  assert.equal(g.gangWar.queue[g.gangWar.index],first.id);
  handleGameEvent(room,first.id,"gangwar:respond",{cardId:defense.id},quiet);
  assert.equal(g.gangWar.queue[g.gangWar.index],second.id);
  assert.equal(first.hp,3);
  handleGameEvent(room,second.id,"gangwar:respond",{},quiet);
  assert.equal(second.hp,2);
  handleGameEvent(room,players[3].id,"gangwar:respond",{},quiet);
  assert.equal(players[3].hp,2);
  assert.equal(g.phase,"action");
  assert.equal(g.gangWar,null);
}

{
  const {room,players,g}=fixture();
  const attacker=players[0], daniel=players[1];
  daniel.character=["Daniel Brooks",4,"Řidič","Test"];
  const shot=card("execution","daniel-shot");attacker.hand=[shot];
  handleGameEvent(room,attacker.id,"card:play",{cardId:shot.id,targetId:daniel.id},quiet);
  assert.equal(g.phase,"choice");
  assert.equal(g.choice.kind,"danielEscape");
  handleGameEvent(room,daniel.id,"choice:respond",{choice:"escape"},quiet);
  assert.equal(g.phase,"action");
  assert.equal(daniel.used.danielRound,g.round);
  assert.equal(attacker.hand.length,0);
  assert.equal(daniel.hp,3);
}

{
  const {room,players,g}=fixture();
  const capone=players[1],attacker=players[0];
  capone.character=["Al “Kmotr” Capone",4,"Boss","Test"];capone.used.caponeShield=true;
  const shot=card("execution","capone-shot");attacker.hand=[shot];
  handleGameEvent(room,attacker.id,"card:play",{cardId:shot.id,targetId:capone.id},quiet);
  assert.equal(g.choice.kind,"caponeToll");
  const payment=card("heal","capone-payment");attacker.hand.push(payment);
  handleGameEvent(room,attacker.id,"choice:respond",{cardId:payment.id},quiet);
  assert.equal(capone.hand[0].id,payment.id);
  assert.equal(g.phase,"defense");
}
{
  const {room,players,g}=fixture();
  const attacker=players[0],sophia=players[1];
  sophia.character=["Sophia “Černá vdova” Bellini",4,"Manipulátorka","Test"];
  const extortion=card("extortion","sophia-extortion"),payment=card("heal","sophia-payment");
  attacker.hand=[extortion,payment];
  handleGameEvent(room,attacker.id,"card:play",{cardId:extortion.id,targetId:sophia.id},quiet);
  assert.equal(g.choice.kind,"sophiaToll");
  handleGameEvent(room,attacker.id,"choice:respond",{cardId:payment.id},quiet);
  assert.equal(sophia.hand[0].id,payment.id);
  assert.equal(g.choice.kind,"extortion");
  assert.equal(g.phase,"choice");
}
{
  const {room,players,g}=fixture();
  const vera=players[0],sophia=players[1];
  vera.character=["Vera Conti",3,"Kapsářka","Test"];
  sophia.character=["Sophia “Černá vdova” Bellini",4,"Manipulátorka","Test"];
  const stolen=card("heal","sophia-ability-target"),payment=card("execution","sophia-ability-payment");
  vera.hand=[payment];sophia.hand=[stolen,card("dodge","sophia-ability-extra"),card("heal","sophia-ability-extra2"),card("execution","sophia-ability-extra3")];
  handleGameEvent(room,vera.id,"ability:use",{targetId:sophia.id},quiet);
  assert.equal(g.choice.kind,"sophiaAbilityToll");
  handleGameEvent(room,vera.id,"choice:respond",{cardId:payment.id},quiet);
  assert.equal(sophia.hand.length,4,"Sophia receives one card, then Vera resolves her theft ability.");
  assert.equal(vera.hand.length,1);
  assert.equal(vera.hand[0].id,payment.id,"The payment is the only card available for Vera to take.");
}
{
  const {room,players,g}=fixture();
  const frankie=players[0],target=players[1];
  frankie.character=["Frankie “Kulomet” Castellano",4,"Střelec","Test"];
  const dodge=card("dodge","frankie-dodge");frankie.hand=[dodge];
  handleGameEvent(room,frankie.id,"card:play",{cardId:dodge.id,targetId:target.id},quiet);
  assert.equal(g.phase,"defense");
  assert.equal(g.pending.targetId,target.id);
  assert.equal(frankie.hand.length,0);
}
{
  const {room,players,g}=fixture();
  const shooter=players[0],target=players[1];
  shooter.equipment=[card("weaponSniper","sniper")];
  shooter.hand=[card("execution","sniper-shot")];
  shooter.playedThisTurn=2;
  handleGameEvent(room,shooter.id,"card:play",{cardId:shooter.hand[0].id,targetId:target.id},quiet);
  assert.equal(g.pending.damage,2,"Sniper damage depends on whether another attack was made, not other cards played.");
}
{
  const {room,players,g}=fixture();
  const attacker=players[0],capone=players[1];
  capone.character=["Al “Kmotr” Capone",4,"Boss","Test"];capone.used.caponeShield=true;
  const war=card("gangWar","capone-global-war"),payment=card("heal","capone-global-payment");
  attacker.hand=[war,payment];
  handleGameEvent(room,attacker.id,"card:play",{cardId:war.id},quiet);
  assert.equal(g.choice.kind,"caponeTollGlobal");
  handleGameEvent(room,attacker.id,"choice:respond",{cardId:payment.id},quiet);
  assert.equal(g.phase,"gang-war");
  assert.equal(capone.hand.some(x=>x.id===payment.id),true);
}
{
  const {room,players,g}=fixture();
  const attacker=players[0],daniel=players[1];
  daniel.character=["Daniel Brooks",4,"Řidič","Test"];
  const blacklist=card("blacklist","daniel-blacklist");attacker.hand=[blacklist];
  handleGameEvent(room,attacker.id,"card:play",{cardId:blacklist.id,targetId:daniel.id},quiet);
  assert.equal(g.choice.kind,"danielEscape");
  handleGameEvent(room,daniel.id,"choice:respond",{choice:"escape"},quiet);
  assert.equal(daniel.equipment.length,0);
  assert.equal(attacker.hand.length,0);
}
console.log("PASS: Capone mass protection and Daniel blue-card escape,  Frankie attack conversion and sniper,  Sophia ability toll,  Capone shield, Sophia toll,  Daniel escape,  interactive Gang War,  launder, stash, Consigliere, doctor, Marco Ferretti, corrupt cop, sawed shotgun, blacklist and car bomb effects.");
