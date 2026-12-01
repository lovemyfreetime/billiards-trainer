'use strict';
const G=require('./learning-lab-shot-reading.cjs');
const {length,delta,nm,pocketWords:pw,landmark}=G;
const diag=n=>`${(Math.round(n*10)/10).toFixed(1)} diamond${Math.round(n*10)===10?'':'s'}`;
const qt=n=>['almost full','three-quarter','half-ball','thin','very thin'][n<10?0:n<22?1:n<38?2:n<58?3:4];
const joins=(a,b)=>a&&b?'the '+a.id+' and '+b.id:'the nearest pair';
const c1=s=>s[0].toUpperCase()+s.slice(1);
const studio={
 54:'Before moving the white to the next starting mark, put your eyes behind the object-to-pocket line and memorize where that line runs into the pocket. The visible overlap changes as you move. The target line does not.',
 86:'On this cut, sketch a right angle off the 1’s line before watching the 8 or the two stripes. If the white bends before it reaches either stripe, change what survives at impact. Don’t use a speed change to explain what was a spin change.',
 114:'When the white finishes frozen to a cushion, check the pot you can reach with almost no elevation before reaching for a low tip. An ordinary high hit from that restricted bridge can win back useful cloth without the risk of forcing draw.',
 390:'Pick a side of the first row and plan to stay there until it’s clear. Don’t pot the easiest ball in the second row just because it’s available. It’s often the only simple bridge into that row after the first one is gone.',
 611:'Treat the five side-pocket draw shots as five tests of when backspin reaches impact. If a more distant start stops rather than draws, don’t alter the pocket line. Prove a small return at that distance before trying to reach the whole way back.',
 638:'With ball in hand, don’t automatically place the white on the straight-in line. Walk the second corner line backward first. Then put the white where a small, repeatable cut can leave you on the correct side for it.',
 786:'Before committing to solids, call which one will get you to the 8. Don’t use that key ball to get out of early traffic unless you can name another ball that takes over its job.',
 918:'On the cross, decide which arm you have to finish on before you pot the 5. Use the center of the cross as a transfer point, not a place to stop on the line of another ball. You want access to the next arm from the open side.',
 924:'The tempting leave in a row drill is straight down the row, where the next ball can hide its neighbor. Give the white a small angle on one side of the line and preserve that side until a ball clearly needs you to cross.',
 976:'Use a half-ball hit as a visual ruler. Line the cue-ball center up with the outside edge of the object ball while standing, then look at the same picture for the mirror cut. Rebuild that edge at each distance instead of carrying over the old stance.',
 1040:'Call which cluster ball you want to brush with follow before you set the 1. If the white reaches the middle of the pair, you’ve given up control. A smaller edge contact can open the pocket lane and leave the white playable.',
 1056:'On the 30° cut, put the tangent on the cloth in your mind before choosing pace. Let the white take the 90° direction off the ball, then watch whether it reaches the called face of the cluster. Fix a bend before impact separately from a poor hit on the pair.',
 1072:'If the white won’t draw far enough toward the pair, don’t guess at a thinner cut. Keep the pocket line fixed and prove that the cue ball bends back from the tangent after impact. Once it makes that turn, judge how much speed is left for the cluster.',
 1088:'Sight back from the 9’s pocket before setting the follow shot on the 1. Favor a last leg that approaches that line lengthwise. If you roll slightly long, you should still see the right side of the 9 instead of leaving the opposite cut.',
 1104:'Picture the cue ball’s tangent off the 1 and the incoming line you need for the 9. If those lines meet only at one exact spot, don’t demand perfect speed. A little roll or draw can turn your approach into a longer usable window.',
 1120:'Draw only far enough to open the angle on the 9. Keep your speed steady on the 1 and ask where the white turns after impact. A beautiful draw that crosses the 9’s line is worse than a smaller draw that stays on its useful side.',
 1136:'Work from the 9 backward through the middle ball before playing the shallow opening cut. If your first leave makes the second ball dead straight, you may have taken away the only easy route to the 9.',
 1288:'Close to the rail, look at the small patch of cloth the white has to reach before the curve can help. If it starts curving too late, aim or elevation is the first question. Don’t try to fix it by guessing a much harder stroke.',
 248:'On the 3, put the weight of the bridge into the heel of your hand before aiming over the 14. Then move to the 1 and repeat over the 13. If your head rises to see the cue, reset the bridge, not the aim.',
 316:'Call the corner you want to escape before the first pot. Hear the short cushion, then the long one. If the white passes the first checkpoint but misses the 8’s side, fix the rebound or the pace instead of thinning the pot.',
 498:'Start closest and picture where the tip would finish if the 1 vanished. When you move the cue ball back, keep that same finish. Three misses favoring the same jaw are a delivery clue, not a signal to keep changing pocket lines.',
 508:'Sight the stripe back from the landing end. If the white hits the correct cushion but crosses the stripe on the way back, fix the rebound angle before touching speed. If it stays on the stripe and stops short, add pace only.',
 556:'Score the middle of a band, not the edge that barely counts. On a good pot that lands in the wrong band, aim at the same spot and change only enough speed to move the finish one band. Then try to call that move in advance.',
 565:'Make your stop shot the zero mark. From the same setup, get one finish a little forward and one a little back before chasing the distant ends of the fan. If all three shots roll the same way, your tip or pace is changing too little at impact.',
 702:'Before shooting the opener, point to the first unobstructed pot the blocker will leave behind. A small brush that opens that exact pocket lane has done its job. Moving the ball farther can just trade one blocker for another.',
 745:'On the one- to four-width ladder, keep the first rail reference unchanged. Count the rebounds, then check where the white runs out of speed. If it touches an extra rail, subtract speed before you move the line.',
 849:'A straight pot can still be a bad stop. On the side-pocket line, let the cue ball tell you whether it reached impact sliding. If it creeps forward, deliver a little more surviving stun. If it backs up, you crossed into draw.',
 850:'Keep the same full side-pocket aim you used for the stop shot. Watch the first turn of the cue ball after contact rather than how far it eventually goes. If it hesitates before advancing, it wasn’t rolling freely into the 1.',
 851:'On the full side-pocket shot, dial in one ball-width of return before trying to draw back a diamond. If the white moves sideways as it returns, square up the hit again. More low tip won’t fix an off-center collision.',
 885:'Set the 8’s bank and the cue ball’s finish separately. Once the 8 is crossing the chosen cushion, don’t thin the hit to kill the cue ball. Adjust the stroke or choose a more forgiving bank instead.',
 886:'Pick the cue-ball contact on the 9 from the 9’s pocket line, then work backward to the 8. If the white never crosses that contact point, stronger pace will only send it to the wrong place sooner.',
 909:'Playing to the same corner does not mean playing all four balls from the same line. Look for the leave that puts the last two shots on the same side of the 8’s path, so you can finish without crossing traffic.',
 941:'Trace the path from the 9 back to the 8 before you place the cue ball for the 3. This layout has more than one cross-table transfer. If you spend your angle on the easy first pot, the awkward transfer has to be made later from a worse ball.',
 1296:'For the multi-cushion lag, watch the first cushion like a starting line. If the white misses the next cushion point, re-aim. If it follows the rails in the right order and just dies early, keep the line and add a little pace.',
 1301:'Map the two side-pocket balls first. The remaining pair only gets a useful hit if the cue ball leaves the opening collision on its own clean lane. Judge the two stages separately instead of adding speed when only the second stage fails.',
 1349:'For the four-rail kick, read the final diagonal back from the 1 before choosing the first rail. A line that reaches the right last cushion but crosses a blocker on the way in isn’t recoverable by adding speed.',
 1352:'Look at the second ball of the next pair before shooting this one. Make the cue ball stop on the side that can still see the next full hit. Clearing the current pair is only half the drill if it takes away your next angle.',
 1353:'Start by checking the two side-pocket lines, then check the outside four. If the whole butterfly drifts left or right, fix the square hit first. If only one wing misses, correct that wing’s line rather than hitting the whole group harder.',
};
function guidance(r,as,ordinal = 0){
 const {cue,balls,shot,alt,target,next,nextPocket,closePair,objRail,cueRail,routeBlock,named:n,c,pocketCandidates}=r;
 const q=target?nm(target):'the white', o=shot?.good?pw(shot.p):r.holdPocket?pw(r.holdPocket):'the called pocket';
 const desc=target?nm(target)+' '+landmark(target):'the white '+landmark(cue);
 const tipHole=shot?.good&&shot.p.side?'one jaw of '+o:o;
 const obs=shot?.good&&shot.long>3.6?'From '+diag(shot.long)+' out,':shot?.good&&shot.long<1.1?'With only '+diag(shot.long)+' into the hit,':'On this '+(shot?.good?qt(shot.angle)+' contact':'setup')+',';
 const useAngle=n||Math.round(shot?.angle||0);
 const rail=railsName(shot,cueRail,objRail), pair=closePair?joins(closePair.a,closePair.b):null;
 const startSpace=cueRail.dist<.31?`With the white near the ${cueRail.name}`:`With the white starting ${landmark(cue)}`;
 const angular=useAngle>=55?'Aim at the center of the ghost ball, not at the thin sliver you hope to hit. On this much cut, a tiny inward move is a much thicker hit.':
  useAngle>=38?'Compare your contact to half-ball before you get down. Most thick misses here come from letting your eyes pull the cue back toward the object ball.':
  useAngle>=23?'Use half-ball as your reference first, then move only what the pocket line asks for. The far jaw is feedback on thickness, not permission to steer.':
  'Stand on the object-to-pocket line first. The easy mistake on a nearly full hit is to turn a small cut into an accidental straight shot.';
 const result=(text,lens)=>({text,lens});
 if(as?.type==='lag'){
   const edge=as.distance<=1.1?'a diamond before the finish':'half a diamond before the finish';
  return result(`Start ${landmark(cue)} and picture the white coasting through ${edge}. Keep the first half of the stroke tempo unchanged. If it passes that reference and rolls long, subtract speed without changing tip height.`,'pace');
 }
 if(as?.type==='kick')return result(`Find the ${as.route.r.name} first, then look from that cushion to ${q}. If the white crosses the cushion spot and misses the ball anyway, change the rebound correction, not the entire aim. The mirror line is only a starting estimate.`,'rail');
 if(as?.type==='pot'||as?.type==='position'){
  if(as.type==='position'&&as.next) return result(`Before you pot ${q} in ${o}, sight back from ${pw(as.p2)} through the ${as.next.id}. Try to roll into that next-shot line from its long side. That gives a small speed miss room to breathe${as.blocker?' without pushing you behind '+nm(as.blocker):''}.`,'line');
  if(shot?.angle>42)return result(`On this ${qt(shot.angle)} cut of ${desc}, commit to ${o} before you lower the cue. ${angular}`,'cut');
  if(shot?.run>3.4)return result(`For the long pot of ${q} to ${o}, pick a point on its line one diamond past the ball. See whether ${q} crosses that point as you hold your finish. A crooked start is easier to see there than at the far jaw.`,'cut');
  if(objRail?.dist<.25)return result(`Read the lane from ${q} to ${o} with your eyes at ball height. The ${objRail.name} takes away room on one side, so make a positive hit at the pocket’s open face before chasing a cue-ball leave.`,'cut');
  return result(`Sight from ${o} back through ${q} ${landmark(target)}. After each attempt, name the first error you could see: wrong departure on ${q}, or white rolling too far. Only the first calls for changing your pot aim.`,'delivery');
 }
 switch(r.skill){
  case 'cut':{
   if(n)return result(`On the ${n}° reference cut, use ${o} as the goal and the ${target?.id||'marked'} ball’s outside edge to check your contact. ${angular} ${shot?.long>4?'From the longer starts, rebuild the contact while standing rather than stretching the same stance.':''}`.trim(),'cut');
   if(routeBlock)return result(`Check the gap beside ${nm(routeBlock.ball)} before you commit to the cut on ${q}. Sight the cue-ball center to the ghost ball and then ${q} to the pocket. If either lane is closed, choosing a different line beats trying a finer cut.`,'cut');
   if(shot?.good)return result(`${obs} sight ${q} to ${o} first, then step back to the white. ${angular}`,'cut');
   return result(`For ${desc}, mark the intended pocket line before looking at the cue ball. If the overlap is too small for a comfortable direct pot, use the lesson to read that limit rather than steering the cue toward the jaw.`,'cut');
  }
  case 'throw':{
   if(useAngle<=16)return result(`At this nearly full ${useAngle||'opening'} hit on ${q}, first check that you didn’t introduce accidental side. Keep one contact toward ${o}, then compare the slow slide and a firmer hit. A different starting overlap ruins the throw comparison.`,'throw');
   if(useAngle<=41)return result(`Use the ${useAngle}° cut on ${q} as a throw test. Freeze the overlap and compare the slow sliding stroke with a firmer one toward ${o}. Watch the ball’s opening line, not just which jaw it reaches.`,'throw');
   return result(`On the ${useAngle||'thin'} cut on ${q}, change pace only after your contact is repeatable. A hair too thick moves this ball more than the small throw change you’re looking for. Keep the same starting cut to ${o}, then compare the departures.`,'throw');
  }
  case 'follow':case 'followLeave':case 'followBreak':{
   if(r.skill==='followBreak'&&pair)return result(`Before the ${n||useAngle||'opening'}° hit on ${q}, choose the open side of ${pair}. With forward roll, watch the white bend off the initial departure. Aim to brush the edge you called, not to run the cue ball through the middle of both balls.`,'breakout');
   if(r.skill==='followLeave'&&next)return result(`Watch the white begin rolling forward off ${q} before you judge the leave for ${nm(next)} ${landmark(next)}. When you can, send the white along the line into ${pw(nextPocket)} rather than skimming across it. Increase pace only if that forward turn is already right.`,'line');
   if(cueRail.dist<.36)return result(`${startSpace}, give yourself room for the tip on the ${q.replace(/^the /,'')} first. Keep the stroke as level as the rail permits, and watch whether the white carries forward before you ask it to reach the next cushion.`,'motion');
   if(shot?.good&&shot.angle<13)return result(`On this full look at ${q} to ${o}, use the line past the ball as a ruler. If the white drifts sideways, square up the hit before adding follow. Set the amount of roll by where you want the white to stop, not by how high you can hit it.`,'motion');
   return result(`After contact on ${desc}, watch the white’s forward turn toward the ${rail}. If it shoots sideways first and never bends far enough, compare what survived at impact before adding speed. Keep the pot line fixed.`,'motion');
  }
  case 'draw':case 'drawLeave':case 'drawBreak':{
   if(r.skill==='drawBreak'&&pair)return result(`Check the tangent off ${q} before trying to get below ${pair}. Backspin bends away from the tangent line toward the incoming side. If that turn can’t reach the edge you want, a harder draw won’t fix your first contact.`,'breakout');
   if(r.skill==='drawLeave'&&next)return result(`Give the white an angle on ${nm(next)} ${landmark(next)}, not just an impressive amount of draw. On ${q}, start with the smallest return that opens ${pw(nextPocket)} for the next ball. Add reach only if the return comes off on the correct side.`,'line');
   if(shot?.long>=3.15)return result(`With ${diag(shot.long)} to ${q}, backspin has time to wear off. Watch the first move after impact. If it turns forward, shorten a practice attempt and prove your tip contact there before trying to force this longer return.`,'motion');
   if(cueRail.dist<.38)return result(`${startSpace}, make a clean low contact on the white before chasing distance off ${q}. If the rail forces elevation, rehearse a smaller return with a shorter bridge rather than lifting higher and driving harder.`,'delivery');
   if(shot?.good&&shot.angle>36)return result(`${obs} draw off ${q} bends away from the tangent line, not straight back to the cue. Call the first spot it should turn toward ${landmark(cue)}. If that turn is wrong, fix the contact before asking for a longer return.`,'motion');
   return result(`Watch the white leave ${desc}. If it hesitates and comes back only a little, you’re close to stun at impact. Find a controlled one-ball-width return first. Then tune speed without letting the tip creep up the white.`,'motion');
  }
  case 'stun':case 'stunLeave':case 'stunBreak':{
   if(r.skill==='stunBreak'&&pair)return result(`Trace a right angle off the pot line of ${q} toward the edge of ${pair}. The sliding cue ball should start along that tangent, then the cluster changes its travel. Diagnose drift before the pair separately from the hit on the pair.`,'breakout');
   if(r.skill==='stunLeave'&&next)return result(`Find the tangent off ${q}, then compare it with the line back from ${pw(nextPocket)} through ${nm(next)}. If you have to run exactly across that next-shot line to get shape, consider a tiny amount of roll or draw rather than demanding perfect speed.`,'line');
   if(shot?.good&&shot.angle<12)return result(`For a nearly full hit on ${desc}, separate a stop from a sliding leave. If the white creeps along the pot line, it had roll at impact. If it drifts sideways with no creep, check overlap first. Speed alone won’t square it up.`,'motion');
   return result(`At the contact point on ${desc}, imagine a right angle to ${o}. That is the slide reference, not the final path after a cushion. If the white bends toward the pocket line or back toward you before the rail, correct the spin left at impact.`,'motion');
  }
  case 'leave':{
   if(next)return result(`Sight back from ${pw(nextPocket)} through ${nm(next)} ${landmark(next)} before you hit ${q}. Choose an area on the side that lets your next stroke go where the pattern needs it. A big zone entered along the line beats a small target crossed at full speed.`,'line');
   return result(`Before potting ${desc}, choose a landing patch that keeps the white away from the ${rail}. If a short or long finish would both be playable, your route is forgiving. If one extra roll would trap you on the cushion, leave more room.`,'line');
  }
  case 'rotation':case 'pattern':{
   const ordered=r.skill==='rotation';
   const available=r.eligible.filter(b=>b.id!==8||ordered);
   const last=ordered?balls.at(-1):r.balls.find(x=>x.id===8)||available.at(-1);
   const trap=routeBlock?.ball||closePair?.a;
   if(available.length<=1)return result(`On your last shot with ${desc}, call ${o} and mark where the white must not go. If the sliding departure aims at a pocket, plan a different cue-ball action before lowering the cue. A made last ball with a scratch is no finish.`,'line');
   if(ordered&&next&&!shot?.good)return result(`There’s no generous straight route to ${desc} from this start. Don’t skip ahead to ${nm(next)}. Read the shortest legal first contact, then decide whether a pot or safety is the higher-percentage move.`,'safety');
   if(ordered&&next&&last?.id===next.id)return result(`Before the ${target?.id} drops, settle which face of ${nm(next)} you want for ${pw(nextPocket)}. The winning leave from ${o} isn’t just close to the ball. It gives you daylight between the white’s departure and the nearest pocket.`,'line');
   if(trap&&last)return result(`Trace the route for ${nm(last)} ${landmark(last)} backward before opening on ${q}. Keep one easy recovery ball available until you’re past ${nm(trap)}. If your current shot would take that option off the table, plan its replacement now.`,'pattern');
   if(next)return result(`Write the first transfer as ${target?.id} to ${next.id}, then check ${nm(next)}’s route to ${pw(nextPocket)} before settling for the closest leave. If you're crossing the shot line, slow the final leg or pick a longer approach along the line.`,'line');
   return result(`Before opening on ${desc}, choose the ball that can give you the next easy angle and identify the hardest ball in this half. Keep the easy ball until its job is done. Don’t spend it just because you have a clean pot now.`,'pattern');
  }
  case 'rail':case 'spinRail':{
   const qword=r.skill==='spinRail'?'With one small change in side,':'On a second attempt,';
   return result(`After the pot on ${desc}, call the first cushion before calling the leave${next?' for '+nm(next):''}. ${qword} compare where the white arrives at the cushion before comparing where it rebounds. If the first point moved, you did not isolate the rebound.`,'rail');
  }
  case 'kick':{
   const k=target&&G.kick(cue,target,r.all);
   return result(k?`Use the ${k.r.name} as a mirror reference to reach ${desc}. Read the last leg to the ball before calling the first diamond. Once the route is close, adjust for the cushion a little at a time at one speed.`:`Look back from ${desc} toward your planned last cushion. If the final leg crosses ${routeBlock?nm(routeBlock.ball):'the traffic between the rail and the target'}, choose another cushion route before adding side. Keep the last approach clear first.`,'rail');
  }
  case 'bank':{
   const b=target&&G.bank(cue,target,r.all);
   return result(b?`For the bank of ${q}, sight from ${pw(b.p)} back to the ${b.r.name}. Set a mirror reference and shoot one repeatable speed. If the ball’s approach to the rail is right but the return is short, adjust the rebound, not the potting contact.`:`For ${desc}, verify the object-ball lane to the first rail and from that rail to the pocket separately. Your cue ball hitting the intended spot does not mean the object ball got its bank angle. Check its rail contact before adding side.`,'rail');
  }
  case 'safety':{
   const screen=routeBlock?.ball||r.others.find(b=>length(b,target||cue)<1.55)||r.others[0];
   return result(screen?`Call the finish of ${q} and use ${nm(screen)} ${landmark(screen)} as your screen. From the opponent’s resting cue-ball spot, try to see both outside edges of the ball they have to hit. If they see an edge, judge how much distance your safety still bought you.`:`With just ${q} to defend against, don’t invent a blocker. Separate the balls and leave the white near the ${cueRail.name} without offering a simple straight-in reply. Look back from the opponent’s cue-ball spot before calling it safe.`,'safety');
  }
  case 'bridge':{
   const obstacle=r.others.slice().sort((a,b)=>length(a,cue)-length(b,cue))[0];
   return result(obstacle?`Set the bridge to clear ${nm(obstacle)} before sighting ${q}. Put weight through the heel of your bridge hand, then make two free practice swings. If the cue would graze the ball, rebuild the bridge rather than lifting during the delivery.`:`On this reach to ${desc}, set the bridge so the cue clears the ${cueRail.name} without climbing. If the tip wobbles at the end of the backswing, shorten the bridge or use the rest before striking.`,'delivery');
  }
  case 'delivery':return result(`${startSpace}, pick one finish point for the tip through the white toward ${q}. On paired attempts, stay down and see whether a miss favors the same jaw. A consistent side miss tells you more about steering than one lucky pot.`,'delivery');
  case 'speed':return result(`Call the white’s resting spot after the shot on ${desc}, then judge where it begins coasting. If two attempts both finish short but track the right line, add a little pace. If one misses left and the next right, solve the start line first.`,'pace');
  case 'breakout':case 'break':{
   if(pair)return result(`Mark the pocket line you’re trying to open before you hit ${q}. Move ${pair} only enough to create that lane; the group’s spread is not the score. Keep track of where the white ends so the new opening is actually playable.`,'breakout');
   return result(`Use ${desc} as the checkpoint for the hit. Compare the cue ball’s control at two speeds before judging the spread. If the white escapes sideways, regain that contact before you chase a harder stroke.`,'breakout');
  }
  case 'combo':case 'comboCarom':case 'objectCarom':{
   const other=balls.find(b=>b.id===9&&b.id!==target?.id)||r.others.find(b=>b.id===3)||r.others[0];
   if(r.skill==='comboCarom'&&r.others.length>=2){
    const receiver=r.others.find(b=>b.id!==9)||r.others[0],carom=r.others.find(b=>b.id===9)||r.others.at(-1);
    return result(`Read the ${receiver.id}’s pocket line back into ${q} first. Then call the white’s separate line to the ${carom.id}. Check both after the ${n||useAngle||'opening'}° hit. Getting the combination right does not prove the cue ball has the carom.`,'motion');
   }
   return result(other?`Work backward through ${q} and ${nm(other)} ${landmark(other)} from the desired last contact. ${r.skill==='objectCarom'?'Watch the first object ball after the collision, not the white.':'Watch the receiving ball’s first inch of travel.'} If it starts off-line, fix contact before changing cue-ball travel.`:`Before shooting ${desc}, read its first contact and the receiving ball's line as separate events. If the intended receiver is not in this position, use the setup only to read the first line, not to score the whole combination.`,'motion');
  }
  case 'jump':{
   const blocker=routeBlock?.ball||r.others.sort((a,b)=>length(a,cue)-length(b,cue))[0];
   return result(blocker?`Clear ${nm(blocker)} and land before ${desc}; score them as two separate checks. If the white is still airborne at the target, reduce flight length without giving up clearance. The flat route on the cloth does not show either height.`:`Before attempting a jump toward ${desc}, call a spot on the cloth where the white must be back down. Check the side profile for landing before using the pot to grade your aim.`,'air');
  }
  case 'curve':{
   const blocker=routeBlock?.ball||r.others[0];
   return result(`Pick where the white should begin curving ${blocker?'past '+nm(blocker):'before it reaches '+q}. A cue-ball curve that starts too late is not the same miss as one that starts in time but never comes back on line. Compare the bend before changing both pace and elevation.`,'air');
  }
  case 'special':case 'challenge':
   return result(pair?`Track ${pair} immediately after the first collision ${landmark(closePair.a)}. Choose which one needs to move first before you get down. If one takes the intended lane and its partner doesn’t, keep the opening pace and fix only the contact that split them.`:`Start with the first readable result on ${desc}. Watch its departure before you judge the final outcome. If that first segment is wrong, fine-tuning the last pocket or rail point won’t fix it.`,'motion');
  default:
   return result(`${startSpace}, choose a finish that leaves cushion clearance. Judge whether the white drifts off-line before blaming speed. See if you can hold the same stroke direction and move just the finishing distance.`,'pace');
 }
}
function railsName(shot,r1,r2){return shot?.danger?.r?.name||r2?.name||r1?.name||'nearest long cushion';}
module.exports={guidance,studio,diag,qt,joins,c1};
