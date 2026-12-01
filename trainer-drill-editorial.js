(function(root){
'use strict';
const copy={
 "1": {
  "title": "Read a practice diagram",
  "what": "Separate the physical balls from the arrows, ghost balls, and landing windows before setting up a drill.",
  "how": "Call the cue-ball start, first object ball, and one outcome that counts. Identify any later positions that are shown only to explain the shot.",
  "why": "A practice diagram can show several moments at once. If you put every marker on the cloth at the start, you change the exercise.",
  "focus": "Check for a repeated cue ball or ball number. It often marks an alternate position, not another ball.",
  "hint": "Begin with a plain two-ball layout. Add a route marker only after you can point to where it belongs."
 },
 "316": {
  "title": "Use the natural exit on both sides",
  "what": "Cut the 1 into a far corner and let the rolling cue ball travel two cushions to an angle on the 8.",
  "how": "Choose a side. Start with a rolling half-ball hit. Call the short cushion, near long cushion and landing window for the 8. Take five attempts and judge each pot and the leave.",
  "why": "At this cut the cue ball can use the natural angle to go around the two striped balls. You do not need to force the position with sidespin.",
  "focus": "Watch the short-rail contact first. After the second cushion, see whether the cue ball approaches the 8 from inside the landing window.",
  "hint": "If the cue ball crosses near the stripes instead of reaching the short rail, confirm forward roll at impact before you change the spin or pace."
 },
 "317": {
  "title": "Use the natural exit on both sides",
  "what": "Cut the 1 into a far corner and let the rolling cue ball travel two cushions to an angle on the 8.",
  "how": "Choose a side. Start with a rolling half-ball hit. Call the short cushion, near long cushion and landing window for the 8. Take five attempts and judge each pot and the leave.",
  "why": "At this cut the cue ball can use the natural angle to go around the two striped balls. You do not need to force the position with sidespin.",
  "focus": "Watch the short-rail contact first. After the second cushion, see whether the cue ball approaches the 8 from inside the landing window.",
  "hint": "If the cue ball crosses near the stripes instead of reaching the short rail, confirm forward roll at impact before you change the spin or pace."
 },
 "318": {
  "title": "Use the wider exit for a three-rail leave",
  "what": "Cut the 1 to the far side and take the wider route around the right half of the table to the 8.",
  "how": "Call the far long, right short and near long cushions before shooting. Use the marked 36° cut and try to land for the 8 in five attempts.",
  "why": "A different cut sends the cue ball into a different three-rail corridor, even with a similar start.",
  "focus": "Notice how high the cue ball reaches the first long cushion before the route turns around the right end.",
  "hint": "If the opening pot is clean but the cue ball misses the first checkpoint, change the roll at impact before changing pace."
 },
 "319": {
  "title": "Use the tighter exit from the other side",
  "what": "Cut the 1 to the far side and route the cue ball around the left half of the table, finishing for the 8.",
  "how": "Use the marked 29° cut and call the three rail contacts. Compare the last cushion-to-zone approach with the neighboring 36° exercise.",
  "why": "This is not an exact mirror of the neighboring exercise. The tighter cut changes the angle that sends the cue ball toward its first rail.",
  "focus": "Watch the cue ball cross the next-ball zone from the left. Notice whether you have left a comfortable cut on the 8.",
  "hint": "Take pace out only if the three rail points are close and you are traveling through the zone. Otherwise correct the first rail."
 },
 "322": {
  "title": "Natural Rejection #7",
  "what": "Use the cue ball’s rolling exit instead of forcing position with spin. Play solids.",
  "how": "Read the cut while standing and predict the cue ball’s exit. Use a rolling cue ball and trace the route before you look at the leave. Play solids. Take 5 attempts from the same agreed start.",
  "why": "On an ordinary rolling shot, the natural angle can be the simplest path around traffic. A good leave begins with an honest prediction of the exit.",
  "focus": "Watch the route just after contact, then check which side of the next ball the cue ball reaches.",
  "hint": "If the first line looks like a tangent, the cue ball may still have been sliding. Shorten the start or adjust the delivery before adding sidespin."
 },
 "323": {
  "title": "Natural Rejection #8",
  "what": "Use the cue ball’s rolling exit instead of forcing position with spin. Play solids.",
  "how": "Read the cut while standing and predict the cue ball’s exit. Use a rolling cue ball and trace the route before you look at the leave. Play solids. Take 5 attempts from the same agreed start.",
  "why": "On an ordinary rolling shot, the natural angle can be the simplest path around traffic. A good leave begins with an honest prediction of the exit.",
  "focus": "Watch the route just after contact, then check which side of the next ball the cue ball reaches.",
  "hint": "If the first line looks like a tangent, the cue ball may still have been sliding. Shorten the start or adjust the delivery before adding sidespin."
 },
 "324": {
  "title": "Natural Rejection #9",
  "what": "Use the cue ball’s rolling exit instead of forcing position with spin. Play solids.",
  "how": "Read the cut while standing and predict the cue ball’s exit. Use a rolling cue ball and trace the route before you look at the leave. Play solids. Take 5 attempts from the same agreed start.",
  "why": "On an ordinary rolling shot, the natural angle can be the simplest path around traffic. A good leave begins with an honest prediction of the exit.",
  "focus": "Watch the route just after contact, then check which side of the next ball the cue ball reaches. In the loaded setup, the 8 starts close to a cushion.",
  "hint": "If the first line looks like a tangent, the cue ball may still have been sliding. Shorten the start or adjust the delivery before adding sidespin."
 },
 "325": {
  "title": "Natural Rejection #10",
  "what": "Use the cue ball’s rolling exit instead of forcing position with spin. Play solids.",
  "how": "Read the cut while standing and predict the cue ball’s exit. Use a rolling cue ball and trace the route before you look at the leave. Play solids. Take 5 attempts from the same agreed start.",
  "why": "On an ordinary rolling shot, the natural angle can be the simplest path around traffic. A good leave begins with an honest prediction of the exit.",
  "focus": "Watch the route just after contact, then check which side of the next ball the cue ball reaches. In the loaded setup, the 8 starts close to a cushion.",
  "hint": "If the first line looks like a tangent, the cue ball may still have been sliding. Shorten the start or adjust the delivery before adding sidespin."
 },
 "326": {
  "title": "Natural Rejection #11",
  "what": "Use the cue ball’s rolling exit instead of forcing position with spin. Play solids.",
  "how": "Read the cut while standing and predict the cue ball’s exit. Use a rolling cue ball and trace the route before you look at the leave. Play solids. Take 5 attempts from the same agreed start.",
  "why": "On an ordinary rolling shot, the natural angle can be the simplest path around traffic. A good leave begins with an honest prediction of the exit.",
  "focus": "Watch the route just after contact, then check which side of the next ball the cue ball reaches.",
  "hint": "If the first line looks like a tangent, the cue ball may still have been sliding. Shorten the start or adjust the delivery before adding sidespin."
 },
 "327": {
  "title": "Natural Rejection #12",
  "what": "Use the cue ball’s rolling exit instead of forcing position with spin. Play solids.",
  "how": "Read the cut while standing and predict the cue ball’s exit. Use a rolling cue ball and trace the route before you look at the leave. Play solids. Take 5 attempts from the same agreed start.",
  "why": "On an ordinary rolling shot, the natural angle can be the simplest path around traffic. A good leave begins with an honest prediction of the exit.",
  "focus": "Watch the route just after contact, then check which side of the next ball the cue ball reaches.",
  "hint": "If the first line looks like a tangent, the cue ball may still have been sliding. Shorten the start or adjust the delivery before adding sidespin."
 },
 "328": {
  "title": "Follow Shot #1",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 10 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "329": {
  "title": "Follow Shot #2",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 10 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "330": {
  "title": "Follow Shot #3",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "331": {
  "title": "Follow Shot #4",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "332": {
  "title": "Follow Shot #5",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "333": {
  "title": "Follow Shot #6",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "334": {
  "title": "Follow Shot #7",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "335": {
  "title": "Follow Shot #8",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "336": {
  "title": "Follow Shot #9",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "337": {
  "title": "Follow Shot #10",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "338": {
  "title": "Follow Shot #11",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "339": {
  "title": "Follow Shot #12",
  "what": "Send the cue ball forward after contact and control how far it goes. Pocket the 8.",
  "how": "On the same cut, put forward roll on the cue ball at impact. Aim the pot first, then meter the roll to the leave. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Follow is a position tool when the route forward is open. Judging the forward curve helps keep you on the right side of the next ball.",
  "focus": "Find where the cue ball bends forward. Note the difference between staying on the line and having enough distance on it.",
  "hint": "Confirm the first contact before adding more follow. If the line is right but travel is short, adjust pace separately from tip height."
 },
 "340": {
  "title": "Draw Shot #1",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. The exercise calls for 5 strokes.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "341": {
  "title": "Draw Shot #2",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. The exercise calls for 5 strokes.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "342": {
  "title": "Draw Shot #3",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "343": {
  "title": "Draw Shot #4",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "344": {
  "title": "Draw Shot #5",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "345": {
  "title": "Draw Shot #6",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "346": {
  "title": "Draw Shot #7",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "347": {
  "title": "Draw Shot #8",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "348": {
  "title": "Draw Shot #9",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "349": {
  "title": "Draw Shot #10",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "350": {
  "title": "Draw Shot #11",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "351": {
  "title": "Draw Shot #12",
  "what": "Bring the cue ball back to a useful spot after making the object ball. Pocket the 8.",
  "how": "Use a low hit, then track what happens after contact. Keep the same object-ball aim while you adjust the distance the cue ball comes back. Pocket the 8. Play solids. Take 5 attempts from the same agreed start.",
  "why": "Useful draw is measured by the leave, not by how far the ball can be brought back. It can open an angle that forward roll loses.",
  "focus": "Read which way the cue ball moves immediately after impact. Then check the distance of its return.",
  "hint": "If it never comes back, shorten the shot to confirm your contact and spin. If it returns but stops short, tune the pace from the same start."
 },
 "406": {
  "title": "Follow the object ball into the side",
  "what": "Pot the ball and deliberately follow it into the same side pocket.",
  "how": "Use the five straight approaches. Establish a full hit with forward roll. Count the follow only when the cue ball takes the same pocket line as the object ball.",
  "why": "An intentional scratch is a clear way to show whether your follow stays on line. It is a practice condition, not a match objective.",
  "focus": "Watch whether the cue ball tracks behind the object ball instead of hitting a side-pocket jaw.",
  "hint": "If the object ball goes in but the cue ball peels away, recheck the full hit before adding more forward spin."
 },
 "410": {
  "title": "Draw back to the near leave zone",
  "what": "Pot the object ball in the far side and bring the cue ball back toward your end of the table.",
  "how": "Play the same straight approach as the follow exercise but use backspin. Take five shots and judge the make and the cue ball’s finish in the near zone separately.",
  "why": "The opposite finish on the same line isolates backspin from aim. You learn how much of the return comes from the stroke, not a different cut.",
  "focus": "Watch for the first reversal off the object ball. A cue ball that stops in place never picked up the required return.",
  "hint": "If the ball rolls through, shorten the cue-ball start to check that you can get consistent draw. If it returns past the zone, make a smaller change in pace."
 },
 "556": {
  "title": "Score the center of the landing bands",
  "what": "Pocket the ball and aim the cue ball at the highest-scoring band by the opposite side pocket.",
  "how": "Use ten attempts. Call one band before each shot, pocket the object ball, and score the band the cue ball actually reaches.",
  "why": "Concentric bands teach margin. A shot that is slightly short may still score well, while a shot across the wrong line quickly loses points.",
  "focus": "See whether the miss finished on the correct track but in a shorter band, or approached the entire target from the wrong side.",
  "hint": "Call which band you expect at a gentler speed. That reveals whether you are controlling distance or relying on a late bounce."
 },
 "565": {
  "title": "Call follow, stop and draw from the same start",
  "what": "Pocket the ball and deliberately choose one of three distinct cue-ball finishes.",
  "how": "Take five shots of each kind. Follow to the far round target, stop near impact, or draw back into the marked fan. Call the mode before each shot.",
  "why": "The same object-ball line can leave three entirely different next shots. Holding aim while changing spin isolates what your stroke contributes.",
  "focus": "Check whether the cue ball finishes beyond impact, at impact or back toward the start. Judge the target zone only after the direction is right.",
  "hint": "If two stroke choices finish in the same area, shorten the shot and exaggerate the difference between their tip heights before returning to the full setup."
 },
 "849": {
  "title": "Stop on the straight side-pocket line",
  "what": "Pocket the 1 in the far side and leave the cue ball at the collision.",
  "how": "Keep the hit full. Deliver a sliding cue ball at impact. Take twenty attempts with a consistent bridge length.",
  "why": "Stopping at the object ball tells you the cue ball arrived without roll or backspin. That is the condition you can transfer to stun position.",
  "focus": "Watch the cue ball stay at impact on the table’s short cross line.",
  "hint": "Start with a short practice stroke. If it finishes to either side of the center line, straighten the delivery before adjusting speed."
 },
 "850": {
  "title": "Follow on the straight side-pocket line",
  "what": "Pocket the 1 in the far side and leave the cue ball by the far side.",
  "how": "Keep the hit full. Use forward roll so the cue ball carries past contact. Take twenty attempts with a consistent bridge length.",
  "why": "On a straight shot, forward roll should not steer the cue ball sideways. A true line helps you separate tip control from an off-center strike.",
  "focus": "Watch the cue ball track the 1’s path on the table’s short cross line.",
  "hint": "Start with a short practice stroke. If it finishes to either side of the center line, straighten the delivery before adjusting speed."
 },
 "851": {
  "title": "Draw on the straight side-pocket line",
  "what": "Pocket the 1 in the far side and leave the cue ball back near the starting rail.",
  "how": "Keep the hit full. Deliver backspin that survives to contact so the cue ball returns along the shot line. Take twenty attempts with a consistent bridge length.",
  "why": "A straight return gives you immediate feedback about whether you drew along the line or added unwanted side.",
  "focus": "Watch the cue ball reverse without drifting on the table’s short cross line.",
  "hint": "Start with a short practice stroke. If it finishes to either side of the center line, straighten the delivery before adjusting speed."
 },
 "852": {
  "title": "Stop on the long diagonal",
  "what": "Pocket the 1 in the upper-right corner and leave the cue ball at the collision.",
  "how": "Keep the hit full. Deliver a sliding cue ball at impact. Take twenty attempts with a consistent bridge length.",
  "why": "Stopping at the object ball tells you the cue ball arrived without roll or backspin. That is the condition you can transfer to stun position.",
  "focus": "Watch the cue ball stay at impact along the much longer diagonal.",
  "hint": "Practice the same spin from a shorter start along the diagonal. Move back once the tip and both ball paths stay on that line."
 },
 "853": {
  "title": "Follow on the long diagonal",
  "what": "Pocket the 1 in the upper-right corner and leave the cue ball near the upper-right corner.",
  "how": "Keep the hit full. Use forward roll so the cue ball carries past contact. Take twenty attempts with a consistent bridge length.",
  "why": "On a straight shot, forward roll should not steer the cue ball sideways. A true line helps you separate tip control from an off-center strike.",
  "focus": "Watch the cue ball track the 1’s path along the much longer diagonal.",
  "hint": "Practice the same spin from a shorter start along the diagonal. Move back once the tip and both ball paths stay on that line."
 },
 "854": {
  "title": "Draw on the long diagonal",
  "what": "Pocket the 1 in the upper-right corner and leave the cue ball back toward the lower-left corner.",
  "how": "Keep the hit full. Deliver backspin that survives to contact so the cue ball returns along the shot line. Take twenty attempts with a consistent bridge length.",
  "why": "A straight return gives you immediate feedback about whether you drew along the line or added unwanted side.",
  "focus": "Watch the cue ball reverse without drifting along the much longer diagonal.",
  "hint": "Practice the same spin from a shorter start along the diagonal. Move back once the tip and both ball paths stay on that line."
 },
 "855": {
  "title": "Stun from the half-ball cut to the 8",
  "what": "Make the 1 in the far side and send the cue ball sideways into a fan-shaped leave for the 8.",
  "how": "Set up the 30° cut, and let the cue ball slide into impact. Adjust the pace after the cue ball starts down the chosen sideways line.",
  "why": "This is a position drill disguised as a cut. It earns a short next shot by setting the cue ball’s departure rather than trying to roll into the leave.",
  "focus": "Watch whether the initial path holds sideways toward the color bands instead of bending forward.",
  "hint": "If the cue ball misses every band on the same side, correct the roll at impact first. If it crosses the right band, tune pace."
 },
 "856": {
  "title": "Play the safety and reach the 9",
  "what": "Move the 1 away and use the far cushion to leave the cue ball near the 9.",
  "how": "Set up the marked half-ball contact. Call the 1’s direction, then check the cue ball’s bounce from the far long rail.",
  "why": "A defensive stroke must control both resting places. A good cue-ball leave still gives up a shot if the 1 leaks into the open.",
  "focus": "Look first at the 1’s line down-table, then at where the cue ball finishes by the 9.",
  "hint": "If the cue-ball line is good but the 1 goes too far, repeat at a softer pace before changing how full you hit it."
 },
 "857": {
  "title": "Stun toward the narrow side of the fan",
  "what": "Cut the 1 toward the upper-left corner and take the cue ball toward the angled leave for the 8.",
  "how": "Use the marked half-ball hit. Call a narrow landing stripe in the fan and see if the cue ball can reach it after the opening pot.",
  "why": "A fan-shaped leave allows distance error along the right angle but very little sideways error close to the 8.",
  "focus": "Check whether the cue ball enters the useful stripe of the fan, not just whether it stops near the 8.",
  "hint": "If you cross the wrong band, fix the first exit line. Change speed only after you reach the intended stripe."
 },
 "858": {
  "title": "Use two rails to approach the narrow leave",
  "what": "Pot the 1 in the upper-right and bring the cue ball back into the fan near the 8.",
  "how": "Call the far long and near long rails in order. Set the half-ball opening cut and read the rebound before tuning the finish.",
  "why": "The route comes back into the next-ball window from a different direction than a direct stun. Judging two cushions is the extra skill here.",
  "focus": "Watch the second long-rail point. It determines whether the route enters the fan or crosses the 8’s line too early.",
  "hint": "If the cue ball arrives on the right track but too far, lower pace slightly without changing the cut."
 },
 "859": {
  "title": "Bring the cue ball around the long route",
  "what": "Pocket the 1 in the upper-left and work around the cushions to return to the 8 by the same end.",
  "how": "Use the marked cut and call the long route out and back before shooting. Work through each cushion before checking the final fan.",
  "why": "A long route can be the cleaner way to approach a ball near the rail. Every extra cushion gives an early aim error more room to grow.",
  "focus": "Notice which cushion first sends the cue ball off the drawn route. Do not let the final position hide the early miss.",
  "hint": "Check the first two cushions at a pace you can repeat. Try the complete route after you know the cue ball comes back on line."
 },
 "860": {
  "title": "Stop next to the short cushion",
  "what": "Pocket the 1 up the short rail and stop the cue ball without it wandering off the cushion-side line.",
  "how": "Use a short bridge and the full hit. Repeat twenty times with only enough pace to stop near the collision.",
  "why": "Being tight to the cushion restricts tip access. A short clean stroke gives you a more repeatable stop than a big backswing.",
  "focus": "Watch for the cue ball to brush the cushion or creep forward after impact.",
  "hint": "Shorten the bridge and come in square. If the cue ball still runs through, adjust the strike without steering away from the rail."
 },
 "861": {
  "title": "Stop along the long cushion",
  "what": "Send the 1 along the long rail to the corner, then stop the cue ball near the object ball’s starting position.",
  "how": "Start on the full-ball line beside the rail. Keep the shaft clear and use a controlled delivery for twenty attempts.",
  "why": "The long rail makes both sideways delivery error and unwanted forward roll easier to identify.",
  "focus": "Watch whether the 1 stays on the rail line before checking the cue ball’s stop.",
  "hint": "If both balls drift off the rail, reset the approach. If only the cue ball creeps, change tip height or pace."
 },
 "862": {
  "title": "Deliver the stop without warm-up strokes",
  "what": "Set the shot once and stop the cue ball from four different starting lines.",
  "how": "Call each line while standing. Get down and use one delivery with no warm-up strokes. Take five attempts at each station.",
  "why": "Removing the practice strokes exposes alignment errors you may normally compensate for after getting down.",
  "focus": "Compare the repeatability of the stop across the four stations. A miss that follows one station may be about alignment rather than tip choice.",
  "hint": "If you hesitate, stand back up and reset. Do not invent a last-second steering adjustment."
 },
 "863": {
  "title": "Deliver the follow without warm-up strokes",
  "what": "Use a single committed forward stroke to carry the cue ball to a called corner zone.",
  "how": "Set enough forward roll before you lower into each station. Deliver once without warm-up and take five attempts per station.",
  "why": "The one-stroke constraint isolates how well the pre-shot routine sets your line and tip height.",
  "focus": "Watch the cue ball track toward the intended corner rather than simply moving forward.",
  "hint": "If distance varies with a good line, check whether your bridge length changes between starts."
 },
 "864": {
  "title": "Deliver the draw without warm-up strokes",
  "what": "Bring the cue ball back into the right-hand target strip without rehearsing the stroke at the ball.",
  "how": "Pick a full hit and a low tip while standing. Deliver once from each station without warm-up and score the draw into the strip.",
  "why": "A player who relies on warm-up strokes to find a low hit may end up with less draw than planned. This makes that inconsistency visible.",
  "focus": "Watch whether the cue ball returns far enough to enter the strip or runs forward after appearing to stun.",
  "hint": "If the return is short, move a practice start closer and confirm your low hit before going back to the marked station."
 },
 "865": {
  "title": "Compare stops across four straight lines",
  "what": "Stop the cue ball from four approaches to the same corner.",
  "how": "Set the full hit on each line. Use five attempts at each station and compare the stops from the different distances.",
  "why": "As distance changes, the cue ball has more or less time to lose its backspin. Repeatable stops show that you adjusted the delivery rather than hoping for the same result.",
  "focus": "Watch for drift at the collision point on the longer starts.",
  "hint": "Use a normally chalked cue for ordinary practice. Keep the original specialty-tip comparison separate from your baseline."
 },
 "976": {
  "title": "See the 30° half-ball cut from either side",
  "what": "Find the same half-ball contact down a side-pocket line and on a longer corner-pocket approach.",
  "how": "Pick a side-pocket or corner-pocket start. Take two shots per distance. Call the pocket before getting down and count the make only if the cue ball stays on the cloth.",
  "why": "The distance and pocket change what the setup looks like, but the amount of overlap does not change. A portable contact picture makes the next unfamiliar cut easier.",
  "focus": "Compare where the 1 enters the pocket from the nearest and farthest starts. At the longer corner starts, check that you do not unconsciously let the hit thicken.",
  "hint": "Sight cue-ball center toward the outside edge of the 1 on the closest start. Then switch to the mirror without moving that sight picture closer to center."
 },
 "977": {
  "title": "14° cut · three-quarter overlap",
  "what": "Pocket the 2 on a 14° cut with three-quarter overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A small angle leaves room to focus on the overlap instead of trying to judge a tiny point on a sphere.",
  "focus": "Check that roughly a quarter of the object ball stays visible outside the cue ball at the hit.",
  "hint": "Put a ghost cue ball on the line of centers mentally. Make the overlap decision before you lower the cue."
 },
 "978": {
  "title": "48° cut · quarter-ball overlap",
  "what": "Pocket the 3 on a 48° cut with quarter-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A quarter-ball hit is thin enough that buildup of small alignment errors shows up at the far end of the ball’s path.",
  "focus": "Look for a visible slice of contact. A make from a different pocket entry can hide an aiming error.",
  "hint": "Start close and watch where the object ball passes the pocket jaws. Change the overlap before increasing speed."
 },
 "979": {
  "title": "7° cut · nearly full contact",
  "what": "Pocket the 4 on a 7° cut with nearly full contact and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A cut this full looks straight from behind the cue. The small amount of exposed edge is the useful visual reference.",
  "focus": "Watch the first few inches of the object-ball line. A full hit leaves the ball too close to the incoming line.",
  "hint": "Stand behind the object-ball-to-pocket line first. Then step onto the cue line without moving the contact point you picked."
 },
 "980": {
  "title": "22° cut · five-eighths overlap",
  "what": "Pocket the 5 on a 22° cut with five-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut sits between the two familiar reference hits. Being able to split that gap is useful when neither reference aims into the pocket.",
  "focus": "Decide whether the miss came from making the hit look like three-quarters or like one-half.",
  "hint": "Sight a half-ball hit first, then shift toward fuller contact by only the amount needed."
 },
 "981": {
  "title": "39° cut · three-eighths overlap",
  "what": "Pocket the 6 on a 39° cut with three-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut is thinner than the familiar half-ball picture without being a grazing hit. That makes it a useful transition to thinner cuts.",
  "focus": "Find the visible gap between the half-ball line and your actual line. Watch for drifting back to the easier half-ball hit.",
  "hint": "Use the half-ball line as a boundary and make the hit a small step thinner. Keep the target side of the pocket unchanged."
 },
 "982": {
  "title": "60° cut · eighth-ball overlap",
  "what": "Pocket the 7 on a 60° cut with eighth-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "When so little of the cue ball overlaps the object ball, most cue-ball motion survives contact. The pot and the cue-ball route each need a plan.",
  "focus": "Track the edge of the object ball and the cue ball’s continued path. Small changes in thickness easily move either line.",
  "hint": "If the cue ball slips past or the shot cuts too thin, move the aim inward a little. Don’t try to rescue a graze by hitting harder."
 },
 "983": {
  "title": "75° cut · barely a sliver of overlap",
  "what": "Pocket the 8 on a 75° cut with barely a sliver of overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "At a grazing hit, a tiny sideways error can change a hit into a complete miss. The cue ball also retains most of its speed.",
  "focus": "Separate a clean graze from a complete miss. Then note whether the cue ball stayed clear of a scratch.",
  "hint": "Bring the start closer and aim for a thin, repeatable clip. Add distance back only after the clip is consistent."
 },
 "984": {
  "title": "See the 30° half-ball cut from either side",
  "what": "Find the same half-ball contact down a side-pocket line and on a longer corner-pocket approach.",
  "how": "Pick a side-pocket or corner-pocket start. Take two shots per distance. Call the pocket before getting down and count the make only if the cue ball stays on the cloth.",
  "why": "The distance and pocket change what the setup looks like, but the amount of overlap does not change. A portable contact picture makes the next unfamiliar cut easier.",
  "focus": "Compare where the 1 enters the pocket from the nearest and farthest starts. At the longer corner starts, check that you do not unconsciously let the hit thicken.",
  "hint": "Sight cue-ball center toward the outside edge of the 1 on the closest start. Then switch to the mirror without moving that sight picture closer to center."
 },
 "985": {
  "title": "14° cut · three-quarter overlap",
  "what": "Pocket the 2 on a 14° cut with three-quarter overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A small angle leaves room to focus on the overlap instead of trying to judge a tiny point on a sphere.",
  "focus": "Check that roughly a quarter of the object ball stays visible outside the cue ball at the hit.",
  "hint": "Put a ghost cue ball on the line of centers mentally. Make the overlap decision before you lower the cue."
 },
 "986": {
  "title": "48° cut · quarter-ball overlap",
  "what": "Pocket the 3 on a 48° cut with quarter-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A quarter-ball hit is thin enough that buildup of small alignment errors shows up at the far end of the ball’s path.",
  "focus": "Look for a visible slice of contact. A make from a different pocket entry can hide an aiming error.",
  "hint": "Start close and watch where the object ball passes the pocket jaws. Change the overlap before increasing speed."
 },
 "987": {
  "title": "7° cut · nearly full contact",
  "what": "Pocket the 4 on a 7° cut with nearly full contact and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A cut this full looks straight from behind the cue. The small amount of exposed edge is the useful visual reference.",
  "focus": "Watch the first few inches of the object-ball line. A full hit leaves the ball too close to the incoming line.",
  "hint": "Stand behind the object-ball-to-pocket line first. Then step onto the cue line without moving the contact point you picked."
 },
 "988": {
  "title": "22° cut · five-eighths overlap",
  "what": "Pocket the 5 on a 22° cut with five-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut sits between the two familiar reference hits. Being able to split that gap is useful when neither reference aims into the pocket.",
  "focus": "Decide whether the miss came from making the hit look like three-quarters or like one-half.",
  "hint": "Sight a half-ball hit first, then shift toward fuller contact by only the amount needed."
 },
 "989": {
  "title": "39° cut · three-eighths overlap",
  "what": "Pocket the 6 on a 39° cut with three-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut is thinner than the familiar half-ball picture without being a grazing hit. That makes it a useful transition to thinner cuts.",
  "focus": "Find the visible gap between the half-ball line and your actual line. Watch for drifting back to the easier half-ball hit.",
  "hint": "Use the half-ball line as a boundary and make the hit a small step thinner. Keep the target side of the pocket unchanged."
 },
 "990": {
  "title": "60° cut · eighth-ball overlap",
  "what": "Pocket the 7 on a 60° cut with eighth-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "When so little of the cue ball overlaps the object ball, most cue-ball motion survives contact. The pot and the cue-ball route each need a plan.",
  "focus": "Track the edge of the object ball and the cue ball’s continued path. Small changes in thickness easily move either line.",
  "hint": "If the cue ball slips past or the shot cuts too thin, move the aim inward a little. Don’t try to rescue a graze by hitting harder."
 },
 "991": {
  "title": "75° cut · barely a sliver of overlap",
  "what": "Pocket the 8 on a 75° cut with barely a sliver of overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the side pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "At a grazing hit, a tiny sideways error can change a hit into a complete miss. The cue ball also retains most of its speed.",
  "focus": "Separate a clean graze from a complete miss. Then note whether the cue ball stayed clear of a scratch.",
  "hint": "Bring the start closer and aim for a thin, repeatable clip. Add distance back only after the clip is consistent."
 },
 "992": {
  "title": "See the 30° half-ball cut from either side",
  "what": "Find the same half-ball contact down a side-pocket line and on a longer corner-pocket approach.",
  "how": "Pick a side-pocket or corner-pocket start. Take two shots per distance. Call the pocket before getting down and count the make only if the cue ball stays on the cloth.",
  "why": "The distance and pocket change what the setup looks like, but the amount of overlap does not change. A portable contact picture makes the next unfamiliar cut easier.",
  "focus": "Compare where the 1 enters the pocket from the nearest and farthest starts. At the longer corner starts, check that you do not unconsciously let the hit thicken.",
  "hint": "Sight cue-ball center toward the outside edge of the 1 on the closest start. Then switch to the mirror without moving that sight picture closer to center."
 },
 "993": {
  "title": "14° cut · three-quarter overlap",
  "what": "Pocket the 2 on a 14° cut with three-quarter overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A small angle leaves room to focus on the overlap instead of trying to judge a tiny point on a sphere.",
  "focus": "Check that roughly a quarter of the object ball stays visible outside the cue ball at the hit.",
  "hint": "Put a ghost cue ball on the line of centers mentally. Make the overlap decision before you lower the cue."
 },
 "994": {
  "title": "48° cut · quarter-ball overlap",
  "what": "Pocket the 3 on a 48° cut with quarter-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A quarter-ball hit is thin enough that buildup of small alignment errors shows up at the far end of the ball’s path.",
  "focus": "Look for a visible slice of contact. A make from a different pocket entry can hide an aiming error.",
  "hint": "Start close and watch where the object ball passes the pocket jaws. Change the overlap before increasing speed."
 },
 "995": {
  "title": "7° cut · nearly full contact",
  "what": "Pocket the 4 on a 7° cut with nearly full contact and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A cut this full looks straight from behind the cue. The small amount of exposed edge is the useful visual reference.",
  "focus": "Watch the first few inches of the object-ball line. A full hit leaves the ball too close to the incoming line.",
  "hint": "Stand behind the object-ball-to-pocket line first. Then step onto the cue line without moving the contact point you picked."
 },
 "996": {
  "title": "22° cut · five-eighths overlap",
  "what": "Pocket the 5 on a 22° cut with five-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut sits between the two familiar reference hits. Being able to split that gap is useful when neither reference aims into the pocket.",
  "focus": "Decide whether the miss came from making the hit look like three-quarters or like one-half.",
  "hint": "Sight a half-ball hit first, then shift toward fuller contact by only the amount needed."
 },
 "997": {
  "title": "39° cut · three-eighths overlap",
  "what": "Pocket the 6 on a 39° cut with three-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut is thinner than the familiar half-ball picture without being a grazing hit. That makes it a useful transition to thinner cuts.",
  "focus": "Find the visible gap between the half-ball line and your actual line. Watch for drifting back to the easier half-ball hit.",
  "hint": "Use the half-ball line as a boundary and make the hit a small step thinner. Keep the target side of the pocket unchanged."
 },
 "998": {
  "title": "60° cut · eighth-ball overlap",
  "what": "Pocket the 7 on a 60° cut with eighth-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "When so little of the cue ball overlaps the object ball, most cue-ball motion survives contact. The pot and the cue-ball route each need a plan.",
  "focus": "Track the edge of the object ball and the cue ball’s continued path. Small changes in thickness easily move either line.",
  "hint": "If the cue ball slips past or the shot cuts too thin, move the aim inward a little. Don’t try to rescue a graze by hitting harder."
 },
 "999": {
  "title": "75° cut · barely a sliver of overlap",
  "what": "Pocket the 8 on a 75° cut with barely a sliver of overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "At a grazing hit, a tiny sideways error can change a hit into a complete miss. The cue ball also retains most of its speed.",
  "focus": "Separate a clean graze from a complete miss. Then note whether the cue ball stayed clear of a scratch.",
  "hint": "Bring the start closer and aim for a thin, repeatable clip. Add distance back only after the clip is consistent."
 },
 "1000": {
  "title": "See the 30° half-ball cut from either side",
  "what": "Find the same half-ball contact down a side-pocket line and on a longer corner-pocket approach.",
  "how": "Pick a side-pocket or corner-pocket start. Take two shots per distance. Call the pocket before getting down and count the make only if the cue ball stays on the cloth.",
  "why": "The distance and pocket change what the setup looks like, but the amount of overlap does not change. A portable contact picture makes the next unfamiliar cut easier.",
  "focus": "Compare where the 1 enters the pocket from the nearest and farthest starts. At the longer corner starts, check that you do not unconsciously let the hit thicken.",
  "hint": "Sight cue-ball center toward the outside edge of the 1 on the closest start. Then switch to the mirror without moving that sight picture closer to center."
 },
 "1001": {
  "title": "14° cut · three-quarter overlap",
  "what": "Pocket the 2 on a 14° cut with three-quarter overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A small angle leaves room to focus on the overlap instead of trying to judge a tiny point on a sphere.",
  "focus": "Check that roughly a quarter of the object ball stays visible outside the cue ball at the hit.",
  "hint": "Put a ghost cue ball on the line of centers mentally. Make the overlap decision before you lower the cue."
 },
 "1002": {
  "title": "48° cut · quarter-ball overlap",
  "what": "Pocket the 3 on a 48° cut with quarter-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A quarter-ball hit is thin enough that buildup of small alignment errors shows up at the far end of the ball’s path.",
  "focus": "Look for a visible slice of contact. A make from a different pocket entry can hide an aiming error.",
  "hint": "Start close and watch where the object ball passes the pocket jaws. Change the overlap before increasing speed."
 },
 "1003": {
  "title": "7° cut · nearly full contact",
  "what": "Pocket the 4 on a 7° cut with nearly full contact and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "A cut this full looks straight from behind the cue. The small amount of exposed edge is the useful visual reference.",
  "focus": "Watch the first few inches of the object-ball line. A full hit leaves the ball too close to the incoming line.",
  "hint": "Stand behind the object-ball-to-pocket line first. Then step onto the cue line without moving the contact point you picked."
 },
 "1004": {
  "title": "22° cut · five-eighths overlap",
  "what": "Pocket the 5 on a 22° cut with five-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut sits between the two familiar reference hits. Being able to split that gap is useful when neither reference aims into the pocket.",
  "focus": "Decide whether the miss came from making the hit look like three-quarters or like one-half.",
  "hint": "Sight a half-ball hit first, then shift toward fuller contact by only the amount needed."
 },
 "1005": {
  "title": "39° cut · three-eighths overlap",
  "what": "Pocket the 6 on a 39° cut with three-eighths overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "This cut is thinner than the familiar half-ball picture without being a grazing hit. That makes it a useful transition to thinner cuts.",
  "focus": "Find the visible gap between the half-ball line and your actual line. Watch for drifting back to the easier half-ball hit.",
  "hint": "Use the half-ball line as a boundary and make the hit a small step thinner. Keep the target side of the pocket unchanged."
 },
 "1006": {
  "title": "60° cut · eighth-ball overlap",
  "what": "Pocket the 7 on a 60° cut with eighth-ball overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "When so little of the cue ball overlaps the object ball, most cue-ball motion survives contact. The pot and the cue-ball route each need a plan.",
  "focus": "Track the edge of the object ball and the cue ball’s continued path. Small changes in thickness easily move either line.",
  "hint": "If the cue ball slips past or the shot cuts too thin, move the aim inward a little. Don’t try to rescue a graze by hitting harder."
 },
 "1007": {
  "title": "75° cut · barely a sliver of overlap",
  "what": "Pocket the 8 on a 75° cut with barely a sliver of overlap and no scratch.",
  "how": "Take two shots at each cue-ball start. Call the corner pocket before setting the contact. Reset the same overlap as the cue ball moves back.",
  "why": "At a grazing hit, a tiny sideways error can change a hit into a complete miss. The cue ball also retains most of its speed.",
  "focus": "Separate a clean graze from a complete miss. Then note whether the cue ball stayed clear of a scratch.",
  "hint": "Bring the start closer and aim for a thin, repeatable clip. Add distance back only after the clip is consistent."
 },
 "1008": {
  "title": "Allow for throw · 30°",
  "what": "Pocket the 1 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Slow half-ball stun is a useful reference because cut-induced throw can be noticeable there. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 1 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1009": {
  "title": "Allow for throw · 14°",
  "what": "Pocket the 2 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 2 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1010": {
  "title": "Allow for throw · 48°",
  "what": "Pocket the 3 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 3 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1011": {
  "title": "Allow for throw · 7°",
  "what": "Pocket the 4 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 4 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1012": {
  "title": "Allow for throw · 22°",
  "what": "Pocket the 5 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 5 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1013": {
  "title": "Allow for throw · 39°",
  "what": "Pocket the 6 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 6 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1014": {
  "title": "Allow for throw · 60°",
  "what": "Pocket the 7 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "A very thin cut is already sensitive to small contact errors. Separating aim error from throw matters more than applying a fixed correction. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 7 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1015": {
  "title": "Allow for throw · 75°",
  "what": "Pocket the 8 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "A very thin cut is already sensitive to small contact errors. Separating aim error from throw matters more than applying a fixed correction. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 8 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1016": {
  "title": "Allow for throw · 30°",
  "what": "Pocket the 1 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Slow half-ball stun is a useful reference because cut-induced throw can be noticeable there. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 1 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1017": {
  "title": "Allow for throw · 14°",
  "what": "Pocket the 2 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 2 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1018": {
  "title": "Allow for throw · 48°",
  "what": "Pocket the 3 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 3 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1019": {
  "title": "Allow for throw · 7°",
  "what": "Pocket the 4 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 4 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1020": {
  "title": "Allow for throw · 22°",
  "what": "Pocket the 5 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 5 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1021": {
  "title": "Allow for throw · 39°",
  "what": "Pocket the 6 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 6 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1022": {
  "title": "Allow for throw · 60°",
  "what": "Pocket the 7 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "A very thin cut is already sensitive to small contact errors. Separating aim error from throw matters more than applying a fixed correction. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 7 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1023": {
  "title": "Allow for throw · 75°",
  "what": "Pocket the 8 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "A very thin cut is already sensitive to small contact errors. Separating aim error from throw matters more than applying a fixed correction. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 8 first departs relative to the side pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1024": {
  "title": "Allow for throw · 30°",
  "what": "Pocket the 1 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Slow half-ball stun is a useful reference because cut-induced throw can be noticeable there. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 1 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1025": {
  "title": "Allow for throw · 14°",
  "what": "Pocket the 2 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 2 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1026": {
  "title": "Allow for throw · 48°",
  "what": "Pocket the 3 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 3 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1027": {
  "title": "Allow for throw · 7°",
  "what": "Pocket the 4 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 4 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1028": {
  "title": "Allow for throw · 22°",
  "what": "Pocket the 5 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 5 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1029": {
  "title": "Allow for throw · 39°",
  "what": "Pocket the 6 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 6 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1030": {
  "title": "Allow for throw · 60°",
  "what": "Pocket the 7 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "A very thin cut is already sensitive to small contact errors. Separating aim error from throw matters more than applying a fixed correction. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 7 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1031": {
  "title": "Allow for throw · center table",
  "what": "Pocket the 8 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 8 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1032": {
  "title": "Allow for throw · 30°",
  "what": "Pocket the 1 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Slow half-ball stun is a useful reference because cut-induced throw can be noticeable there. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 1 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1033": {
  "title": "Allow for throw · 14°",
  "what": "Pocket the 2 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 2 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1034": {
  "title": "Allow for throw · 48°",
  "what": "Pocket the 3 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 3 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1035": {
  "title": "Allow for throw · 7°",
  "what": "Pocket the 4 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 4 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1036": {
  "title": "Allow for throw · 22°",
  "what": "Pocket the 5 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 5 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1037": {
  "title": "Allow for throw · 39°",
  "what": "Pocket the 6 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 6 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1038": {
  "title": "Allow for throw · 60°",
  "what": "Pocket the 7 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "A very thin cut is already sensitive to small contact errors. Separating aim error from throw matters more than applying a fixed correction. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 7 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1039": {
  "title": "Allow for throw · center table",
  "what": "Pocket the 8 and see how friction at contact moves it off the geometric line.",
  "how": "Pick a fixed start and compare a slow sliding hit with a firmer hit. Use the same target and nominal overlap. Try each start twice and keep the cue ball out of a pocket.",
  "why": "Having a geometric line and an observed departure lets you tell cut-induced throw apart from a poor sight picture. Cloth, ball condition and delivery can change what you see.",
  "focus": "Watch where the 8 first departs relative to the corner pocket line. Compare the direction, not just a make or miss.",
  "hint": "Try the two speeds from the nearest start. If the object-ball direction differs with the same overlap, adjust the aim in the opposite direction from the observed throw. Treat 3° as a diagram reference, not a universal correction."
 },
 "1040": {
  "title": "Read the follow route · 30°",
  "what": "Pocket the 1 on the 30° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 1 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1041": {
  "title": "Read the follow route · 14°",
  "what": "Pocket the 2 on the 14° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 2 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1042": {
  "title": "Read the follow route · 48°",
  "what": "Pocket the 3 on the 48° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 3 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1043": {
  "title": "Read the follow route · 7°",
  "what": "Pocket the 4 on the 7° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 4 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1044": {
  "title": "Read the follow route · 22°",
  "what": "Pocket the 5 on the 22° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 5 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1045": {
  "title": "Read the follow route · 39°",
  "what": "Pocket the 6 on the 39° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 6 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1046": {
  "title": "Read the follow route · 60°",
  "what": "Pocket the 7 on the 60° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 7 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1047": {
  "title": "Read the follow route · 75°",
  "what": "Pocket the 8 on the 75° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 8 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1048": {
  "title": "Read the follow route · 30°",
  "what": "Pocket the 1 on the 30° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 1 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1049": {
  "title": "Read the follow route · 14°",
  "what": "Pocket the 2 on the 14° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 2 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1050": {
  "title": "Read the follow route · 48°",
  "what": "Pocket the 3 on the 48° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 3 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1051": {
  "title": "Read the follow route · 7°",
  "what": "Pocket the 4 on the 7° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 4 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1052": {
  "title": "Read the follow route · 22°",
  "what": "Pocket the 5 on the 22° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 5 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1053": {
  "title": "Read the follow route · 39°",
  "what": "Pocket the 6 on the 39° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 6 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1054": {
  "title": "Read the follow route · 60°",
  "what": "Pocket the 7 on the 60° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 7 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1055": {
  "title": "Read the follow route · 75°",
  "what": "Pocket the 8 on the 75° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up rolling forward at contact at a manageable speed. Make the 8 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s forward bend after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace."
 },
 "1056": {
  "title": "Read the stun route · 30°",
  "what": "Pocket the 1 on the 30° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 1 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1057": {
  "title": "Read the stun route · 14°",
  "what": "Pocket the 2 on the 14° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 2 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1058": {
  "title": "Read the stun route · 48°",
  "what": "Pocket the 3 on the 48° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 3 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1059": {
  "title": "Read the stun route · 7°",
  "what": "Pocket the 4 on the 7° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 4 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1060": {
  "title": "Read the stun route · 22°",
  "what": "Pocket the 5 on the 22° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 5 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1061": {
  "title": "Read the stun route · 39°",
  "what": "Pocket the 6 on the 39° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 6 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1062": {
  "title": "Read the stun route · 60°",
  "what": "Pocket the 7 on the 60° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 7 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1063": {
  "title": "Read the stun route · 75°",
  "what": "Pocket the 8 on the 75° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 8 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1064": {
  "title": "Read the stun route · 30°",
  "what": "Pocket the 1 on the 30° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 1 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1065": {
  "title": "Read the stun route · 14°",
  "what": "Pocket the 2 on the 14° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 2 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1066": {
  "title": "Read the stun route · 48°",
  "what": "Pocket the 3 on the 48° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 3 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1067": {
  "title": "Read the stun route · 7°",
  "what": "Pocket the 4 on the 7° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 4 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1068": {
  "title": "Read the stun route · 22°",
  "what": "Pocket the 5 on the 22° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 5 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1069": {
  "title": "Read the stun route · 39°",
  "what": "Pocket the 6 on the 39° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 6 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1070": {
  "title": "Read the stun route · 60°",
  "what": "Pocket the 7 on the 60° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 7 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1071": {
  "title": "Read the stun route · 75°",
  "what": "Pocket the 8 on the 75° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up sliding without top or bottom spin at contact at a manageable speed. Make the 8 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s initial tangent line. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin."
 },
 "1072": {
  "title": "Read the draw route · 30°",
  "what": "Pocket the 1 on the 30° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 1 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1073": {
  "title": "Read the draw route · 14°",
  "what": "Pocket the 2 on the 14° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 2 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1074": {
  "title": "Read the draw route · 48°",
  "what": "Pocket the 3 on the 48° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 3 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1075": {
  "title": "Read the draw route · 7°",
  "what": "Pocket the 4 on the 7° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 4 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1076": {
  "title": "Read the draw route · 22°",
  "what": "Pocket the 5 on the 22° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 5 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1077": {
  "title": "Read the draw route · 39°",
  "what": "Pocket the 6 on the 39° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 6 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1078": {
  "title": "Read the draw route · 60°",
  "what": "Pocket the 7 on the 60° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 7 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1079": {
  "title": "Read the draw route · 75°",
  "what": "Pocket the 8 on the 75° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 8 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1080": {
  "title": "Read the draw route · 30°",
  "what": "Pocket the 1 on the 30° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 1 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1081": {
  "title": "Read the draw route · 14°",
  "what": "Pocket the 2 on the 14° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 2 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1082": {
  "title": "Read the draw route · 48°",
  "what": "Pocket the 3 on the 48° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 3 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1083": {
  "title": "Read the draw route · 7°",
  "what": "Pocket the 4 on the 7° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 4 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1084": {
  "title": "Read the draw route · 22°",
  "what": "Pocket the 5 on the 22° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 5 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1085": {
  "title": "Read the draw route · 39°",
  "what": "Pocket the 6 on the 39° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 6 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1086": {
  "title": "Read the draw route · 60°",
  "what": "Pocket the 7 on the 60° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 7 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1087": {
  "title": "Read the draw route · 75°",
  "what": "Pocket the 8 on the 75° cut and send the cue ball into the marked cluster without scratching.",
  "how": "Take five attempts. Set up backspin still on the ball at contact at a manageable speed. Make the 8 first, then judge whether the cue ball reaches the cluster cleanly.",
  "why": "Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s backward curve after the hit. A pot that misses the cluster does not complete the drill.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw."
 },
 "1088": {
  "title": "Land for the next ball with follow · 30°",
  "what": "Use follow on the 30° cut to pocket the 1 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1089": {
  "title": "Land for the next ball with follow · 14°",
  "what": "Use follow on the 14° cut to pocket the 2 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1090": {
  "title": "Land for the next ball with follow · 48°",
  "what": "Use follow on the 48° cut to pocket the 3 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1091": {
  "title": "Land for the next ball with follow · 7°",
  "what": "Use follow on the 7° cut to pocket the 4 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1092": {
  "title": "Land for the next ball with follow · 22°",
  "what": "Use follow on the 22° cut to pocket the 5 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1093": {
  "title": "Land for the next ball with follow · 39°",
  "what": "Use follow on the 39° cut to pocket the 6 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1094": {
  "title": "Land for the next ball with follow · 60°",
  "what": "Use follow on the 60° cut to pocket the 7 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1095": {
  "title": "Land for the next ball with follow · 75°",
  "what": "Use follow on the 75° cut to pocket the 8 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1096": {
  "title": "Land for the next ball with follow · 30°",
  "what": "Use follow on the 30° cut to pocket the 1 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1097": {
  "title": "Land for the next ball with follow · 14°",
  "what": "Use follow on the 14° cut to pocket the 2 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1098": {
  "title": "Land for the next ball with follow · 48°",
  "what": "Use follow on the 48° cut to pocket the 3 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1099": {
  "title": "Land for the next ball with follow · 7°",
  "what": "Use follow on the 7° cut to pocket the 4 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1100": {
  "title": "Land for the next ball with follow · 22°",
  "what": "Use follow on the 22° cut to pocket the 5 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1101": {
  "title": "Land for the next ball with follow · 39°",
  "what": "Use follow on the 39° cut to pocket the 6 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1102": {
  "title": "Land for the next ball with follow · 60°",
  "what": "Use follow on the 60° cut to pocket the 7 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1103": {
  "title": "Land for the next ball with follow · 75°",
  "what": "Use follow on the 75° cut to pocket the 8 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with rolling forward at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Forward roll bends the cue ball away from its first sideways path. Here the bend is useful only if it carries the ball to the intended target.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s forward bend after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the first direction looks right but the cue ball never turns forward enough, try a slightly higher tip before you increase pace. If the route is right but the leave is short, tune pace in small steps."
 },
 "1104": {
  "title": "Land for the next ball with stun · 30°",
  "what": "Use stun on the 30° cut to pocket the 1 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1105": {
  "title": "Land for the next ball with stun · 14°",
  "what": "Use stun on the 14° cut to pocket the 2 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1106": {
  "title": "Land for the next ball with stun · 48°",
  "what": "Use stun on the 48° cut to pocket the 3 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1107": {
  "title": "Land for the next ball with stun · 7°",
  "what": "Use stun on the 7° cut to pocket the 4 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1108": {
  "title": "Land for the next ball with stun · 22°",
  "what": "Use stun on the 22° cut to pocket the 5 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1109": {
  "title": "Land for the next ball with stun · 39°",
  "what": "Use stun on the 39° cut to pocket the 6 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1110": {
  "title": "Land for the next ball with stun · 60°",
  "what": "Use stun on the 60° cut to pocket the 7 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1111": {
  "title": "Land for the next ball with stun · 75°",
  "what": "Use stun on the 75° cut to pocket the 8 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1112": {
  "title": "Land for the next ball with stun · 30°",
  "what": "Use stun on the 30° cut to pocket the 1 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1113": {
  "title": "Land for the next ball with stun · 14°",
  "what": "Use stun on the 14° cut to pocket the 2 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1114": {
  "title": "Land for the next ball with stun · 48°",
  "what": "Use stun on the 48° cut to pocket the 3 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1115": {
  "title": "Land for the next ball with stun · 7°",
  "what": "Use stun on the 7° cut to pocket the 4 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1116": {
  "title": "Land for the next ball with stun · 22°",
  "what": "Use stun on the 22° cut to pocket the 5 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1117": {
  "title": "Land for the next ball with stun · 39°",
  "what": "Use stun on the 39° cut to pocket the 6 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1118": {
  "title": "Land for the next ball with stun · 60°",
  "what": "Use stun on the 60° cut to pocket the 7 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1119": {
  "title": "Land for the next ball with stun · 75°",
  "what": "Use stun on the 75° cut to pocket the 8 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with sliding without top or bottom spin at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. A sliding cue ball gives you the tangent line. That predictable first direction is valuable when a natural roll would take the ball elsewhere.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s initial tangent line. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball bends forward or back after impact, change the tip height or pace until the ball reaches contact with less spin. If the route is right but the leave is short, tune pace in small steps."
 },
 "1120": {
  "title": "Land for the next ball with draw · 30°",
  "what": "Use draw on the 30° cut to pocket the 1 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1121": {
  "title": "Land for the next ball with draw · 14°",
  "what": "Use draw on the 14° cut to pocket the 2 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1122": {
  "title": "Land for the next ball with draw · 48°",
  "what": "Use draw on the 48° cut to pocket the 3 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1123": {
  "title": "Land for the next ball with draw · 7°",
  "what": "Use draw on the 7° cut to pocket the 4 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1124": {
  "title": "Land for the next ball with draw · 22°",
  "what": "Use draw on the 22° cut to pocket the 5 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1125": {
  "title": "Land for the next ball with draw · 39°",
  "what": "Use draw on the 39° cut to pocket the 6 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1126": {
  "title": "Land for the next ball with draw · 60°",
  "what": "Use draw on the 60° cut to pocket the 7 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1127": {
  "title": "Land for the next ball with draw · 75°",
  "what": "Use draw on the 75° cut to pocket the 8 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1128": {
  "title": "Land for the next ball with draw · 30°",
  "what": "Use draw on the 30° cut to pocket the 1 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 1 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1129": {
  "title": "Land for the next ball with draw · 14°",
  "what": "Use draw on the 14° cut to pocket the 2 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 2 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1130": {
  "title": "Land for the next ball with draw · 48°",
  "what": "Use draw on the 48° cut to pocket the 3 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 3 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1131": {
  "title": "Land for the next ball with draw · 7°",
  "what": "Use draw on the 7° cut to pocket the 4 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 4 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1132": {
  "title": "Land for the next ball with draw · 22°",
  "what": "Use draw on the 22° cut to pocket the 5 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 5 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1133": {
  "title": "Land for the next ball with draw · 39°",
  "what": "Use draw on the 39° cut to pocket the 6 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 6 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1134": {
  "title": "Land for the next ball with draw · 60°",
  "what": "Use draw on the 60° cut to pocket the 7 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 7 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1135": {
  "title": "Land for the next ball with draw · 75°",
  "what": "Use draw on the 75° cut to pocket the 8 and earn a full-to-half-ball shot on the next ball.",
  "how": "Take five attempts with backspin still on the ball at contact. Call a leave that gives you a cut of 0° to 30° on the next ball. Score the pot and the leave separately.",
  "why": "The useful leave is a range of workable angles, not a single dot. Draw changes position only if backspin survives travel to the object ball. A low tip alone does not tell you what spin reaches impact.",
  "focus": "After the 8 starts on its pocket line, watch the cue ball’s backward curve after the hit. Then judge the next cut from where it stopped.",
  "hint": "If the cue ball slides sideways and then rolls forward, shorten the start to confirm the low hit. Add distance back only after it keeps the draw. If the route is right but the leave is short, tune pace in small steps."
 },
 "1136": {
  "title": "Three-ball runout · 7° opening cut",
  "what": "Clear the 1 and 3 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a 7° cut and a half-ball hit, then pocket the 1. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 3 you land on after pocketing the 1. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1137": {
  "title": "Three-ball runout · 14° opening cut",
  "what": "Clear the 2 and 4 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a slight cut and a half-ball hit, then pocket the 2. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 4 you land on after pocketing the 2. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1138": {
  "title": "Three-ball runout · 22° opening cut",
  "what": "Clear the 3 and 5 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a slight cut and a half-ball hit, then pocket the 3. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 5 you land on after pocketing the 3. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1139": {
  "title": "Three-ball runout · 30° opening cut",
  "what": "Clear the 4 and 6 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a slight cut and a half-ball hit, then pocket the 4. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 6 you land on after pocketing the 4. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1140": {
  "title": "Three-ball runout · 7° opening cut",
  "what": "Clear the 1 and 3 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a slight cut and a half-ball hit, then pocket the 1. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 3 you land on after pocketing the 1. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1141": {
  "title": "Three-ball runout · 14° opening cut",
  "what": "Clear the 2 and 4 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a slight cut and a half-ball hit, then pocket the 2. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 4 you land on after pocketing the 2. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1142": {
  "title": "Three-ball runout · 22° opening cut",
  "what": "Clear the 3 and 5 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a slight cut and a half-ball hit, then pocket the 3. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 5 you land on after pocketing the 3. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1143": {
  "title": "Three-ball runout · 30° opening cut",
  "what": "Clear the 4 and 6 before the 9. Build a playable cut on the middle ball rather than settling for any open shot.",
  "how": "Work backward from the 9. Call a next-ball leave between a slight cut and a half-ball hit, then pocket the 4. Take five tries from the same layout, scoring only the correctly played order.",
  "why": "A little angle on the middle ball creates options for reaching the 9. A leave on the wrong side of its line forces a compensating cue-ball route.",
  "focus": "Check which side of the 6 you land on after pocketing the 4. A difficult opening pot can still produce an excellent leave.",
  "hint": "Start by setting the cue ball where you want it after the first shot and play the final two. That tests your leave before you try to reach it from the opening cut."
 },
 "1144": {
  "title": "Combination plus cue-ball carom · 30°",
  "what": "Send the 1 into the 3 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 30° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 3 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1145": {
  "title": "Combination plus cue-ball carom · 14°",
  "what": "Send the 2 into the 4 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 14° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 4 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1146": {
  "title": "Combination plus cue-ball carom · 48°",
  "what": "Send the 3 into the 5 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 48° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 5 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1147": {
  "title": "Combination plus cue-ball carom · 7°",
  "what": "Send the 4 into the 5 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 7° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 5 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1148": {
  "title": "Combination plus cue-ball carom · 22°",
  "what": "Send the 5 into the 7 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 22° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 7 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1149": {
  "title": "Combination plus cue-ball carom · 39°",
  "what": "Send the 6 into the 8 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 39° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 8 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1150": {
  "title": "Combination plus cue-ball carom · 60°",
  "what": "Send the 7 into the 8 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 60° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 8 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1151": {
  "title": "Combination plus cue-ball carom · 75°",
  "what": "Send the 7 into the 8 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 75° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 8 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1152": {
  "title": "Combination plus cue-ball carom · 30°",
  "what": "Send the 1 into the 3 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 30° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 3 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1153": {
  "title": "Combination plus cue-ball carom · 14°",
  "what": "Send the 2 into the 4 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 14° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 4 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1154": {
  "title": "Combination plus cue-ball carom · 48°",
  "what": "Send the 3 into the 5 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 48° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 5 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1155": {
  "title": "Combination plus cue-ball carom · 7°",
  "what": "Send the 4 into the 5 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 7° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 5 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1156": {
  "title": "Combination plus cue-ball carom · 22°",
  "what": "Send the 5 into the 7 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 22° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 7 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1157": {
  "title": "Combination plus cue-ball carom · 39°",
  "what": "Send the 6 into the 8 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 39° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 8 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1158": {
  "title": "Combination plus cue-ball carom · 60°",
  "what": "Send the 7 into the 8 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 60° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 8 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1159": {
  "title": "Combination plus cue-ball carom · 75°",
  "what": "Send the 7 into the 8 to make the combination, then let the cue ball go on to pocket the 9.",
  "how": "Align the object balls for the combination first. Call the 75° opening contact and the separate cue-ball route to the 9. In five tries, judge both makes and keep the cue ball on the table.",
  "why": "A combination sends energy along one line while the cue ball leaves on another. Tuning those two outcomes separately is more useful than adding power to the whole shot.",
  "focus": "Watch the 8 leave before checking the 9. That shows whether a miss began in the combination or in the cue-ball exit.",
  "hint": "Align the last pair and practice just the combination. Restore the 9 only after the first outcome is repeatable."
 },
 "1160": {
  "title": "Carom the 1 off the 9 · 30°",
  "what": "Send the 1 into the 9 and pocket the 1 after it changes direction.",
  "how": "Before getting down, trace the 1 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 1 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 1 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 30° cue-ball cut and feed that contact."
 },
 "1161": {
  "title": "Carom the 2 off the 9 · 14°",
  "what": "Send the 2 into the 9 and pocket the 2 after it changes direction.",
  "how": "Before getting down, trace the 2 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 2 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 2 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 14° cue-ball cut and feed that contact."
 },
 "1162": {
  "title": "Carom the 3 off the 9 · 48°",
  "what": "Send the 3 into the 9 and pocket the 3 after it changes direction.",
  "how": "Before getting down, trace the 3 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 3 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 3 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 48° cue-ball cut and feed that contact."
 },
 "1163": {
  "title": "Carom the 4 off the 9 · 7°",
  "what": "Send the 4 into the 9 and pocket the 4 after it changes direction.",
  "how": "Before getting down, trace the 4 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 4 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 4 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 7° cue-ball cut and feed that contact."
 },
 "1164": {
  "title": "Carom the 5 off the 9 · 22°",
  "what": "Send the 5 into the 9 and pocket the 5 after it changes direction.",
  "how": "Before getting down, trace the 5 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 5 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 5 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 22° cue-ball cut and feed that contact."
 },
 "1165": {
  "title": "Carom the 6 off the 9 · 39°",
  "what": "Send the 6 into the 9 and pocket the 6 after it changes direction.",
  "how": "Before getting down, trace the 6 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 6 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 6 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 39° cue-ball cut and feed that contact."
 },
 "1166": {
  "title": "Carom the 7 off the 9 · 60°",
  "what": "Send the 7 into the 9 and pocket the 7 after it changes direction.",
  "how": "Before getting down, trace the 7 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 7 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 7 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 60° cue-ball cut and feed that contact."
 },
 "1167": {
  "title": "Carom the 8 off the 9 · 75°",
  "what": "Send the 8 into the 9 and pocket the 8 after it changes direction.",
  "how": "Before getting down, trace the 8 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 8 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 8 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 75° cue-ball cut and feed that contact."
 },
 "1168": {
  "title": "Carom the 1 off the 9 · 30°",
  "what": "Send the 1 into the 9 and pocket the 1 after it changes direction.",
  "how": "Before getting down, trace the 1 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 1 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 1 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 30° cue-ball cut and feed that contact."
 },
 "1169": {
  "title": "Carom the 2 off the 9 · 14°",
  "what": "Send the 2 into the 9 and pocket the 2 after it changes direction.",
  "how": "Before getting down, trace the 2 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 2 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 2 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 14° cue-ball cut and feed that contact."
 },
 "1170": {
  "title": "Carom the 3 off the 9 · 48°",
  "what": "Send the 3 into the 9 and pocket the 3 after it changes direction.",
  "how": "Before getting down, trace the 3 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 3 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 3 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 48° cue-ball cut and feed that contact."
 },
 "1171": {
  "title": "Carom the 4 off the 9 · 7°",
  "what": "Send the 4 into the 9 and pocket the 4 after it changes direction.",
  "how": "Before getting down, trace the 4 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 4 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 4 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 7° cue-ball cut and feed that contact."
 },
 "1172": {
  "title": "Carom the 5 off the 9 · 22°",
  "what": "Send the 5 into the 9 and pocket the 5 after it changes direction.",
  "how": "Before getting down, trace the 5 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 5 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 5 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 22° cue-ball cut and feed that contact."
 },
 "1173": {
  "title": "Carom the 6 off the 9 · 39°",
  "what": "Send the 6 into the 9 and pocket the 6 after it changes direction.",
  "how": "Before getting down, trace the 6 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 6 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 6 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 39° cue-ball cut and feed that contact."
 },
 "1174": {
  "title": "Carom the 7 off the 9 · 60°",
  "what": "Send the 7 into the 9 and pocket the 7 after it changes direction.",
  "how": "Before getting down, trace the 7 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 7 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 7 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 60° cue-ball cut and feed that contact."
 },
 "1175": {
  "title": "Carom the 8 off the 9 · 75°",
  "what": "Send the 8 into the 9 and pocket the 8 after it changes direction.",
  "how": "Before getting down, trace the 8 to the 9 and from there to the pocket. Take ten attempts from the same setup. Count the 8 only if it uses the carom and the cue ball stays up.",
  "why": "The ball you pocket is the first object ball, not the ball it hits. Reading the second contact opens a pot that cannot be aimed directly.",
  "focus": "Watch the 8 leave the 9. If it misses, check whether it arrived too full or too thin on that second contact.",
  "hint": "Set the two object balls by working backward from the pocket. Once the carom line makes sense, return to the 75° cue-ball cut and feed that contact."
 },
 "1297": {
  "title": "Two pockets from one full hit",
  "what": "Send the 3 and 9 to the two far corners with one stroke.",
  "how": "Set the two balls on separate pocket lines. Strike the 3 full rather than aiming the cue ball between them.",
  "why": "A full hit can transfer the cue ball's energy to two object balls if the pair is aligned before you shoot.",
  "focus": "Watch which ball starts off line. A clean hit does not fix a pair that points away from a pocket.",
  "hint": "The current preset omits the 9. Use the complete two-ball setup before judging a miss."
 },
 "1298": {
  "title": "Jump into a two-ball split",
  "what": "Clear the blocker line and pocket the 1 and 9 in the far corners.",
  "how": "On the complete setup, send the cue ball over the line so it lands on a direct approach to the 1. Count a try only when both balls drop.",
  "why": "A jump can clear every obstacle and still fail if the cue ball arrives off center or still bouncing.",
  "focus": "Watch the landing relative to the 1. A clean clearance is only the first half of this shot.",
  "hint": "No preset is available. On a physical practice setup, establish the straight landing line before adding the second pocket target."
 },
 "1299": {
  "title": "Time a two-player split",
  "what": "Two players pocket four balls on the same count, two from each end.",
  "how": "Agree on a count. From the left, send the 1 and 2 to the right corners. From the right, send the 3 and 9 to the left corners.",
  "why": "Each player controls one input, but the two moving paths share the same table. A difference in pace or timing can spoil both shots.",
  "focus": "Look for a shot that works alone but fails together. That points to timing or crossing traffic rather than the pair's alignment.",
  "hint": "Rehearse each half alone first. The one-cue-ball Trainer views cannot reproduce the synchronized version.",
  "readOnly": true
 },
 "1300": {
  "title": "Pocket the stacked 9",
  "what": "Send the 9 toward the side pocket without treating the upper ball as if it were on the cloth.",
  "how": "Study the original stacked setup from the side. Line up the lower ball, the 9 and the target pocket before judging the stroke.",
  "why": "The upper ball is steered by the contact beneath it. The normal flat-table aim picture leaves out that extra transfer.",
  "focus": "Watch the 9's first movement rather than the lower ball's final stop.",
  "hint": "Use this as a setup-reading exercise in the Trainer. The preset does not include a stacked pair.",
  "readOnly": true
 },
 "1301": {
  "title": "Four pockets, one stroke",
  "what": "Split the first pair into the side pockets, then send the second pair into the far corners.",
  "how": "Reset the four object balls. Play the first contact so the cue ball continues across toward the far pair after the side balls separate.",
  "why": "The second pair gets only the speed and angle left after the first collision. That is what makes this more than two combinations.",
  "focus": "If both side balls go but the corners fail, look at the cue ball's approach to the far pair.",
  "hint": "If a ball in the first pair leaks off its pocket line, reset that pair before adding more pace."
 },
 "1302": {
  "title": "Follow out of the corner traffic",
  "what": "Use a little follow to carry the cue ball out of the first contact and into the next route.",
  "how": "On the full layout, aim the close combination first. Then set enough forward roll for the cue ball to get out of the corner and back toward the last ball.",
  "why": "Adding pace alone can make the first collision harder without giving the cue ball the forward roll needed for the return trip.",
  "focus": "Watch how soon the cue ball gets clear of the near cushion after the kiss.",
  "hint": "The preset shows only part of the combination. Trace the outbound and return legs before trying to reproduce the finish."
 },
 "1303": {
  "title": "Send the 8 up the short rail",
  "what": "Use the nearly full contact in the corner to send the 8 along the short cushion.",
  "how": "Line up the cue and 8 near the jaw. Check the 8's route to the other corner before looking at where the cue ball leaves.",
  "why": "Working near a jaw makes small differences in the hit visible. The 8 can clip the cushion instead of tracking beside it.",
  "focus": "Look for the first daylight between the 8 and the rail after contact.",
  "hint": "If the 8 drifts into the table immediately, recheck the contact before changing pace."
 },
 "1304": {
  "title": "Kick the 8, then use the return",
  "what": "Play the low kick along the long rail and read the return that sets up the second shot.",
  "how": "Treat the kick and the finish as two shots. Trace the 8 toward the far corner and check the cue ball's exit up the short side before addressing the second ball.",
  "why": "A useful kick is often judged by its leave. The second shot is earned by where the cue ball gets out of traffic.",
  "focus": "Watch for an 8 that is on line but a cue ball that fails to get back up the side.",
  "hint": "Practice the first kick alone in the Trainer. The second-stage ball is not part of the starting preset."
 },
 "1305": {
  "title": "Call which ball drops first",
  "what": "Predict which corner receives its ball first when the starting pair is struck from side-pocket position.",
  "how": "Call the order before shooting. Reset the 1 and 3 each time and keep the same hit until you can explain the finish.",
  "why": "Contact order and pocket order are different. Travel distance and the speed each ball receives both affect the result.",
  "focus": "Compare which ball begins quickest with which ball actually crosses a pocket jaw first.",
  "hint": "Replay the same stroke at slower motion before changing anything. Time the two paths separately."
 },
 "1306": {
  "title": "Start the chain along the cushion",
  "what": "Use the initiating contact near the right corner to pass motion along the row on the long rail.",
  "how": "Line up the cushion-side row first, then aim the cue ball at the trigger ball on the corner side. Reset the row after each try.",
  "why": "In a chain reaction, a gap or a crooked pair can steal motion before the last ball ever gets a chance.",
  "focus": "Find the first ball in the line that moves sideways or too late.",
  "hint": "Try the last two balls in the row alone. If that link works, restore the row from that end toward the trigger."
 },
 "1307": {
  "title": "Draw back down the center line",
  "what": "Hit the 1 and bring the cue ball back to send the 9 into the near side.",
  "how": "Start straight through the 1. On the full layout, use a low tip and enough speed for the cue ball to reverse to the 9.",
  "why": "A little side error grows on the way back. You need draw that returns on line, not simply more distance.",
  "focus": "Watch whether the cue ball reverses on the same line it arrived on.",
  "hint": "The 9 isn't loaded by this preset. Establish a straight return to a floor-of-the-table target before adding the 9."
 },
 "1308": {
  "title": "Compare two three-rail tracks",
  "what": "Read how two neighboring starting positions take different paths to the same corner.",
  "how": "On the original layout, trace and call the three cushion contacts on one track. Then compare the other track before shooting it.",
  "why": "Routes can reach the same pocket while crossing the table in different corridors. Pick the route that clears traffic.",
  "focus": "Compare the second cushion points. That is where the two drawn tracks spread apart most clearly.",
  "hint": "No preset is available. Recreate only one track at a time so position markers do not become blockers."
 },
 "1309": {
  "title": "Read the kick and the kiss separately",
  "what": "Use the corner-side contact to redirect a ball along the long cushion toward the far corner.",
  "how": "Trace the approach to the near corner, then trace the outgoing object-ball line. Set the full corner pair before trying to link the two.",
  "why": "The first kick only delivers you to the collision. The contact on the pair determines whether the outgoing ball tracks the rail.",
  "focus": "Look for a clean approach that still leaves the final ball angled into the cushion.",
  "hint": "Work backward from the far corner and get the object-ball line right before trying the full kick."
 },
 "1310": {
  "title": "Follow through a gapped pair",
  "what": "Pocket the balls by the side and carry the cue ball across to the far-left corner ball.",
  "how": "Recreate the small gap between the side-pocket balls. Call the side-pocket contacts and use forward roll for the diagonal continuation.",
  "why": "The gap gives moving balls time to separate before the later contact. Closing it changes the exercise.",
  "focus": "Watch whether the two near balls separate cleanly before the cue ball heads diagonally away.",
  "hint": "Get the near contacts working at modest pace first. Add follow only if the cue ball is on the correct exit line but short."
 },
 "1311": {
  "title": "Coordinate two follow routes",
  "what": "Read two players' forward-roll paths and see whether each half can finish without interference.",
  "how": "Call the two routes before shooting. Practice each end alone, then synchronize the strokes on a complete two-player setup.",
  "why": "Matching timing does not mean matching speed. A longer diagonal needs a different pace from a short pocket feed.",
  "focus": "Watch the crossing area rather than the first pocketed ball.",
  "hint": "Use the two Trainer starts to compare the routes separately. They do not load both cue balls at once.",
  "readOnly": true
 },
 "1312": {
  "title": "Jump off the first ball",
  "what": "Use the first ball near the vertical row to start a jump that carries the cue ball toward the far corner.",
  "how": "Trace the approach to the first ball and where the cue ball must clear the rest of the row. Judge clearance and the corner finish separately.",
  "why": "This is not the same as jumping the row directly. The initial collision must redirect the cue ball before the aerial part can work.",
  "focus": "Watch whether the cue ball changes direction at the starter or clips a ball farther up the line.",
  "hint": "If it never clears the first few balls, work on the first contact before adjusting the far-corner target."
 },
 "1313": {
  "title": "Land the rail jump on line",
  "what": "Use the short rebound near the left corner to clear traffic and reach the ball down the same side.",
  "how": "Find the marked rail contact and the landing side of the blocker line. Keep the shot aimed at the landing corridor rather than straight at the pocket.",
  "why": "Clearance without direction is not useful. The rebound has to send the cue ball down a very narrow corridor.",
  "focus": "Watch for a cue ball that gets airborne but lands on the wrong side of the blockers.",
  "hint": "Reduce the exercise to rail, blocker line and landing zone before putting the finishing ball back."
 },
 "1314": {
  "title": "Carry follow right into two more balls",
  "what": "Pocket the near-side pair and use the cue ball's forward-right path to finish the corner balls.",
  "how": "Set the group near the far side pocket. Choose the hit that separates the first pair, then give the cue ball enough follow to stay on the next line.",
  "why": "The same tip placement can change the first contact through deflection and the later rebound through spin. Tune those in separate steps.",
  "focus": "Notice whether the first pair succeeds before the cue ball drifts right too early or too late.",
  "hint": "If the approach is wrong before impact, fix aim. Change the right spin only after the pair splits correctly."
 },
 "1315": {
  "title": "Read the Lazy Rack rebound",
  "what": "Trace the cue ball's four-rail route to a rack balanced over a ball.",
  "how": "Use the diagram as a route study. Call the cushion contacts in order and see where the final leg reaches the prop.",
  "why": "With four rails, small aim errors stack up. Missing the rack does not tell you which rail caused the error.",
  "focus": "Track the corner of the diamond-shaped route that drifts first.",
  "hint": "There is no playable prop setup. Use an empty-table cushion route if you want to isolate the transferable skill.",
  "readOnly": true
 },
 "1316": {
  "title": "Make the money ball from ball in hand",
  "what": "Choose a cue-ball start that lets the 1 send the 9 into the side pocket.",
  "how": "Inspect the three-ball cluster before placing the cue ball. Try the marked cut and keep its first contact the same when you compare pace.",
  "why": "Ball in hand is useful only if you use it to create the correct approach angle. Getting closer alone can leave a worse hit.",
  "focus": "Watch which way the 9 leaves the cluster. Do not judge the try by how many other balls move.",
  "hint": "If the 9 starts away from the pocket, move the starting cue ball sideways a little and keep your delivery unchanged."
 },
 "1317": {
  "title": "Split a frozen cue-ball pair",
  "what": "Send two nearly symmetric lines toward the left corners from the same starting collision.",
  "how": "Lay out the two white-ball positions shown in the original. Set the pair before choosing the striking line between the two target paths.",
  "why": "Symmetry depends on setup as well as aim. A shifted or gapped pair makes one path win even with a straight stroke.",
  "focus": "Compare the moment the two paths separate. An early lean to one side points back to the setup or the hit.",
  "hint": "The Trainer presents the cue-ball positions separately. Use the original arrangement for the complete frozen-pair demonstration.",
  "readOnly": true
 },
 "1318": {
  "title": "Make three from the middle cluster",
  "what": "Use a half-ball approach to send three object balls out of a compact group on one stroke.",
  "how": "Line up the two left-side pocket paths before aiming at the trigger ball. Count all three balls for the complete result.",
  "why": "The first angle feeds the cluster, but small gaps in the cluster decide how the other balls take that energy.",
  "focus": "Watch which ball in the group does not leave cleanly. It can identify a spacing problem even when the cue ball arrived on line.",
  "hint": "Set the cluster again from its outer pocket lines inward. Avoid chasing three different misses by moving only the cue ball."
 },
 "1319": {
  "title": "Free the 9 from a four-ball cluster",
  "what": "Find a starting angle that sends only the required money ball into the side pocket.",
  "how": "Use ball in hand on the original setup. Approach the near face of the cluster and watch for the 9 to take the direct side-pocket line.",
  "why": "In a tight group, the best opening angle can be the one that moves the fewest useful balls. A harder hit can spoil the path by crowding the pocket.",
  "focus": "Check whether the 9 starts straight and is blocked later, or starts off line at once.",
  "hint": "If the 9 meets traffic after leaving, inspect cluster spacing before abandoning the approach."
 },
 "1320": {
  "title": "Repeat the long jump from changing lines",
  "what": "Clear the obstacle on a long cue-ball flight and reach the next object ball in the row.",
  "how": "Use the original long-jump station one ball at a time. Establish a landing corridor for each target rather than aiming at the same point for all seven.",
  "why": "A fixed launch that works for one angle may land too early or too late after you move across the row.",
  "focus": "Mark where the cue ball first touches down. Long clearance with a bad landing is still a miss.",
  "hint": "No preset is available. Start with a single blocker and a single target before attempting the whole row."
 },
 "1321": {
  "title": "Land the short jump before contact",
  "what": "Work through the original short-jump row in rotation.",
  "how": "Set one target and its nearby blocker first. Clear the obstacle with enough room for the cue ball to land on the pocketing line.",
  "why": "At short range the hard part is getting down fast enough, not making the cue ball go higher.",
  "focus": "Watch whether the cue ball is still bouncing when it hits the object ball.",
  "hint": "No preset is available. If you need a starting comparison, widen the landing gap and shrink it as your contact stabilizes."
 },
 "1322": {
  "title": "Open the line without closing the gap",
  "what": "Clear the cluster around the side pocket and use the cue ball's exit for the corner ball.",
  "how": "Recreate the marked gaps around the lined-up balls before shooting the angled entry. Track both the local pocket feeds and the departing cue ball.",
  "why": "The gap sets which collisions happen together and which happen later. A frozen row behaves differently.",
  "focus": "Look for a ball in the row that moves at the same moment as its neighbor when it should have waited.",
  "hint": "Use the marked starts as alternate views, not as two unrelated patterns. Recheck the small gap before adjusting pace."
 },
 "1323": {
  "title": "Read the coin-and-mug line",
  "what": "Study how the cue ball transfers motion to a coin aimed at a mug.",
  "how": "Trace the straight line from the cue ball through the coin to the mug before considering how the coin gets airborne.",
  "why": "The result depends on a prop's launch, not a billiard ball route. A good cue-ball line is necessary but does not guarantee the coin drops.",
  "focus": "Separate direction errors from height errors by watching the coin near the mug.",
  "hint": "The Trainer does not load the coin or the mug. Treat this as a demonstration to analyze, not a playable preset.",
  "readOnly": true
 },
 "1324": {
  "title": "Compare a push with a normal stroke",
  "what": "Read the short sideways move that takes the 9 into the corner in this exhibition challenge.",
  "how": "Study how the depicted push moves the 9 sideways over a short distance. Compare that path with what a clean, brief cue strike would do.",
  "why": "Sustained contact changes the shot. It is useful to recognize that distinction so you do not carry an exhibition exception into match play.",
  "focus": "Look for contact that stays on the ball instead of a clean rebound.",
  "hint": "This is a prop-free diagram study, not a match-legal technique lesson. The Trainer preset does not model sustained cue contact.",
  "readOnly": true
 },
 "1325": {
  "title": "Curve out of short-rail traffic",
  "what": "Bend the cue ball away from the blockers on the short rail, then bring it down toward the corner ball.",
  "how": "Use the diagram's initial line as a reference. Judge how far the ball travels before it bends and whether the curve clears the cushion-side traffic.",
  "why": "Massé makes launch direction and final approach two separate choices.",
  "focus": "Watch where the ball starts to turn. An early bend can hit a blocker even when the last leg points at the pocket.",
  "hint": "On a clear virtual table, learn to put the bend at a chosen point before restoring the close traffic."
 },
 "1326": {
  "title": "Pass under a supported ball",
  "what": "Trace how the cue ball can touch the banknote without contacting the supported 9, then reach the 1.",
  "how": "Read the line through the banknote toward the side pocket. Keep the supported 9 distinct from a ball sitting on the cloth.",
  "why": "Clearance is vertical here, not just side to side. A top view alone makes a usable path look blocked.",
  "focus": "Check whether the line passes directly beneath the 9 without contacting it.",
  "hint": "The banknote and support are not simulated. Treat this as a setup demonstration.",
  "readOnly": true
 },
 "1327": {
  "title": "Read two different overhead clearances",
  "what": "Send the cue ball beneath two supported balls to the side-pocket target.",
  "how": "Compare the support heights and the center line to the pocket. Identify the narrower opening before tracing the route.",
  "why": "A path that clears the taller support can still fail at the shorter one. The tightest opening controls the shot.",
  "focus": "Look for the first obstruction the cue ball would touch if a support were too low.",
  "hint": "The two raised balls are props, not ordinary blockers. The flat preset cannot reproduce the vertical gap.",
  "readOnly": true
 },
 "1328": {
  "title": "Separate the rail launch from the finish",
  "what": "Use the upper cushion to launch the cue ball and carry the route past the small cluster toward the right corner.",
  "how": "Identify the launch point by the blocker group. Trace the air route and the long finish as separate pieces.",
  "why": "A clean rail launch can still create the wrong entry into the final part of the shot.",
  "focus": "Watch where the cue ball passes the row relative to the rail, before it travels down-table.",
  "hint": "With a clear practice route, find the rail contact first. Restore the cluster only after that contact is repeatable."
 },
 "1329": {
  "title": "Read the two railroad guides",
  "what": "Follow the cue ball and object-ball routes that depend on the pair of cue sticks near the corner.",
  "how": "Identify which lines come from cushions and which depend on the sticks. Call where the moving balls leave the guides.",
  "why": "A prop can create a channel the real cushions cannot. Recognizing the extra geometry prevents a misleading bank explanation.",
  "focus": "Watch where the two guided paths stop sharing the same corridor.",
  "hint": "The sticks are not present in the Trainer. Use the original drawing for the full route and the virtual table for its ordinary rail legs.",
  "readOnly": true
 },
 "1330": {
  "title": "Throw the 9 into the side",
  "what": "Use an angled first hit to push the 9 off the pair's center line and into the side pocket.",
  "how": "Keep the pair fixed. Try the indicated half-ball approach, then compare a change in pace without moving the cue ball.",
  "why": "Friction between the balls can change the departure line. Aiming the pair straight down the pocket line ignores what the collision adds.",
  "focus": "Watch the 9 relative to an imaginary straight line through the ball centers.",
  "hint": "If the 9 misses the same jaw, check whether the pair is still set correctly before making another pace change."
 },
 "1331": {
  "title": "Force follow after splitting the pair",
  "what": "Make the 3 in the side, send the 1 around to the lower-right corner, and drive forward to the 9 in the upper-left.",
  "how": "Use the full opening contact shown. Track the 3 and 1 first, then see whether forward roll carries the cue ball all the way to the 9.",
  "why": "A force-follow shot keeps doing work after impact. The first collision spends energy that the cue ball still needs for the last ball.",
  "focus": "If both opening balls are on line, see whether the cue ball continues promptly or stalls in the cluster.",
  "hint": "Add forward roll only after the 3 is reliably reaching the side. A lost first pocket won't come back with a harder finish."
 },
 "1332": {
  "title": "Draw back for the fourth pocket",
  "what": "Send the opening trio toward three different pockets, then draw back toward the 9 beside the near side.",
  "how": "Set the pocket lines for the 1, 2 and 3 first. Use a low hit to pull the cue ball back through the near-side route after the split.",
  "why": "Draw is useful here only if it returns toward the correct ball. Too much draw on the wrong line can take the 9 out of play.",
  "focus": "Check the return angle before measuring the distance the cue ball drew.",
  "hint": "The preset does not match all four target IDs. Use a verified four-ball placement before scoring the full trick."
 },
 "1333": {
  "title": "Split two balls with a stop",
  "what": "Send the 1 toward the near-left corner and the 3 toward the far-right corner from one center cluster.",
  "how": "Use the full-hit setup behind the pair and call both pocket lines before shooting. Judge whether the cue ball stays near the collision.",
  "why": "Using a stop here keeps the cue ball from intruding into either object-ball route.",
  "focus": "Notice any forward creep immediately after contact, even if both balls drop.",
  "hint": "If the cue ball creeps while the pair is correct, adjust tip height slightly. If a pocket misses, inspect pair alignment first."
 },
 "1334": {
  "title": "Stop the split, then draw to the 9",
  "what": "Use the opening pair to feed the near-left corner and the upper side pocket, then draw to the 9 at the near-right corner.",
  "how": "Start with the two-ball split. Once it works, keep the same hit and add the draw needed to reach the 9.",
  "why": "This adds a position route to a known combination. A change intended for the leave should not ruin the original pocket lines.",
  "focus": "Compare the cue ball's return to the line you used to approach the pair.",
  "hint": "The 9 is absent from the preset. Use the near-right corner as a draw-line checkpoint until the complete layout is available."
 },
 "1335": {
  "title": "Follow through the fork",
  "what": "Pocket the 1 and 3 on their separate lines and keep rolling toward the 9 in the upper-left corner.",
  "how": "Set the split pair, then make the full opening hit with forward roll. Keep the upper-left route in view during the collision.",
  "why": "A good split can leave the cue ball with too little forward roll. The third ball tests how you manage what is left after impact.",
  "focus": "Notice whether the cue ball pushes straight through the gap or peels away from the 9.",
  "hint": "If the first two pocket correctly but the cue ball peels away, tune the entry contact before adding speed."
 },
 "1336": {
  "title": "Send the third ball on the stun exit",
  "what": "Make the 1 and 3, then use the cue ball's sideways exit to reach the 9 in the upper-right corner.",
  "how": "Use the angled opening hit shown in the setup. Start with a stun delivery and judge the direction immediately after contact.",
  "why": "A stun exit is especially useful when forward roll would take the cue ball across the wrong half of the table.",
  "focus": "Compare the cue ball's first few inches after contact with the marked diagonal to the 9.",
  "hint": "If the exit curves forward before it reaches the 9, reduce the forward roll at impact before moving the target line."
 },
 "1337": {
  "title": "Carom off the near rail to the 9",
  "what": "Pocket the 1 and 3, then send the cue ball around the near cushion to the 9 at upper left.",
  "how": "Play the opening cut and call the near-rail point. Watch the rebound before judging the far finish.",
  "why": "A cushion can bring the cue ball onto an approach that is blocked from the opening contact.",
  "focus": "Check whether the cue ball finds the near rail before crossing back toward the 9.",
  "hint": "If the first rail point is correct but the second leg misses, adjust pace or spin one at a time."
 },
 "1338": {
  "title": "Jump off the rail for the far-corner 9",
  "what": "Use the cushion near the upper-left corner to clear the blocker group and reach the 9 in the opposite corner.",
  "how": "Use the diagram without the triangle prop for the cleanest comparison. Read the cushion launch, blocker clearance and landing line in that order.",
  "why": "A rail-induced jump demands both a controlled takeoff and enough remaining speed for a long diagonal finish.",
  "focus": "Look for an early landing that touches traffic versus a clean landing that misses the 9.",
  "hint": "Start by judging the space over the blocker row. Do not aim farther toward the 9 to fix an early clip."
 },
 "1339": {
  "title": "Stop in place while three balls split",
  "what": "Pocket the three-ball group toward the top row of pockets without letting the cue ball follow it.",
  "how": "Aim through the middle of the split and control tip height for a stop. Check where both outer balls start as the middle ball heads toward the side.",
  "why": "A stationary cue ball makes the transfer easy to read. Forward creep can interfere with the center pocket line.",
  "focus": "Watch the middle line first, then compare the two corner balls as a pair.",
  "hint": "If only one outside ball misses, check that side of the setup before changing the center aim."
 },
 "1340": {
  "title": "Split three, then draw to the fourth",
  "what": "Send three balls toward the far pockets and return the cue ball to the ball by the near side.",
  "how": "Square up to the middle ball. Keep the path straight and use low tip to draw back down the same center line after the split.",
  "why": "This is a straight draw under load. The group takes more energy than a single object ball and exposes any side error.",
  "focus": "Watch the first moment the cue ball comes back. It should not drift sideways before moving toward the near side.",
  "hint": "The finishing ball isn't complete in the preset. Practice holding the return line before adding the fourth ball."
 },
 "1341": {
  "title": "Land the jump into a three-ball split",
  "what": "Clear the blocker row, then send the far group toward its three pockets.",
  "how": "Line up the landing with the center of the far group. Treat landing and splitting as two separate results.",
  "why": "A cue ball that strikes the group while still bouncing can make one side split differently from the other.",
  "focus": "Check whether the cue ball touches down before reaching the group.",
  "hint": "If the jump is clean but the group opens unevenly, bring the landing point closer to center instead of increasing elevation."
 },
 "1342": {
  "title": "Trace the over-and-under route",
  "what": "Read the jump that passes over a cue stick on the way out and beneath it on the return.",
  "how": "Mark the two crossings on the original route. Identify where the cue ball must be airborne and where it must be back on the cloth.",
  "why": "The same obstacle demands opposite clearances on different legs. Higher is not always better.",
  "focus": "Watch how much track the cue ball has to land before coming back to the cue stick.",
  "hint": "No preset is available. The raised stick and the route beneath it are not represented by a flat virtual layout.",
  "readOnly": true
 },
 "1343": {
  "title": "Plan four strokes for ten balls",
  "what": "Clear four paired or grouped shots from ball in hand instead of treating the layout as ten separate pots.",
  "how": "Choose a first group and work backward from the last one. After each multi-ball shot, judge whether the leave still reaches the next group.",
  "why": "The pattern tests whether you can find a shot that clears several balls and still opens the next angle.",
  "focus": "Notice which group is easy to pocket but leaves the hardest approach to what remains.",
  "hint": "No playable preset is available. Sketch the order of groups before recreating the full layout."
 },
 "1344": {
  "title": "Link two splits in one stroke",
  "what": "Send the first pair to its pockets and use the cue ball's exit to feed the second pair.",
  "how": "Line up both pairs before shooting. Watch the first split near the side, then track the cue ball diagonally to the second group.",
  "why": "The second pair is effectively your next shot, but you have no new stroke to correct the position you leave.",
  "focus": "See whether the cue ball meets the second pair on its intended side.",
  "hint": "If the second pair opens unevenly, isolate whether the cue ball arrived on the wrong side or the pair was set crooked."
 },
 "1345": {
  "title": "Clear the row and square up to three balls",
  "what": "Use a short jump to reach the middle of the far group and make all three.",
  "how": "Judge the short landing strip between the blocker row and the target group. Keep the cue ball centered through that strip.",
  "why": "Two good corner paths depend on the middle ball being hit square after the jump.",
  "focus": "If one outside ball fires early while the other stays, check for an off-center landing before touching the group.",
  "hint": "Practice without the outside balls until the cue ball lands and reaches the middle target straight."
 },
 "1346": {
  "title": "Use throw to free the 9",
  "what": "Pocket the 9 from a close pair where the straight center line alone is not the solution.",
  "how": "Start with the diagram's cut on the 8. Keep the pair fixed and compare what a small speed change does to the 9's first direction.",
  "why": "A sideways transfer at impact can change the line of the second ball without needing a different pocketing angle on the cue ball.",
  "focus": "Watch the 9 before the cue ball travels away. That is the part of the shot you are testing.",
  "hint": "If the 9 never leaves its original line, recheck the pair and the thickness of the hit before adding spin."
 },
 "1347": {
  "title": "Make a massé bend late enough to clear traffic",
  "what": "Start from the right corner and bend across the lower half of the table to the ball by the left corner.",
  "how": "Compare the straight aim line with the curved track. Use the side of the blockers shown in the original and judge the bend before the finish.",
  "why": "A massé aimed directly at its destination can curve too soon into traffic. You need a launch line that gives the curve room.",
  "focus": "Watch the point where the cue ball's path begins to separate visibly from its initial line.",
  "hint": "The rule names the 9, while the imported corner target is tagged as the 1. Practice the route, not the scored ball identity, on this preset."
 },
 "1348": {
  "title": "Kick three cushions to the 1",
  "what": "Reach the 1 by going right short rail, left short rail, then the lower long cushion before contact.",
  "how": "Call all three cushions before shooting. Use the lower-right corner as the finish only after the cue ball stays clear of the diagonal traffic.",
  "why": "You can miss with the right final pace if an early rebound sends the ball to the wrong side of traffic.",
  "focus": "Watch the first contact on the right short rail and whether the return stays above the central blockers.",
  "hint": "If the route is clear but misses the 1 on the last leg, compare the third cushion point before changing the initial aim."
 },
 "1349": {
  "title": "Kick four rails around the blockers",
  "what": "Take the long way to the 1 near the upper-left corner, using four cushions before object-ball contact.",
  "how": "From the lower long rail, read left short rail, upper long rail, right short rail and lower long rail. Keep the last diagonal clear to the 1.",
  "why": "The extra cushion changes which side of the blockers you approach from. It also makes early rail errors cost more.",
  "focus": "Use the fourth cushion to judge the line to the 1, not the final distance alone.",
  "hint": "If the cue ball gets into central traffic early, find its first wrong bounce rather than aiming directly at the corner."
 },
 "1350": {
  "title": "Read the natural half-ball exit",
  "what": "Pocket three balls without a cushion touch by using the cue ball's natural rolling angle.",
  "how": "Play a rolling half-ball hit at pocket pace. Read the opening combination and the cue ball's diagonal to the 9 as two separate results.",
  "why": "The demonstration shows about a 36-degree cue-ball exit from the incoming line. That is a useful starting picture, not the 90-degree stun line.",
  "focus": "Watch the cue ball leave the cluster. It should cross to the 9 without using a cushion to correct its line.",
  "hint": "If the cue ball departs much wider, check whether it was still sliding at contact before trying a different cut."
 },
 "1351": {
  "title": "Pocket the 3, then go three cushions for the 9",
  "what": "Send the 3 to the lower-right corner and take the cue ball around three cushions to the 9 by the upper-left.",
  "how": "Set the close cue-ball and 3-ball start. After pocketing the 3, trace upper long rail, right short rail and lower long rail before reaching the 9.",
  "why": "This separates the line of a close opening pot from the much longer position route the cue ball has to run afterward.",
  "focus": "Watch where the cue ball hits the first long rail. Being off there changes both of the remaining rebounds.",
  "hint": "If the 3 drops but the first rebound misses its mark, check the opening spacing and cue-ball exit before adding pace."
 },
 "1352": {
  "title": "Clear five pairs with stop shots",
  "what": "Use five stop shots to clear the 1 through 10 while keeping position for the next pair.",
  "how": "Pick an order for the five pairs. For each, line up the full contact so the cue ball stops at impact while the pair separates. Score each ball pocketed in three runs.",
  "why": "A stop-shot pattern is planned through contact points. Where the cue ball stops tells you whether the next pair is still available.",
  "focus": "After each stroke, see whether the cue ball stopped on a straight approach to another pair, even if both balls dropped.",
  "hint": "If both balls drop but the next pair is cut off, reconsider the order. Work backward from the last pair and choose which stop leaves a direct line into it."
 },
 "1353": {
  "title": "Open the butterfly into six pockets",
  "what": "Split a six-ball cluster with one stroke, sending one ball toward each pocket.",
  "how": "Square up to the middle of the cluster and shoot straight through its center. Pair the 1 and 2 with the side pockets and check the four corner lines before shooting.",
  "why": "This is a setup-precision drill. A center hit distributes energy to both halves only if their spacing and pocket lines agree.",
  "focus": "Compare the two sides immediately. If both drift the same way, check the cue-ball line. If one side opens wrong, check its spacing.",
  "hint": "If the four corner routes look good but a side ball sticks, inspect the two inner balls and the center gap before hitting harder."
 }
};
const groups={
 "316": [
  {
   "number": 316,
   "kind": "Lead start"
  },
  {
   "number": 317,
   "kind": "Mirrored starts"
  }
 ],
 "322": [
  {
   "number": 322,
   "kind": "Lead start"
  },
  {
   "number": 323,
   "kind": "Mirrored starts"
  }
 ],
 "324": [
  {
   "number": 324,
   "kind": "Lead start"
  },
  {
   "number": 325,
   "kind": "Mirrored starts"
  }
 ],
 "326": [
  {
   "number": 326,
   "kind": "Lead start"
  },
  {
   "number": 327,
   "kind": "Mirrored starts"
  }
 ],
 "328": [
  {
   "number": 328,
   "kind": "Lead start"
  },
  {
   "number": 329,
   "kind": "Mirrored starts"
  }
 ],
 "330": [
  {
   "number": 330,
   "kind": "Lead start"
  },
  {
   "number": 331,
   "kind": "Mirrored starts"
  }
 ],
 "332": [
  {
   "number": 332,
   "kind": "Lead start"
  },
  {
   "number": 333,
   "kind": "Mirrored starts"
  }
 ],
 "334": [
  {
   "number": 334,
   "kind": "Lead start"
  },
  {
   "number": 335,
   "kind": "Mirrored starts"
  }
 ],
 "336": [
  {
   "number": 336,
   "kind": "Lead start"
  },
  {
   "number": 337,
   "kind": "Mirrored starts"
  }
 ],
 "338": [
  {
   "number": 338,
   "kind": "Lead start"
  },
  {
   "number": 339,
   "kind": "Mirrored starts"
  }
 ],
 "340": [
  {
   "number": 340,
   "kind": "Lead start"
  },
  {
   "number": 341,
   "kind": "Mirrored starts"
  }
 ],
 "342": [
  {
   "number": 342,
   "kind": "Lead start"
  },
  {
   "number": 343,
   "kind": "Mirrored starts"
  }
 ],
 "344": [
  {
   "number": 344,
   "kind": "Lead start"
  },
  {
   "number": 345,
   "kind": "Mirrored starts"
  }
 ],
 "346": [
  {
   "number": 346,
   "kind": "Lead start"
  },
  {
   "number": 347,
   "kind": "Mirrored starts"
  }
 ],
 "348": [
  {
   "number": 348,
   "kind": "Lead start"
  },
  {
   "number": 349,
   "kind": "Mirrored starts"
  }
 ],
 "350": [
  {
   "number": 350,
   "kind": "Lead start"
  },
  {
   "number": 351,
   "kind": "Mirrored starts"
  }
 ],
 "976": [
  {
   "number": 976,
   "kind": "Lead start"
  },
  {
   "number": 984,
   "kind": "Mirrored starts"
  },
  {
   "number": 992,
   "kind": "Corner-pocket progression"
  },
  {
   "number": 1000,
   "kind": "Mirrored starts"
  }
 ],
 "977": [
  {
   "number": 977,
   "kind": "Lead start"
  },
  {
   "number": 985,
   "kind": "Mirrored starts"
  }
 ],
 "978": [
  {
   "number": 978,
   "kind": "Lead start"
  },
  {
   "number": 986,
   "kind": "Mirrored starts"
  }
 ],
 "979": [
  {
   "number": 979,
   "kind": "Lead start"
  },
  {
   "number": 987,
   "kind": "Mirrored starts"
  }
 ],
 "980": [
  {
   "number": 980,
   "kind": "Lead start"
  },
  {
   "number": 988,
   "kind": "Mirrored starts"
  }
 ],
 "981": [
  {
   "number": 981,
   "kind": "Lead start"
  },
  {
   "number": 989,
   "kind": "Mirrored starts"
  }
 ],
 "982": [
  {
   "number": 982,
   "kind": "Lead start"
  },
  {
   "number": 990,
   "kind": "Mirrored starts"
  }
 ],
 "983": [
  {
   "number": 983,
   "kind": "Lead start"
  },
  {
   "number": 991,
   "kind": "Mirrored starts"
  }
 ],
 "993": [
  {
   "number": 993,
   "kind": "Lead start"
  },
  {
   "number": 1001,
   "kind": "Mirrored starts"
  }
 ],
 "994": [
  {
   "number": 994,
   "kind": "Lead start"
  },
  {
   "number": 1002,
   "kind": "Mirrored starts"
  }
 ],
 "995": [
  {
   "number": 995,
   "kind": "Lead start"
  },
  {
   "number": 1003,
   "kind": "Mirrored starts"
  }
 ],
 "997": [
  {
   "number": 997,
   "kind": "Lead start"
  },
  {
   "number": 1005,
   "kind": "Mirrored starts"
  }
 ],
 "998": [
  {
   "number": 998,
   "kind": "Lead start"
  },
  {
   "number": 1006,
   "kind": "Mirrored starts"
  }
 ],
 "999": [
  {
   "number": 999,
   "kind": "Lead start"
  },
  {
   "number": 1007,
   "kind": "Mirrored starts"
  }
 ],
 "1008": [
  {
   "number": 1008,
   "kind": "Lead start"
  },
  {
   "number": 1016,
   "kind": "Mirrored starts"
  }
 ],
 "1009": [
  {
   "number": 1009,
   "kind": "Lead start"
  },
  {
   "number": 1017,
   "kind": "Mirrored starts"
  }
 ],
 "1010": [
  {
   "number": 1010,
   "kind": "Lead start"
  },
  {
   "number": 1018,
   "kind": "Mirrored starts"
  }
 ],
 "1011": [
  {
   "number": 1011,
   "kind": "Lead start"
  },
  {
   "number": 1019,
   "kind": "Mirrored starts"
  }
 ],
 "1012": [
  {
   "number": 1012,
   "kind": "Lead start"
  },
  {
   "number": 1020,
   "kind": "Mirrored starts"
  }
 ],
 "1013": [
  {
   "number": 1013,
   "kind": "Lead start"
  },
  {
   "number": 1021,
   "kind": "Mirrored starts"
  }
 ],
 "1014": [
  {
   "number": 1014,
   "kind": "Lead start"
  },
  {
   "number": 1022,
   "kind": "Mirrored starts"
  }
 ],
 "1015": [
  {
   "number": 1015,
   "kind": "Lead start"
  },
  {
   "number": 1023,
   "kind": "Mirrored starts"
  }
 ],
 "1024": [
  {
   "number": 1024,
   "kind": "Lead start"
  },
  {
   "number": 1032,
   "kind": "Mirrored starts"
  }
 ],
 "1025": [
  {
   "number": 1025,
   "kind": "Lead start"
  },
  {
   "number": 1033,
   "kind": "Mirrored starts"
  }
 ],
 "1026": [
  {
   "number": 1026,
   "kind": "Lead start"
  },
  {
   "number": 1034,
   "kind": "Mirrored starts"
  }
 ],
 "1027": [
  {
   "number": 1027,
   "kind": "Lead start"
  },
  {
   "number": 1035,
   "kind": "Mirrored starts"
  }
 ],
 "1028": [
  {
   "number": 1028,
   "kind": "Lead start"
  },
  {
   "number": 1036,
   "kind": "Mirrored starts"
  }
 ],
 "1029": [
  {
   "number": 1029,
   "kind": "Lead start"
  },
  {
   "number": 1037,
   "kind": "Mirrored starts"
  }
 ],
 "1030": [
  {
   "number": 1030,
   "kind": "Lead start"
  },
  {
   "number": 1038,
   "kind": "Mirrored starts"
  }
 ],
 "1031": [
  {
   "number": 1031,
   "kind": "Lead start"
  },
  {
   "number": 1039,
   "kind": "Mirrored starts"
  }
 ],
 "1041": [
  {
   "number": 1041,
   "kind": "Lead start"
  },
  {
   "number": 1049,
   "kind": "Mirrored starts"
  }
 ],
 "1042": [
  {
   "number": 1042,
   "kind": "Lead start"
  },
  {
   "number": 1050,
   "kind": "Mirrored starts"
  }
 ],
 "1043": [
  {
   "number": 1043,
   "kind": "Lead start"
  },
  {
   "number": 1051,
   "kind": "Mirrored starts"
  }
 ],
 "1044": [
  {
   "number": 1044,
   "kind": "Lead start"
  },
  {
   "number": 1052,
   "kind": "Mirrored starts"
  }
 ],
 "1045": [
  {
   "number": 1045,
   "kind": "Lead start"
  },
  {
   "number": 1053,
   "kind": "Mirrored starts"
  }
 ],
 "1046": [
  {
   "number": 1046,
   "kind": "Lead start"
  },
  {
   "number": 1054,
   "kind": "Mirrored starts"
  }
 ],
 "1047": [
  {
   "number": 1047,
   "kind": "Lead start"
  },
  {
   "number": 1055,
   "kind": "Mirrored starts"
  }
 ],
 "1056": [
  {
   "number": 1056,
   "kind": "Lead start"
  },
  {
   "number": 1064,
   "kind": "Mirrored starts"
  }
 ],
 "1057": [
  {
   "number": 1057,
   "kind": "Lead start"
  },
  {
   "number": 1065,
   "kind": "Mirrored starts"
  }
 ],
 "1058": [
  {
   "number": 1058,
   "kind": "Lead start"
  },
  {
   "number": 1066,
   "kind": "Mirrored starts"
  }
 ],
 "1059": [
  {
   "number": 1059,
   "kind": "Lead start"
  },
  {
   "number": 1067,
   "kind": "Mirrored starts"
  }
 ],
 "1060": [
  {
   "number": 1060,
   "kind": "Lead start"
  },
  {
   "number": 1068,
   "kind": "Mirrored starts"
  }
 ],
 "1061": [
  {
   "number": 1061,
   "kind": "Lead start"
  },
  {
   "number": 1069,
   "kind": "Mirrored starts"
  }
 ],
 "1062": [
  {
   "number": 1062,
   "kind": "Lead start"
  },
  {
   "number": 1070,
   "kind": "Mirrored starts"
  }
 ],
 "1063": [
  {
   "number": 1063,
   "kind": "Lead start"
  },
  {
   "number": 1071,
   "kind": "Mirrored starts"
  }
 ],
 "1072": [
  {
   "number": 1072,
   "kind": "Lead start"
  },
  {
   "number": 1080,
   "kind": "Mirrored starts"
  }
 ],
 "1073": [
  {
   "number": 1073,
   "kind": "Lead start"
  },
  {
   "number": 1081,
   "kind": "Mirrored starts"
  }
 ],
 "1074": [
  {
   "number": 1074,
   "kind": "Lead start"
  },
  {
   "number": 1082,
   "kind": "Mirrored starts"
  }
 ],
 "1075": [
  {
   "number": 1075,
   "kind": "Lead start"
  },
  {
   "number": 1083,
   "kind": "Mirrored starts"
  }
 ],
 "1076": [
  {
   "number": 1076,
   "kind": "Lead start"
  },
  {
   "number": 1084,
   "kind": "Mirrored starts"
  }
 ],
 "1077": [
  {
   "number": 1077,
   "kind": "Lead start"
  },
  {
   "number": 1085,
   "kind": "Mirrored starts"
  }
 ],
 "1078": [
  {
   "number": 1078,
   "kind": "Lead start"
  },
  {
   "number": 1086,
   "kind": "Mirrored starts"
  }
 ],
 "1079": [
  {
   "number": 1079,
   "kind": "Lead start"
  },
  {
   "number": 1087,
   "kind": "Mirrored starts"
  }
 ],
 "1088": [
  {
   "number": 1088,
   "kind": "Lead start"
  },
  {
   "number": 1096,
   "kind": "Mirrored starts"
  }
 ],
 "1089": [
  {
   "number": 1089,
   "kind": "Lead start"
  },
  {
   "number": 1097,
   "kind": "Mirrored starts"
  }
 ],
 "1090": [
  {
   "number": 1090,
   "kind": "Lead start"
  },
  {
   "number": 1098,
   "kind": "Mirrored starts"
  }
 ],
 "1091": [
  {
   "number": 1091,
   "kind": "Lead start"
  },
  {
   "number": 1099,
   "kind": "Mirrored starts"
  }
 ],
 "1093": [
  {
   "number": 1093,
   "kind": "Lead start"
  },
  {
   "number": 1101,
   "kind": "Mirrored starts"
  }
 ],
 "1094": [
  {
   "number": 1094,
   "kind": "Lead start"
  },
  {
   "number": 1102,
   "kind": "Same start and objective"
  }
 ],
 "1095": [
  {
   "number": 1095,
   "kind": "Lead start"
  },
  {
   "number": 1103,
   "kind": "Same start and objective"
  }
 ],
 "1104": [
  {
   "number": 1104,
   "kind": "Lead start"
  },
  {
   "number": 1112,
   "kind": "Mirrored starts"
  }
 ],
 "1105": [
  {
   "number": 1105,
   "kind": "Lead start"
  },
  {
   "number": 1113,
   "kind": "Mirrored starts"
  }
 ],
 "1106": [
  {
   "number": 1106,
   "kind": "Lead start"
  },
  {
   "number": 1114,
   "kind": "Mirrored starts"
  }
 ],
 "1107": [
  {
   "number": 1107,
   "kind": "Lead start"
  },
  {
   "number": 1115,
   "kind": "Mirrored starts"
  }
 ],
 "1108": [
  {
   "number": 1108,
   "kind": "Lead start"
  },
  {
   "number": 1116,
   "kind": "Mirrored starts"
  }
 ],
 "1109": [
  {
   "number": 1109,
   "kind": "Lead start"
  },
  {
   "number": 1117,
   "kind": "Mirrored starts"
  }
 ],
 "1110": [
  {
   "number": 1110,
   "kind": "Lead start"
  },
  {
   "number": 1118,
   "kind": "Mirrored starts"
  }
 ],
 "1111": [
  {
   "number": 1111,
   "kind": "Lead start"
  },
  {
   "number": 1119,
   "kind": "Mirrored starts"
  }
 ],
 "1120": [
  {
   "number": 1120,
   "kind": "Lead start"
  },
  {
   "number": 1128,
   "kind": "Mirrored starts"
  }
 ],
 "1121": [
  {
   "number": 1121,
   "kind": "Lead start"
  },
  {
   "number": 1129,
   "kind": "Mirrored starts"
  }
 ],
 "1122": [
  {
   "number": 1122,
   "kind": "Lead start"
  },
  {
   "number": 1130,
   "kind": "Mirrored starts"
  }
 ],
 "1124": [
  {
   "number": 1124,
   "kind": "Lead start"
  },
  {
   "number": 1132,
   "kind": "Mirrored starts"
  }
 ],
 "1125": [
  {
   "number": 1125,
   "kind": "Lead start"
  },
  {
   "number": 1133,
   "kind": "Mirrored starts"
  }
 ],
 "1126": [
  {
   "number": 1126,
   "kind": "Lead start"
  },
  {
   "number": 1134,
   "kind": "Mirrored starts"
  }
 ],
 "1136": [
  {
   "number": 1136,
   "kind": "Lead start"
  },
  {
   "number": 1140,
   "kind": "Mirrored starts"
  }
 ],
 "1138": [
  {
   "number": 1138,
   "kind": "Lead start"
  },
  {
   "number": 1142,
   "kind": "Mirrored starts"
  }
 ],
 "1139": [
  {
   "number": 1139,
   "kind": "Lead start"
  },
  {
   "number": 1143,
   "kind": "Mirrored starts"
  }
 ],
 "1144": [
  {
   "number": 1144,
   "kind": "Lead start"
  },
  {
   "number": 1152,
   "kind": "Mirrored starts"
  }
 ],
 "1145": [
  {
   "number": 1145,
   "kind": "Lead start"
  },
  {
   "number": 1153,
   "kind": "Mirrored starts"
  }
 ],
 "1146": [
  {
   "number": 1146,
   "kind": "Lead start"
  },
  {
   "number": 1154,
   "kind": "Mirrored starts"
  }
 ],
 "1147": [
  {
   "number": 1147,
   "kind": "Lead start"
  },
  {
   "number": 1155,
   "kind": "Mirrored starts"
  }
 ],
 "1148": [
  {
   "number": 1148,
   "kind": "Lead start"
  },
  {
   "number": 1156,
   "kind": "Mirrored starts"
  }
 ],
 "1149": [
  {
   "number": 1149,
   "kind": "Lead start"
  },
  {
   "number": 1157,
   "kind": "Mirrored starts"
  }
 ],
 "1150": [
  {
   "number": 1150,
   "kind": "Lead start"
  },
  {
   "number": 1158,
   "kind": "Mirrored starts"
  }
 ],
 "1151": [
  {
   "number": 1151,
   "kind": "Lead start"
  },
  {
   "number": 1159,
   "kind": "Mirrored starts"
  }
 ],
 "1161": [
  {
   "number": 1161,
   "kind": "Lead start"
  },
  {
   "number": 1169,
   "kind": "Mirrored starts"
  }
 ],
 "1162": [
  {
   "number": 1162,
   "kind": "Lead start"
  },
  {
   "number": 1170,
   "kind": "Mirrored starts"
  }
 ],
 "1163": [
  {
   "number": 1163,
   "kind": "Lead start"
  },
  {
   "number": 1171,
   "kind": "Mirrored starts"
  }
 ],
 "1164": [
  {
   "number": 1164,
   "kind": "Lead start"
  },
  {
   "number": 1172,
   "kind": "Mirrored starts"
  }
 ],
 "1165": [
  {
   "number": 1165,
   "kind": "Lead start"
  },
  {
   "number": 1173,
   "kind": "Mirrored starts"
  }
 ],
 "1166": [
  {
   "number": 1166,
   "kind": "Lead start"
  },
  {
   "number": 1174,
   "kind": "Mirrored starts"
  }
 ],
 "1167": [
  {
   "number": 1167,
   "kind": "Lead start"
  },
  {
   "number": 1175,
   "kind": "Mirrored starts"
  }
 ]
};
const api={copy,groups};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillEditorial=api;
})(typeof window!=='undefined'?window:globalThis);
