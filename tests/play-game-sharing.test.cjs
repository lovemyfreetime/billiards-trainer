'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const E=require('../play-engine'),{view,actions}=require('../live-play');
function game(id){
 const n=Math.max(E.games[id].min,Math.min(2,E.games[id].max));
 return E.create({game:id,names:Array.from({length:n},(_,i)=>'Seat '+(i+1)),mode:'real',seed:94});
}
test('all 20 games have seat-filtered projections and one is solo',()=>{
 const expected={poker:['hand'],blackjack:['hand','total'],kelly:['target'],bounty:['target'],saboteur:['role'],battleship:['attacks','fleet']};
 const games=Object.keys(E.games);assert.equal(games.length,20);
 assert.deepEqual(games.filter(id=>E.games[id].max===1),['ghost']);
 for(const id of games){
  const state=game(id);
  for(let i=0;i<state.players.length;i++){
   const data=view(state,i);
   assert.equal(data.you,i);assert.equal(data.name,E.games[id].name);
   assert(data.players.every(p=>Object.keys(p).sort().join(',')==='name,stat'));
   assert.deepEqual(Object.keys(data.private).sort(),expected[id]||[],id);
   assert.equal(view({...state,localHostSeat:i},i),null);
   assert.equal(view(state,state.players.length),null);
  }
 }
});
test('private cards, votes and fleet decisions are limited to the proper seat and phase',()=>{
 const slices=[['poker','choose',['choose']],['blackjack','ready',['stand']],['saboteur','vote',['vote']],['battleship','fleet',['fleet-shuffle','fleet-lock']]];
 for(const [id,phase,permitted] of slices){
  const state={...game(id),phase,active:0,voteSeat:0};
  if(id==='poker')state.pending=['AS','KC'];
  assert.deepEqual(actions(state,0),permitted);
  assert.deepEqual(actions(state,1),[]);
  assert.deepEqual(actions({...state,localPaused:true},0),[]);
 }
 const p=game('poker');p.players[0].hand=[0];p.players[1].hand=[51];p.pending=[12,24];p.phase='choose';p.active=0;
 assert.deepEqual(view(p,0).private,{hand:[E.cardLabel(0)],choices:[E.cardLabel(12),E.cardLabel(24)]});
 assert.deepEqual(view(p,1).private,{hand:[E.cardLabel(51)]});
});
