(function(root){
'use strict';
// Reviewed restorations, with original IDs and separate playable starts.
const recovered={
 "110": {
  "copy": {
   "title": "Two three-ball sets beside the rails",
   "what": "Clear the three balls on one side, then reset with ball in hand for the three on the other side.",
   "how": "Play each set separately. Start from ball in hand, and score one point for each pot up to six total.",
   "why": "Keeping cue-ball travel short leaves room to reach a ball that sits near a short cushion.",
   "focus": "Compare the angle you leave on the rail-end ball in each half.",
   "hint": "Save a ball in the middle of the open area to guide your cue ball toward the cushion ball."
  },
  "variants": [
   {
    "label": "Right set",
    "balls": [
     [
      0,
      0.7,
      0.67
     ],
     [
      1,
      0.75,
      0.5025
     ],
     [
      2,
      0.8625,
      0.5
     ],
     [
      3,
      0.96625,
      0.5
     ]
    ],
    "ballInHand": true
   },
   {
    "label": "Left set",
    "balls": [
     [
      0,
      0.28,
      0.65
     ],
     [
      5,
      0.13625,
      0.5
     ],
     [
      6,
      0.03375,
      0.5
     ],
     [
      12,
      0.25,
      0.5
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "112": {
  "copy": {
   "title": "Run six balls around the rails",
   "what": "Clear six spread-out balls in number order.",
   "how": "Start from ball in hand. Shoot the 1, 2, 3, 5, 6 and 12 in order. One point per pot gives a maximum of six.",
   "why": "The open middle is your route between rail-side shots, not a spot you have to hit exactly.",
   "focus": "Watch how the 3-to-5 leave determines whether you can reach the 6 without a recovery stroke.",
   "hint": "Plan the 6-to-12 route before choosing your opening cue-ball spot."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.21,
      0.71
     ],
     [
      1,
      0.0625,
      0.8775
     ],
     [
      2,
      0.5,
      0.125
     ],
     [
      3,
      0.9375,
      0.875
     ],
     [
      5,
      0.5,
      0.875
     ],
     [
      6,
      0.0625,
      0.125
     ],
     [
      12,
      0.9375,
      0.125
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "114": {
  "copy": {
   "title": "Get off four frozen cushions",
   "what": "Clear four balls near four different cushions.",
   "how": "Start with ball in hand. Pocket the full group and score one point per ball, up to four.",
   "why": "An object ball near a rail can restrict the pocket and the approach. Plan from the longest transfer first.",
   "focus": "Check whether the cue ball leaves the cushion or drifts along it after impact.",
   "hint": "Start with the ball whose rail limits its pocket options most. Don’t leave that decision until the end."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.22,
      0.38
     ],
     [
      1,
      0.01125,
      0.2525
     ],
     [
      2,
      0.875,
      0.0225
     ],
     [
      3,
      0.98875,
      0.75
     ],
     [
      12,
      0.125,
      0.9775
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "226": {
  "copy": {
   "title": "Open a three-ball rack and finish",
   "what": "Break the rack, keep the cue ball on the cloth and clear the remaining balls.",
   "how": "Break from the shaded starting strip, then clear in any order without scratching. Take up to five attempts.",
   "why": "With only three balls, the break is useful if it leaves an opening shot, not just if the rack spreads.",
   "focus": "Check the cue ball’s final distance from the nearest makeable ball.",
   "hint": "Try a less powerful center-ball break. Judge the spread and the cue ball separately."
  },
  "variants": [
   {
    "label": "Break start",
    "balls": [
     [
      0,
      0.18,
      0.5
     ],
     [
      1,
      0.75,
      0.5025
     ],
     [
      2,
      0.77125,
      0.4775
     ],
     [
      3,
      0.77125,
      0.5225
     ]
    ],
    "ballInHand": true,
    "aim": [
     0.75,
     0.5025
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.012,
        0.024
       ],
       [
        0.25,
        0.024
       ],
       [
        0.25,
        0.976
       ],
       [
        0.012,
        0.976
       ]
      ]
     }
    ]
   }
  ],
  "profile": "cluster",
  "rotation": false
 },
 "233": {
  "copy": {
   "title": "Break a four-ball diamond without scratching",
   "what": "Break the rack, keep the cue ball on the cloth and clear the remaining balls.",
   "how": "Break from the shaded strip, then pocket the remaining balls. A scratch fails the attempt. Take up to five tries.",
   "why": "A small diamond rack gives feedback about both your head-ball hit and cue-ball control.",
   "focus": "Look for the cue ball slipping to one side even when the rack opens.",
   "hint": "Make small aiming changes before changing power. A square first contact makes the leave easier to repeat."
  },
  "variants": [
   {
    "label": "Break start",
    "balls": [
     [
      0,
      0.18,
      0.5
     ],
     [
      1,
      0.75,
      0.5025
     ],
     [
      2,
      0.77,
      0.5225
     ],
     [
      3,
      0.79,
      0.5
     ],
     [
      12,
      0.77,
      0.4775
     ]
    ],
    "ballInHand": true,
    "aim": [
     0.75,
     0.5025
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.012,
        0.024
       ],
       [
        0.25,
        0.024
       ],
       [
        0.25,
        0.976
       ],
       [
        0.012,
        0.976
       ]
      ]
     }
    ]
   }
  ],
  "profile": "cluster",
  "rotation": false
 },
 "373": {
  "copy": {
   "title": "Escape six frozen-rail leaves",
   "what": "Clear the cushion balls without using a bank or combination.",
   "how": "Start with ball in hand and run the layout three times. Count one point per pot. A scratch, bank, combination or unintended ball contact does not qualify.",
   "why": "The cushion narrows your approach, so the leave on this shot has to open the next one.",
   "focus": "The right short-rail balls point to two different corners. Check whether the leave keeps both pockets available.",
   "hint": "Aim to finish in from the cushion first. Add speed only if the line is right and the cue ball is short."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.24,
      0.42
     ],
     [
      1,
      0.98875,
      0.2525
     ],
     [
      2,
      0.875,
      0.9775
     ],
     [
      3,
      0.75,
      0.0225
     ],
     [
      4,
      0.875,
      0.0225
     ],
     [
      5,
      0.98875,
      0.75
     ],
     [
      6,
      0.75,
      0.9775
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "374": {
  "copy": {
   "title": "Keep a path between ten rail balls",
   "what": "Clear the cushion balls without using a bank or combination.",
   "how": "Start with ball in hand and run the layout three times. Count one point per pot. A scratch, bank, combination or unintended ball contact does not qualify.",
   "why": "The cushion narrows your approach, so the leave on this shot has to open the next one.",
   "focus": "The ten near-rail balls make it easy to leave a straight rail shot. Watch whether the cue ball stops too close to the cushion.",
   "hint": "Aim to finish in from the cushion first. Add speed only if the line is right and the cue ball is short."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.24,
      0.42
     ],
     [
      1,
      0.01125,
      0.5025
     ],
     [
      2,
      0.125,
      0.0225
     ],
     [
      3,
      0.875,
      0.9775
     ],
     [
      4,
      0.98875,
      0.5
     ],
     [
      5,
      0.875,
      0.0225
     ],
     [
      6,
      0.125,
      0.9775
     ],
     [
      7,
      0.625,
      0.9775
     ],
     [
      8,
      0.375,
      0.0225
     ],
     [
      9,
      0.625,
      0.0225
     ],
     [
      10,
      0.375,
      0.9775
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "390": {
  "copy": {
   "title": "Clear the two rows",
   "what": "Run out all six balls after choosing your first leave.",
   "how": "Use ball in hand to start. Count one point per ball pocketed, up to six.",
   "why": "The middle balls are the easiest to reach and the easiest to strand. Keep at least one as a bridge between rows.",
   "focus": "Watch whether the cue ball finishes above or below the second row’s pocket line.",
   "hint": "Start with a wide angle you can take to either row. Reserve a middle ball until both ends are open."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.45,
      0.46
     ],
     [
      1,
      0.125,
      0.2525
     ],
     [
      2,
      0.5,
      0.25
     ],
     [
      3,
      0.875,
      0.25
     ],
     [
      4,
      0.125,
      0.75
     ],
     [
      5,
      0.5,
      0.75
     ],
     [
      6,
      0.875,
      0.75
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "392": {
  "copy": {
   "title": "Clear from the corners inward",
   "what": "Run out all six balls after choosing your first leave.",
   "how": "Use ball in hand to start. Count one point per ball pocketed, up to six.",
   "why": "The two near-corner balls offer easy pots, but they are valuable recovery shots if you get short on a middle ball.",
   "focus": "Look for the first ball that would be hard to reach if you pocket both corner balls immediately.",
   "hint": "Choose a last ball with more than one useful arrival lane. Work backward to leave at least one easy recovery pot."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.45,
      0.46
     ],
     [
      1,
      0.0625,
      0.1275
     ],
     [
      2,
      0.125,
      0.25
     ],
     [
      3,
      0.875,
      0.25
     ],
     [
      4,
      0.9375,
      0.125
     ],
     [
      5,
      0.125,
      0.75
     ],
     [
      6,
      0.875,
      0.75
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "393": {
  "copy": {
   "title": "Unpick the two three-ball rows",
   "what": "Run out all six balls after choosing your first leave.",
   "how": "Use ball in hand to start. Count one point per ball pocketed, up to six.",
   "why": "The rows are offset. A straight stop beside one row does not automatically open the next row across the table.",
   "focus": "Check the last ball you plan to shoot on the near row. The cue ball should leave that shot with an angle across the gap.",
   "hint": "Try clearing one row left-to-right and then right-to-left. Keep the route that crosses the widest part of the opening."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.45,
      0.46
     ],
     [
      1,
      0.0625,
      0.2525
     ],
     [
      2,
      0.125,
      0.25
     ],
     [
      3,
      0.1875,
      0.25
     ],
     [
      4,
      0.8125,
      0.75
     ],
     [
      5,
      0.875,
      0.75
     ],
     [
      6,
      0.9375,
      0.75
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "394": {
  "copy": {
   "title": "Work through two diagonal groups",
   "what": "Run out all six balls after choosing your first leave.",
   "how": "Use ball in hand to start. Count one point per ball pocketed, up to six.",
   "why": "Each diagonal can be cleared with short speed changes, but switching groups from the wrong end makes the cue ball travel around traffic.",
   "focus": "Notice which ball gives you enough angle for the crossover without cutting across the remaining diagonal.",
   "hint": "Leave yourself a short shot on the inside ball of the far diagonal. Set up that crossover from the last ball of the first group."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.45,
      0.46
     ],
     [
      1,
      0.0625,
      0.1275
     ],
     [
      2,
      0.125,
      0.25
     ],
     [
      3,
      0.1875,
      0.375
     ],
     [
      4,
      0.8125,
      0.375
     ],
     [
      5,
      0.875,
      0.25
     ],
     [
      6,
      0.9375,
      0.125
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "508": {
  "copy": {
   "title": "Return along the same stripe",
   "what": "Send the cue ball straight down the marked lane and bring it back near the start.",
   "how": "Use a striped training cue ball if you want to see sidespin. Take ten tries at center tip. Count a return that stays in the lane without twisting off line.",
   "why": "A long return amplifies tiny delivery errors that are hard to see in a short shot.",
   "focus": "Watch whether the stripe turns sideways and whether the ball returns to the same side of its lane.",
   "hint": "Correct the tip contact first. Once the lane holds, change speed to bring the return back to the starting spot."
  },
  "variants": [
   {
    "label": "Upper lane",
    "balls": [
     [
      0,
      0.25,
      0.25
     ]
    ],
    "aim": [
     0.98,
     0.25
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "lane",
      "points": [
       [
        0.012,
        0.219
       ],
       [
        0.988,
        0.219
       ],
       [
        0.988,
        0.281
       ],
       [
        0.012,
        0.281
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "reference",
      "points": [
       [
        0.25,
        0.25
       ],
       [
        0.985,
        0.25
       ]
      ]
     }
    ]
   },
   {
    "label": "Lower lane",
    "balls": [
     [
      0,
      0.75,
      0.75
     ]
    ],
    "aim": [
     0.02,
     0.75
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "lane",
      "points": [
       [
        0.012,
        0.719
       ],
       [
        0.988,
        0.719
       ],
       [
        0.988,
        0.781
       ],
       [
        0.012,
        0.781
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "reference",
      "points": [
       [
        0.75,
        0.75
       ],
       [
        0.015,
        0.75
       ]
      ]
     }
    ]
   }
  ],
  "profile": "rail",
  "rotation": false
 },
 "611": {
  "copy": {
   "title": "Draw back from five side-pocket shots",
   "what": "Clear the five balls without letting the cue ball touch a cushion before or after contact.",
   "how": "Take ball in hand for the first shot. Play four runs and count each pot that meets the no-cushion condition.",
   "why": "A short, controlled draw can set up the next ball without forcing a rail route.",
   "focus": "Watch how far the cue ball comes back from the contact line, not just whether the object ball drops.",
   "hint": "Keep the first draw short. If the ball drifts forward, adjust tip height before making the stroke harder."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.36,
      0.43
     ],
     [
      1,
      0.425,
      0.2525
     ],
     [
      2,
      0.4625,
      0.2875
     ],
     [
      3,
      0.5,
      0.3
     ],
     [
      4,
      0.5375,
      0.2875
     ],
     [
      5,
      0.575,
      0.25
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "stroke",
  "rotation": false
 },
 "638": {
  "copy": {
   "title": "Place by hand for two corner pockets",
   "what": "Pocket the five centered balls in either far corner using the shaded starting area.",
   "how": "Place the cue ball in the marked strip before every shot. Play four sets of five. Count makes in the two far corners, up to 20.",
   "why": "With ball in hand, a good starting line is a decision you make before the stroke.",
   "focus": "Check how changing the cue-ball placement changes cut thickness without moving the object ball.",
   "hint": "Lay a line from the chosen far corner back through the object ball. Pick a spot inside the strip that gives you the fraction you want."
  },
  "variants": [
   {
    "label": "Marked starting strip",
    "balls": [
     [
      0,
      0.19,
      0.4
     ],
     [
      1,
      0.5,
      0.2525
     ],
     [
      2,
      0.5,
      0.375
     ],
     [
      3,
      0.5,
      0.5
     ],
     [
      4,
      0.5,
      0.625
     ],
     [
      5,
      0.5,
      0.75
     ]
    ],
    "ballInHand": true,
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.013,
        0.024
       ],
       [
        0.25,
        0.024
       ],
       [
        0.25,
        0.976
       ],
       [
        0.013,
        0.976
       ]
      ]
     }
    ],
    "target": 1
   }
  ],
  "profile": "aim",
  "rotation": false
 },
 "664": {
  "copy": {
   "title": "Clear three at either short end",
   "what": "Choose either short end and clear its three balls.",
   "how": "Play five attempts from the original position on that side. Count a point for each ball, up to 15.",
   "why": "The short-rail ball is easy to block from the inside if you drift past the first leave.",
   "focus": "Check which side of the middle ball gives you the cleanest angle back toward the rail.",
   "hint": "Play from your proposed final leave first. Then decide which opening pot can get you to that line."
  },
  "variants": [
   {
    "label": "Left pattern",
    "balls": [
     [
      0,
      0.1,
      0.625
     ],
     [
      1,
      0.0625,
      0.2525
     ],
     [
      2,
      0.1875,
      0.375
     ],
     [
      8,
      0.0625,
      0.75
     ]
    ]
   },
   {
    "label": "Right pattern",
    "balls": [
     [
      0,
      0.9,
      0.375
     ],
     [
      9,
      0.9375,
      0.75
     ],
     [
      10,
      0.8125,
      0.625
     ],
     [
      8,
      0.9375,
      0.25
     ]
    ]
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "702": {
  "copy": {
   "title": "Clear the blocker on the first shot",
   "what": "Use the opening pot to move the 8 out of the way, then clear the two remaining scoring balls.",
   "how": "Use one side at a time. Take five attempts and count up to three scoring balls per attempt. The 8 is the obstacle, not a scoring ball.",
   "why": "Moving the blocker is only useful when it opens the next route and the cue ball stays playable.",
   "focus": "After the first hit, watch where the displaced 8 stops relative to the next object ball.",
   "hint": "Look for the smallest useful nudge. A harder hit can move the blocker into the other pocket line."
  },
  "variants": [
   {
    "label": "Left pattern",
    "balls": [
     [
      0,
      0.0625,
      0.625
     ],
     [
      5,
      0.1375,
      0.2
     ],
     [
      8,
      0.1875,
      0.25
     ],
     [
      9,
      0.025,
      0.95
     ],
     [
      10,
      0.0625,
      0.25
     ]
    ]
   },
   {
    "label": "Right pattern",
    "balls": [
     [
      0,
      0.9375,
      0.375
     ],
     [
      2,
      0.9375,
      0.75
     ],
     [
      8,
      0.8125,
      0.75
     ],
     [
      1,
      0.975,
      0.0525
     ],
     [
      12,
      0.8625,
      0.8
     ]
    ]
   }
  ],
  "profile": "cluster",
  "rotation": false
 },
 "718": {
  "copy": {
   "title": "Read a four-ball runout from either end",
   "what": "Find a path through one four-ball pattern without getting trapped against the short cushion.",
   "how": "Choose the left or right pattern. In five tries, count one point per pot, up to 20.",
   "why": "The four balls can be close together at the end of the table but need very different cue-ball positions.",
   "focus": "Check the angle left on the middle ball before committing to the rail-side finish.",
   "hint": "Pick the last pot first. Leave one nearby ball as a way back if the intended angle runs long."
  },
  "variants": [
   {
    "label": "Left pattern",
    "balls": [
     [
      0,
      0.0625,
      0.5
     ],
     [
      1,
      0.0625,
      0.1275
     ],
     [
      2,
      0.125,
      0.25
     ],
     [
      3,
      0.0625,
      0.875
     ],
     [
      8,
      0.125,
      0.75
     ]
    ]
   },
   {
    "label": "Right pattern",
    "balls": [
     [
      0,
      0.9375,
      0.5
     ],
     [
      12,
      0.875,
      0.75
     ],
     [
      13,
      0.9375,
      0.125
     ],
     [
      11,
      0.9375,
      0.875
     ],
     [
      8,
      0.875,
      0.25
     ]
    ]
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "735": {
  "copy": {
   "title": "Break six balls and run the spread",
   "what": "Break the rack, keep the cue ball on the cloth and clear the remaining balls.",
   "how": "Break the six-ball rack, then take ball in hand for the first shot of the runout. Take four attempts, one point per legal pot, capped at 20.",
   "why": "Ball in hand can turn a mediocre break into a run if you choose an opening shot that clears traffic.",
   "focus": "After the break, look for which ball keeps you from moving between groups.",
   "hint": "Use ball in hand to remove the biggest problem first. Leave an easy ball on the side of the table you’ll need later."
  },
  "variants": [
   {
    "label": "Break start",
    "balls": [
     [
      0,
      0.18,
      0.5
     ],
     [
      1,
      0.75,
      0.5025
     ],
     [
      2,
      0.77,
      0.5225
     ],
     [
      3,
      0.77,
      0.4775
     ],
     [
      4,
      0.79,
      0.545
     ],
     [
      5,
      0.79,
      0.455
     ],
     [
      8,
      0.79,
      0.5
     ]
    ],
    "ballInHand": true,
    "aim": [
     0.75,
     0.5025
    ],
    "guides": []
   }
  ],
  "profile": "cluster",
  "rotation": false
 },
 "745": {
  "copy": {
   "title": "Stop after one to four table widths",
   "what": "From four parallel starting lanes, make the cue ball finish inside the corresponding target.",
   "how": "Play each of the four routes in order, starting with the short direct roll and adding cushion contacts for the longer routes. Take five tries per lane. One point per finish in the target.",
   "why": "After each rebound the cue ball slows. Adding table widths requires a change in pace, not the same extra bump each time.",
   "focus": "Watch the last cushion, then compare the distance from that cushion to the target.",
   "hint": "When the route is straight but the cue ball comes up short, adjust speed only. If your route wanders sideways, correct tip placement first."
  },
  "variants": [
   {
    "label": "Route 1",
    "balls": [
     [
      0,
      0.125,
      0.75
     ]
    ],
    "aim": [
     0.125,
     0.025
    ],
    "guides": [
     {
      "shape": "circle",
      "role": "landing",
      "points": [
       [
        0.125,
        0.125
       ]
      ],
      "radius": 0.061
     },
     {
      "shape": "arrow",
      "role": "reference",
      "points": [
       [
        0.125,
        0.75
       ],
       [
        0.125,
        0.025
       ]
      ]
     }
    ]
   },
   {
    "label": "Route 2",
    "balls": [
     [
      0,
      0.375,
      0.75
     ]
    ],
    "aim": [
     0.375,
     0.025
    ],
    "guides": [
     {
      "shape": "circle",
      "role": "landing",
      "points": [
       [
        0.375,
        0.875
       ]
      ],
      "radius": 0.061
     },
     {
      "shape": "arrow",
      "role": "reference",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.375,
        0.025
       ]
      ]
     }
    ]
   },
   {
    "label": "Route 3",
    "balls": [
     [
      0,
      0.625,
      0.75
     ]
    ],
    "aim": [
     0.625,
     0.025
    ],
    "guides": [
     {
      "shape": "circle",
      "role": "landing",
      "points": [
       [
        0.625,
        0.125
       ]
      ],
      "radius": 0.061
     },
     {
      "shape": "arrow",
      "role": "reference",
      "points": [
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.025
       ]
      ]
     }
    ]
   },
   {
    "label": "Route 4",
    "balls": [
     [
      0,
      0.875,
      0.75
     ]
    ],
    "aim": [
     0.875,
     0.025
    ],
    "guides": [
     {
      "shape": "circle",
      "role": "landing",
      "points": [
       [
        0.875,
        0.875
       ]
      ],
      "radius": 0.061
     },
     {
      "shape": "arrow",
      "role": "reference",
      "points": [
       [
        0.875,
        0.75
       ],
       [
        0.875,
        0.025
       ]
      ]
     }
    ]
   }
  ],
  "profile": "rail",
  "rotation": false
 },
 "750": {
  "copy": {
   "title": "Connect both three-ball patterns",
   "what": "Clear one three-ball pattern, then switch to the starting cue-ball position on the other side.",
   "how": "Play each group separately. Count one point per pot, up to nine across three groups in an inning.",
   "why": "Each end gives you a fresh decision about which of two corner balls to leave until last.",
   "focus": "After the first pot, check whether the cue ball can get to the other pocket line without using the rail twice.",
   "hint": "Choose the pot that takes you away from traffic first. Reserve the better-angled ball for the return."
  },
  "variants": [
   {
    "label": "Left pattern",
    "balls": [
     [
      0,
      0.1375,
      0.5
     ],
     [
      1,
      0.0625,
      0.8775
     ],
     [
      2,
      0.0625,
      0.125
     ],
     [
      8,
      0.0625,
      0.5
     ]
    ]
   },
   {
    "label": "Right pattern",
    "balls": [
     [
      0,
      0.8625,
      0.5
     ],
     [
      12,
      0.9375,
      0.875
     ],
     [
      11,
      0.9375,
      0.125
     ],
     [
      8,
      0.9375,
      0.5
     ]
    ]
   }
  ],
  "profile": "pattern",
  "rotation": false
 },
 "786": {
  "copy": {
   "title": "Solve the solids route to the 8",
   "what": "Clear the solids before the 8, starting with ball in hand.",
   "how": "Take ten attempts. A run earns one point only if you legally pocket the 8 after the solids.",
   "why": "An early pot is useful only if it opens the approach to the last solid and the 8.",
   "focus": "Which is the last solid you want before the 8? Track whether the cue ball can reach its pocket line.",
   "hint": "Start at the 8’s open pocket, then choose the solid that can leave a routine angle into it."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.26,
      0.65
     ],
     [
      1,
      0.4375,
      0.5025
     ],
     [
      2,
      0.625,
      0.25
     ],
     [
      3,
      0.625,
      0.75
     ],
     [
      4,
      0.475,
      0.95
     ],
     [
      5,
      0.015,
      0.1
     ],
     [
      6,
      0.5,
      0.03
     ],
     [
      8,
      0.625,
      0.5
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": false,
  "group": "solids"
 },
 "801": {
  "copy": {
   "title": "Use both sides for five side-pocket cuts",
   "what": "Clear the vertical row into the far side pocket, first from the left starting strip and then from the right.",
   "how": "Place the cue ball before each shot inside the strip for that start. Pot the 1 through the 5 into the side pocket above the row. Two sets of both sides allow 20 points.",
   "why": "Moving the starting area to the other side mirrors your sight picture without changing the object-ball line.",
   "focus": "Compare whether you overcut or undercut when you switch sides. Do not compensate by changing the pocket target.",
   "hint": "Sight the object-ball line to the side pocket before placing the cue ball. Pick one cut thickness and try to mirror it."
  },
  "variants": [
   {
    "label": "Left starting strip",
    "balls": [
     [
      0,
      0.2,
      0.38
     ],
     [
      1,
      0.5,
      0.1275
     ],
     [
      2,
      0.5,
      0.25
     ],
     [
      3,
      0.5,
      0.375
     ],
     [
      4,
      0.5,
      0.5
     ],
     [
      5,
      0.5,
      0.625
     ]
    ],
    "ballInHand": true,
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.012,
        0.024
       ],
       [
        0.25,
        0.024
       ],
       [
        0.25,
        0.976
       ],
       [
        0.012,
        0.976
       ]
      ]
     }
    ],
    "target": 1,
    "pocket": [
     0.5,
     0
    ]
   },
   {
    "label": "Right starting strip",
    "balls": [
     [
      0,
      0.8,
      0.38
     ],
     [
      1,
      0.5,
      0.1275
     ],
     [
      2,
      0.5,
      0.25
     ],
     [
      3,
      0.5,
      0.375
     ],
     [
      4,
      0.5,
      0.5
     ],
     [
      5,
      0.5,
      0.625
     ]
    ],
    "ballInHand": true,
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.75,
        0.024
       ],
       [
        0.988,
        0.024
       ],
       [
        0.988,
        0.976
       ],
       [
        0.75,
        0.976
       ]
      ]
     }
    ],
    "target": 1,
    "pocket": [
     0.5,
     0
    ]
   }
  ],
  "profile": "aim",
  "rotation": false
 },
 "868": {
  "copy": {
   "title": "Ten cuts to the top corners",
   "what": "Pocket the 9 from ten positions while keeping the cue ball on the table.",
   "how": "The cue-ball placement stays fixed. Play starts 1–5 to the upper-left corner and 6–10 to the upper-right corner. One point per pot without a foul.",
   "why": "Changing the object-ball location changes contact even though the white ball hasn’t moved.",
   "focus": "Watch the cue-ball path on starts 4, 5, 9 and 10, where the layout puts a scratch in play.",
   "hint": "Before shooting each start, sight the 9-to-pocket line and compare it to the line from the preceding start."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.125,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.125,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.25,
      0.5
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.5
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.25,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.125,
      0.5
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.125,
        0.5
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.125,
      0.025
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.125,
        0.025
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.875,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.25
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.875,
      0.5
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.5
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.75,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.75,
        0.25
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.75,
      0.5
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.75,
        0.5
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.5,
      0.875
     ],
     [
      9,
      0.875,
      0.025
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.025
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   }
  ],
  "profile": "aim",
  "rotation": false
 },
 "870": {
  "copy": {
   "title": "Cut the 9 off each short rail",
   "what": "Pot the rail-frozen 9 in the corner above it from five cue-ball distances on each side.",
   "how": "Take one shot from each of the ten starts. A legal pot earns one point. Watch for scratches on both sides.",
   "why": "The short cushion limits where the object ball can go, so a small thickness error changes both routes.",
   "focus": "Compare where the cue ball leaves the rail on the closest and farthest starts.",
   "hint": "Start by watching the near pocket jaw. Move aim only enough to clear it before changing your speed."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.0625,
      0.875
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0125,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.125,
      0.875
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0125,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.1875,
      0.875
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0125,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.25,
      0.875
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0125,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.3125,
      0.875
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0125,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.6875,
      0.875
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9875,
        0.25
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.75,
      0.875
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9875,
        0.25
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.8125,
      0.875
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9875,
        0.25
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.875,
      0.875
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9875,
        0.25
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.9375,
      0.875
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9875,
        0.25
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   }
  ],
  "profile": "aim",
  "rotation": false
 },
 "875": {
  "copy": {
   "title": "Cut along both long cushions",
   "what": "Pocket the 9 along the upper cushion, then along the lower cushion, without scratching.",
   "how": "Take five shots from the lower row of cue positions to the top-right corner, then five from the upper row to the bottom-right corner. Count one point per pot.",
   "why": "A long-rail shot can look straight enough while still sending the ball into a jaw.",
   "focus": "Watch the 9’s first gap from the cushion, especially as the cue ball starts farther across the table.",
   "hint": "Trace the object-ball rail line from the corner first. Check whether the cue ball can reach the needed contact without crossing the scratch line."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.125,
      0.75
     ],
     [
      9,
      0.875,
      0.025
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.025
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.25,
      0.75
     ],
     [
      9,
      0.875,
      0.025
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.025
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.375,
      0.75
     ],
     [
      9,
      0.875,
      0.025
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.025
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.5,
      0.75
     ],
     [
      9,
      0.875,
      0.025
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.025
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.625,
      0.75
     ],
     [
      9,
      0.875,
      0.025
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.025
       ],
       [
        1,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.125,
      0.25
     ],
     [
      9,
      0.875,
      0.975
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.975
       ],
       [
        1,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.25,
      0.25
     ],
     [
      9,
      0.875,
      0.975
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.975
       ],
       [
        1,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.375,
      0.25
     ],
     [
      9,
      0.875,
      0.975
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.975
       ],
       [
        1,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.5,
      0.25
     ],
     [
      9,
      0.875,
      0.975
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.975
       ],
       [
        1,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.625,
      0.25
     ],
     [
      9,
      0.875,
      0.975
     ]
    ],
    "target": 9,
    "pocket": [
     1,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.875,
        0.975
       ],
       [
        1,
        1
       ]
      ]
     }
    ]
   }
  ],
  "profile": "aim",
  "rotation": false
 },
 "876": {
  "copy": {
   "title": "One cue-ball column, two long cuts",
   "what": "Play the 9 from two positions at the far end of the same cue-ball column.",
   "how": "Take five shots to the top-left corner and five to the bottom-left corner. One point per legal pot, no scratch.",
   "why": "The two pockets change your needed contact, but the same five starting spots make the comparison repeatable.",
   "focus": "Compare the cue-ball departure on the mirrored starts rather than just counting both pots.",
   "hint": "Work from an easy middle start. When you move one diamond-length along the cue-ball column, name how much thinner or thicker you expect to hit."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.75,
      0.25
     ],
     [
      9,
      0.25,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.75,
      0.375
     ],
     [
      9,
      0.25,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.75,
      0.5
     ],
     [
      9,
      0.25,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.75,
      0.625
     ],
     [
      9,
      0.25,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.75,
      0.75
     ],
     [
      9,
      0.25,
      0.25
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.25
       ],
       [
        0.001,
        0.001
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.75,
      0.25
     ],
     [
      9,
      0.25,
      0.75
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.75
       ],
       [
        0.001,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.75,
      0.375
     ],
     [
      9,
      0.25,
      0.75
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.75
       ],
       [
        0.001,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.75,
      0.5
     ],
     [
      9,
      0.25,
      0.75
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.75
       ],
       [
        0.001,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.75,
      0.625
     ],
     [
      9,
      0.25,
      0.75
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.75
       ],
       [
        0.001,
        1
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.75,
      0.75
     ],
     [
      9,
      0.25,
      0.75
     ]
    ],
    "target": 9,
    "pocket": [
     0,
     1
    ],
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.75
       ],
       [
        0.001,
        1
       ]
      ]
     }
    ]
   }
  ],
  "profile": "aim",
  "rotation": false
 },
 "877": {
  "copy": {
   "title": "Draw across the table for the 9",
   "what": "Pocket the 8 in the far side pocket and bring the cue ball into the opposite wedge to play the 9.",
   "how": "Use the five left starts, then the five right starts. Give yourself one point for each pot, up to 20. Use draw to reach the shaded wedge for the second ball.",
   "why": "The cue ball needs both a lateral angle and enough backspin to reach the other side, even when the same 8-ball pot is available.",
   "focus": "Check the first turn after impact. It should carry the cue ball toward the far wedge, not just backward along the incoming line.",
   "hint": "If the cue ball crosses the table but falls short, hold the contact steady and change the pace. If it never turns toward the wedge, change tip height."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.4375,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.9375,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.86,
        0.62
       ],
       [
        0.88,
        0.59
       ],
       [
        0.92,
        0.58
       ],
       [
        0.955,
        0.15
       ],
       [
        0.88,
        0.16
       ],
       [
        0.81,
        0.2
       ],
       [
        0.77,
        0.25
       ],
       [
        0.707,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9375,
        0.75
       ],
       [
        0.99,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.375,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.9375,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.86,
        0.62
       ],
       [
        0.88,
        0.59
       ],
       [
        0.92,
        0.58
       ],
       [
        0.955,
        0.15
       ],
       [
        0.88,
        0.16
       ],
       [
        0.81,
        0.2
       ],
       [
        0.77,
        0.25
       ],
       [
        0.707,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9375,
        0.75
       ],
       [
        0.99,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.3125,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.9375,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.86,
        0.62
       ],
       [
        0.88,
        0.59
       ],
       [
        0.92,
        0.58
       ],
       [
        0.955,
        0.15
       ],
       [
        0.88,
        0.16
       ],
       [
        0.81,
        0.2
       ],
       [
        0.77,
        0.25
       ],
       [
        0.707,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9375,
        0.75
       ],
       [
        0.99,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.25,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.9375,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.86,
        0.62
       ],
       [
        0.88,
        0.59
       ],
       [
        0.92,
        0.58
       ],
       [
        0.955,
        0.15
       ],
       [
        0.88,
        0.16
       ],
       [
        0.81,
        0.2
       ],
       [
        0.77,
        0.25
       ],
       [
        0.707,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9375,
        0.75
       ],
       [
        0.99,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.1875,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.9375,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.86,
        0.62
       ],
       [
        0.88,
        0.59
       ],
       [
        0.92,
        0.58
       ],
       [
        0.955,
        0.15
       ],
       [
        0.88,
        0.16
       ],
       [
        0.81,
        0.2
       ],
       [
        0.77,
        0.25
       ],
       [
        0.707,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.9375,
        0.75
       ],
       [
        0.99,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.5625,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.0625,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.14,
        0.62
       ],
       [
        0.12,
        0.59
       ],
       [
        0.07999999999999996,
        0.58
       ],
       [
        0.04500000000000004,
        0.15
       ],
       [
        0.12,
        0.16
       ],
       [
        0.18999999999999995,
        0.2
       ],
       [
        0.22999999999999998,
        0.25
       ],
       [
        0.29300000000000004,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0625,
        0.75
       ],
       [
        0.01,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.625,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.0625,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.14,
        0.62
       ],
       [
        0.12,
        0.59
       ],
       [
        0.07999999999999996,
        0.58
       ],
       [
        0.04500000000000004,
        0.15
       ],
       [
        0.12,
        0.16
       ],
       [
        0.18999999999999995,
        0.2
       ],
       [
        0.22999999999999998,
        0.25
       ],
       [
        0.29300000000000004,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0625,
        0.75
       ],
       [
        0.01,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.6875,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.0625,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.14,
        0.62
       ],
       [
        0.12,
        0.59
       ],
       [
        0.07999999999999996,
        0.58
       ],
       [
        0.04500000000000004,
        0.15
       ],
       [
        0.12,
        0.16
       ],
       [
        0.18999999999999995,
        0.2
       ],
       [
        0.22999999999999998,
        0.25
       ],
       [
        0.29300000000000004,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0625,
        0.75
       ],
       [
        0.01,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.75,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.0625,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.14,
        0.62
       ],
       [
        0.12,
        0.59
       ],
       [
        0.07999999999999996,
        0.58
       ],
       [
        0.04500000000000004,
        0.15
       ],
       [
        0.12,
        0.16
       ],
       [
        0.18999999999999995,
        0.2
       ],
       [
        0.22999999999999998,
        0.25
       ],
       [
        0.29300000000000004,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0625,
        0.75
       ],
       [
        0.01,
        0.97
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.8125,
      0.75
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.0625,
      0.75
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.14,
        0.62
       ],
       [
        0.12,
        0.59
       ],
       [
        0.07999999999999996,
        0.58
       ],
       [
        0.04500000000000004,
        0.15
       ],
       [
        0.12,
        0.16
       ],
       [
        0.18999999999999995,
        0.2
       ],
       [
        0.22999999999999998,
        0.25
       ],
       [
        0.29300000000000004,
        0.38
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.013
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.0625,
        0.75
       ],
       [
        0.01,
        0.97
       ]
      ]
     }
    ]
   }
  ],
  "profile": "stroke",
  "rotation": false
 },
 "880": {
  "copy": {
   "title": "Draw or stun into the far rail wedge",
   "what": "Make the 8 in the far side pocket and get positioned on the rail-side 9.",
   "how": "Play the ten numbered starts in order. Make the 8 first, then the 9. Count one point per ball, up to 20. The shaded wedge is the desired leave for the second ball.",
   "why": "The long distance to the 9 makes it easy to leave too much cut even when the cue ball reaches the correct end.",
   "focus": "Judge whether you enter the wedge on the open side of the 9’s line. Getting near the ball is not enough.",
   "hint": "Practice the route from the two closest cue-ball starts before trying from deeper behind the center."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.5625,
      0.875
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.013,
        0.43
       ],
       [
        0.043,
        0.414
       ],
       [
        0.15,
        0.78
       ],
       [
        0.1,
        0.82
       ],
       [
        0.015,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.6875,
      0.875
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.013,
        0.43
       ],
       [
        0.043,
        0.414
       ],
       [
        0.15,
        0.78
       ],
       [
        0.1,
        0.82
       ],
       [
        0.015,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.75,
      0.625
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.013,
        0.43
       ],
       [
        0.043,
        0.414
       ],
       [
        0.15,
        0.78
       ],
       [
        0.1,
        0.82
       ],
       [
        0.015,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.75,
      0.5
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.013,
        0.43
       ],
       [
        0.043,
        0.414
       ],
       [
        0.15,
        0.78
       ],
       [
        0.1,
        0.82
       ],
       [
        0.015,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.75,
      0.25
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.013,
        0.43
       ],
       [
        0.043,
        0.414
       ],
       [
        0.15,
        0.78
       ],
       [
        0.1,
        0.82
       ],
       [
        0.015,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.4375,
      0.875
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.987,
        0.43
       ],
       [
        0.957,
        0.414
       ],
       [
        0.85,
        0.78
       ],
       [
        0.9,
        0.82
       ],
       [
        0.985,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.3125,
      0.875
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.987,
        0.43
       ],
       [
        0.957,
        0.414
       ],
       [
        0.85,
        0.78
       ],
       [
        0.9,
        0.82
       ],
       [
        0.985,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.25,
      0.625
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.987,
        0.43
       ],
       [
        0.957,
        0.414
       ],
       [
        0.85,
        0.78
       ],
       [
        0.9,
        0.82
       ],
       [
        0.985,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.25,
      0.5
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.987,
        0.43
       ],
       [
        0.957,
        0.414
       ],
       [
        0.85,
        0.78
       ],
       [
        0.9,
        0.82
       ],
       [
        0.985,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.25,
      0.25
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 8,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.987,
        0.43
       ],
       [
        0.957,
        0.414
       ],
       [
        0.85,
        0.78
       ],
       [
        0.9,
        0.82
       ],
       [
        0.985,
        0.86
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.5,
        0.02
       ]
      ]
     }
    ]
   }
  ],
  "profile": "stroke",
  "rotation": false
 },
 "881": {
  "copy": {
   "title": "Move the 9 around the 8-ball leave",
   "what": "Pot the 8 in the far side pocket and plan position for each of ten placements of the 9.",
   "how": "Start each pair with ball in hand in the shaded starting box. Keep the 8 fixed, change only the 9, and score a point for each pot, up to 20.",
   "why": "A familiar first pot requires a different cue-ball route when the next object ball moves to a different cushion.",
   "focus": "Before moving the cue ball, compare the new 9’s pocket line with the previous one.",
   "hint": "Test the next-ball shot from your intended resting point first. Pick the first-shot tip and speed only after that check."
  },
  "variants": [
   {
    "label": "9-ball position 1",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.875,
      0.025
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     },
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.628,
        0.025
       ],
       [
        0.792,
        0.025
       ],
       [
        0.796,
        0.06
       ],
       [
        0.635,
        0.273
       ],
       [
        0.61,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 2",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.9875,
      0.25
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 3",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.9875,
      0.75
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 4",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.875,
      0.975
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 5",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.5625,
      0.875
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 6",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.4375,
      0.875
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 7",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.125,
      0.975
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 8",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.0125,
      0.75
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 9",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.0125,
      0.25
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   },
   {
    "label": "9-ball position 10",
    "balls": [
     [
      0,
      0.43,
      0.79
     ],
     [
      8,
      0.5,
      0.25
     ],
     [
      9,
      0.125,
      0.025
     ]
    ],
    "target": 8,
    "ballInHand": true,
    "pocket": [
     0.5,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "placement",
      "points": [
       [
        0.375,
        0.75
       ],
       [
        0.625,
        0.75
       ],
       [
        0.625,
        0.975
       ],
       [
        0.375,
        0.975
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.25
       ],
       [
        0.5,
        0.018
       ]
      ]
     }
    ]
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "882": {
  "copy": {
   "title": "Draw off a full hit into the near wedge",
   "what": "Pocket the 8 and draw the cue ball into the shaded wedge for the 9.",
   "how": "Use the left and right starts. Take five tries per side. Score a point for each ball you pocket.",
   "why": "Reliable draw is useful because the cue ball can return along the line you sighted before impact.",
   "focus": "Watch where the cue ball changes from a pause at contact into reverse motion. If it keeps rolling forward, the draw is gone.",
   "hint": "Shorten the starting distance until the cue ball clearly returns. Then move it back again without changing the desired finish."
  },
  "variants": [
   {
    "label": "Left draw",
    "balls": [
     [
      0,
      0.375,
      0.75
     ],
     [
      8,
      0.25,
      0.5
     ],
     [
      9,
      0.125,
      0.975
     ]
    ],
    "target": 8,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.2,
        0.975
       ],
       [
        0.201,
        0.928
       ],
       [
        0.45,
        0.625
       ],
       [
        0.488,
        0.8
       ],
       [
        0.499,
        0.974
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.25,
        0.5
       ],
       [
        0.01,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Right draw",
    "balls": [
     [
      0,
      0.625,
      0.75
     ],
     [
      8,
      0.75,
      0.5
     ],
     [
      9,
      0.875,
      0.975
     ]
    ],
    "target": 8,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.8,
        0.975
       ],
       [
        0.7989999999999999,
        0.928
       ],
       [
        0.55,
        0.625
       ],
       [
        0.512,
        0.8
       ],
       [
        0.501,
        0.974
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.75,
        0.5
       ],
       [
        0.99,
        0.02
       ]
      ]
     }
    ]
   }
  ],
  "profile": "stroke",
  "rotation": false
 },
 "883": {
  "copy": {
   "title": "Follow the 8 to open the corner 9",
   "what": "Roll through the 8 and into the shaded wedge for the 9.",
   "how": "Play one attempt at each of five approach distances from either side. Score one point per pot, up to 20.",
   "why": "Follow must survive arrival at the 8 to carry the cue ball into the next pocket line. A successful pot on its own doesn’t tell you that.",
   "focus": "Compare the cue-ball finish from the nearest and farthest start. The object-ball line stays the same.",
   "hint": "Start with an easy distance and use the wedge as a speed reference. If the cue ball turns short from farther away, check whether it was rolling on arrival."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.375,
      0.6225
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9375,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.992,
        0.138
       ],
       [
        0.885,
        0.12
       ],
       [
        0.815,
        0.145
       ],
       [
        0.76,
        0.202
       ],
       [
        0.92,
        0.65
       ],
       [
        0.945,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.99,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.3125,
      0.6825
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9375,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.992,
        0.138
       ],
       [
        0.885,
        0.12
       ],
       [
        0.815,
        0.145
       ],
       [
        0.76,
        0.202
       ],
       [
        0.92,
        0.65
       ],
       [
        0.945,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.99,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.25,
      0.7425
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9375,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.992,
        0.138
       ],
       [
        0.885,
        0.12
       ],
       [
        0.815,
        0.145
       ],
       [
        0.76,
        0.202
       ],
       [
        0.92,
        0.65
       ],
       [
        0.945,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.99,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.1875,
      0.8025
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9375,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.992,
        0.138
       ],
       [
        0.885,
        0.12
       ],
       [
        0.815,
        0.145
       ],
       [
        0.76,
        0.202
       ],
       [
        0.92,
        0.65
       ],
       [
        0.945,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.99,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.125,
      0.8625
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.9375,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     1,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.992,
        0.138
       ],
       [
        0.885,
        0.12
       ],
       [
        0.815,
        0.145
       ],
       [
        0.76,
        0.202
       ],
       [
        0.92,
        0.65
       ],
       [
        0.945,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.99,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.625,
      0.6225
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0625,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.008,
        0.138
       ],
       [
        0.115,
        0.12
       ],
       [
        0.185,
        0.145
       ],
       [
        0.24,
        0.202
       ],
       [
        0.08,
        0.65
       ],
       [
        0.055,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.01,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.6875,
      0.6825
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0625,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.008,
        0.138
       ],
       [
        0.115,
        0.12
       ],
       [
        0.185,
        0.145
       ],
       [
        0.24,
        0.202
       ],
       [
        0.08,
        0.65
       ],
       [
        0.055,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.01,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.75,
      0.7425
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0625,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.008,
        0.138
       ],
       [
        0.115,
        0.12
       ],
       [
        0.185,
        0.145
       ],
       [
        0.24,
        0.202
       ],
       [
        0.08,
        0.65
       ],
       [
        0.055,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.01,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.8125,
      0.8025
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0625,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.008,
        0.138
       ],
       [
        0.115,
        0.12
       ],
       [
        0.185,
        0.145
       ],
       [
        0.24,
        0.202
       ],
       [
        0.08,
        0.65
       ],
       [
        0.055,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.01,
        0.02
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.875,
      0.8625
     ],
     [
      8,
      0.5,
      0.5
     ],
     [
      9,
      0.0625,
      0.625
     ]
    ],
    "target": 8,
    "pocket": [
     0,
     0
    ],
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.008,
        0.138
       ],
       [
        0.115,
        0.12
       ],
       [
        0.185,
        0.145
       ],
       [
        0.24,
        0.202
       ],
       [
        0.08,
        0.65
       ],
       [
        0.055,
        0.635
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.5,
        0.5
       ],
       [
        0.01,
        0.02
       ]
      ]
     }
    ]
   }
  ],
  "profile": "stroke",
  "rotation": false
 },
 "885": {
  "copy": {
   "title": "Bank the 8 and kill the cue ball",
   "what": "Bank the 8 to the near side pocket, then play the 9 from the short leave.",
   "how": "Play the five left starts and the five right starts. Count a point per pot. Make the bank and the second ball as separate strokes.",
   "why": "A stop shot takes excess cue-ball travel out of the leave, but you still must send the 8 through a tight bank line.",
   "focus": "Watch how much the cue ball moves after contact, even when the bank goes in.",
   "hint": "Check the first cushion point for the object ball. Once the bank line is close, adjust the vertical tip to shorten the leave."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.27375,
      0.875
     ],
     [
      8,
      0.375,
      0.125
     ],
     [
      9,
      0.25,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.3875,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.325,
        0.124
       ],
       [
        0.489,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.437,
        0.429
       ],
       [
        0.308,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.375,
        0.125
       ],
       [
        0.3875,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.3875,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.29,
      0.75
     ],
     [
      8,
      0.375,
      0.125
     ],
     [
      9,
      0.25,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.3875,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.325,
        0.124
       ],
       [
        0.489,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.437,
        0.429
       ],
       [
        0.308,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.375,
        0.125
       ],
       [
        0.3875,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.3875,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.3075,
      0.625
     ],
     [
      8,
      0.375,
      0.125
     ],
     [
      9,
      0.25,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.3875,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.325,
        0.124
       ],
       [
        0.489,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.437,
        0.429
       ],
       [
        0.308,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.375,
        0.125
       ],
       [
        0.3875,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.3875,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.325,
      0.5
     ],
     [
      8,
      0.375,
      0.125
     ],
     [
      9,
      0.25,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.3875,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.325,
        0.124
       ],
       [
        0.489,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.437,
        0.429
       ],
       [
        0.308,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.375,
        0.125
       ],
       [
        0.3875,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.3875,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.34125,
      0.375
     ],
     [
      8,
      0.375,
      0.125
     ],
     [
      9,
      0.25,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.3875,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.325,
        0.124
       ],
       [
        0.489,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.437,
        0.429
       ],
       [
        0.308,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.375,
        0.125
       ],
       [
        0.3875,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.3875,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.65875,
      0.375
     ],
     [
      8,
      0.625,
      0.125
     ],
     [
      9,
      0.75,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.6125,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.675,
        0.124
       ],
       [
        0.511,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.563,
        0.429
       ],
       [
        0.692,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.625,
        0.125
       ],
       [
        0.6125,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.6125,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.675,
      0.5
     ],
     [
      8,
      0.625,
      0.125
     ],
     [
      9,
      0.75,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.6125,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.675,
        0.124
       ],
       [
        0.511,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.563,
        0.429
       ],
       [
        0.692,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.625,
        0.125
       ],
       [
        0.6125,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.6125,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.6925,
      0.625
     ],
     [
      8,
      0.625,
      0.125
     ],
     [
      9,
      0.75,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.6125,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.675,
        0.124
       ],
       [
        0.511,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.563,
        0.429
       ],
       [
        0.692,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.625,
        0.125
       ],
       [
        0.6125,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.6125,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.71,
      0.75
     ],
     [
      8,
      0.625,
      0.125
     ],
     [
      9,
      0.75,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.6125,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.675,
        0.124
       ],
       [
        0.511,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.563,
        0.429
       ],
       [
        0.692,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.625,
        0.125
       ],
       [
        0.6125,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.6125,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.72625,
      0.875
     ],
     [
      8,
      0.625,
      0.125
     ],
     [
      9,
      0.75,
      0.125
     ]
    ],
    "target": 8,
    "bank": [
     0.6125,
     0.026
    ],
    "routeBall": "object",
    "guides": [
     {
      "shape": "zone",
      "role": "leave",
      "points": [
       [
        0.675,
        0.124
       ],
       [
        0.511,
        0.022
       ],
       [
        0.5,
        0.14
       ],
       [
        0.563,
        0.429
       ],
       [
        0.692,
        0.226
       ]
      ]
     },
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.625,
        0.125
       ],
       [
        0.6125,
        0.026
       ],
       [
        0.5,
        0.975
       ]
      ]
     },
     {
      "shape": "circle",
      "role": "rail",
      "points": [
       [
        0.6125,
        0.026
       ]
      ],
      "radius": 0.011
     }
    ]
   }
  ],
  "profile": "rail",
  "rotation": false
 },
 "886": {
  "copy": {
   "title": "Carom off the 8 to make the 9",
   "what": "Strike the 8 first and send the cue ball into the 9 at the far corner.",
   "how": "Take five attempts on the left and five on the right. Keep the first contact on the 8, then use follow, stun or draw as the starting angle needs.",
   "why": "The ball you’re aiming at first is not the ball you want to pocket. The 8-ball hit must create a playable cue-ball line to the 9.",
   "focus": "Look for where the cue ball’s route first diverges from the 9. Don’t judge the shot by what the 8 does afterward.",
   "hint": "Start from a position that gives a simple direct carom. Compare the rail-first examples only after you can repeat that contact."
  },
  "variants": [
   {
    "label": "Shot 1",
    "balls": [
     [
      0,
      0.25,
      0.5
     ],
     [
      8,
      0.25,
      0.25
     ],
     [
      9,
      0.025,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.025,
        0.05
       ],
       [
        0.005,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 2",
    "balls": [
     [
      0,
      0.125,
      0.75
     ],
     [
      8,
      0.25,
      0.25
     ],
     [
      9,
      0.025,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.025,
        0.05
       ],
       [
        0.005,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 3",
    "balls": [
     [
      0,
      0.25,
      0.75
     ],
     [
      8,
      0.25,
      0.25
     ],
     [
      9,
      0.025,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.025,
        0.05
       ],
       [
        0.005,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 4",
    "balls": [
     [
      0,
      0.25,
      0.95
     ],
     [
      8,
      0.25,
      0.25
     ],
     [
      9,
      0.025,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.025,
        0.05
       ],
       [
        0.005,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 5",
    "balls": [
     [
      0,
      0.375,
      0.75
     ],
     [
      8,
      0.25,
      0.25
     ],
     [
      9,
      0.025,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.025,
        0.05
       ],
       [
        0.005,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 6",
    "balls": [
     [
      0,
      0.75,
      0.5
     ],
     [
      8,
      0.75,
      0.25
     ],
     [
      9,
      0.975,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.975,
        0.05
       ],
       [
        0.995,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 7",
    "balls": [
     [
      0,
      0.625,
      0.75
     ],
     [
      8,
      0.75,
      0.25
     ],
     [
      9,
      0.975,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.975,
        0.05
       ],
       [
        0.995,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 8",
    "balls": [
     [
      0,
      0.75,
      0.75
     ],
     [
      8,
      0.75,
      0.25
     ],
     [
      9,
      0.975,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.975,
        0.05
       ],
       [
        0.995,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 9",
    "balls": [
     [
      0,
      0.875,
      0.75
     ],
     [
      8,
      0.75,
      0.25
     ],
     [
      9,
      0.975,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.975,
        0.05
       ],
       [
        0.995,
        0.015
       ]
      ]
     }
    ]
   },
   {
    "label": "Shot 10",
    "balls": [
     [
      0,
      0.75,
      0.95
     ],
     [
      8,
      0.75,
      0.25
     ],
     [
      9,
      0.975,
      0.05
     ]
    ],
    "target": 8,
    "guides": [
     {
      "shape": "arrow",
      "role": "target",
      "points": [
       [
        0.975,
        0.05
       ],
       [
        0.995,
        0.015
       ]
      ]
     }
    ]
   }
  ],
  "profile": "cluster",
  "rotation": false
 },
 "888": {
  "copy": {
   "title": "Find five different leaves for the 9",
   "what": "Clear the 7 and 8 before the 9. Repeat with the 9 in each of five positions.",
   "how": "Take one try from each layout. Score one point per pot, up to 15. Plan for an open next cut between straight and a half-ball hit.",
   "why": "Changing only the last ball lets you see why the same first shot does not always give the best second shot.",
   "focus": "On the 8, name which side of the new 9-to-pocket line you need to finish on.",
   "hint": "Start with the toughest 9 position. Pick a pocket for it, then decide the angle that the 7 needs to leave on the 8."
  },
  "variants": [
   {
    "label": "9-ball position 1",
    "balls": [
     [
      0,
      0.375,
      0.25
     ],
     [
      7,
      0.25,
      0.5
     ],
     [
      8,
      0.0625,
      0.25
     ],
     [
      9,
      0.5,
      0.125
     ]
    ]
   },
   {
    "label": "9-ball position 2",
    "balls": [
     [
      0,
      0.375,
      0.25
     ],
     [
      7,
      0.25,
      0.5
     ],
     [
      8,
      0.0625,
      0.25
     ],
     [
      9,
      0.875,
      0.125
     ]
    ]
   },
   {
    "label": "9-ball position 3",
    "balls": [
     [
      0,
      0.375,
      0.25
     ],
     [
      7,
      0.25,
      0.5
     ],
     [
      8,
      0.0625,
      0.25
     ],
     [
      9,
      0.5,
      0.875
     ]
    ]
   },
   {
    "label": "9-ball position 4",
    "balls": [
     [
      0,
      0.375,
      0.25
     ],
     [
      7,
      0.25,
      0.5
     ],
     [
      8,
      0.0625,
      0.25
     ],
     [
      9,
      0.875,
      0.875
     ]
    ]
   },
   {
    "label": "9-ball position 5",
    "balls": [
     [
      0,
      0.375,
      0.25
     ],
     [
      7,
      0.25,
      0.5
     ],
     [
      8,
      0.0625,
      0.25
     ],
     [
      9,
      0.9375,
      0.5
     ]
    ]
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "909": {
  "copy": {
   "title": "Run four balls to one corner",
   "what": "Clear the 6 through the 9 in rotation, using the same corner for all four pots.",
   "how": "Take five runs, alternating sides each run. Count a point per pot to the designated corner, up to 20.",
   "why": "Having only one pocket forces you to preserve a useful approach. The next angle matters more than the shortest path.",
   "focus": "On the 7, check whether the cue ball keeps enough room to reach the 8 without crossing the 9’s route.",
   "hint": "Trace the 9 to the called corner, then place an imaginary cue ball for the 8-to-9 leave. Work back to the 6."
  },
  "variants": [
   {
    "label": "Left to the top corner",
    "balls": [
     [
      0,
      0.25,
      0.75
     ],
     [
      6,
      0.125,
      0.5
     ],
     [
      7,
      0.1875,
      0.5
     ],
     [
      8,
      0.25,
      0.375
     ],
     [
      9,
      0.25,
      0.25
     ]
    ],
    "requiredPocket": [
     0,
     0
    ]
   },
   {
    "label": "Right to the bottom corner",
    "balls": [
     [
      0,
      0.75,
      0.25
     ],
     [
      6,
      0.875,
      0.5
     ],
     [
      7,
      0.8125,
      0.5
     ],
     [
      8,
      0.75,
      0.625
     ],
     [
      9,
      0.75,
      0.75
     ]
    ],
    "requiredPocket": [
     1,
     1
    ]
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "918": {
  "copy": {
   "title": "Run the cross from the 5",
   "what": "Clear the 5 through the 9 without losing a playable shot on the next ball.",
   "how": "Pocket the 5 through the 9 in rotation. Run the layout four times and mark one point per pot, up to 20.",
   "why": "At the middle of the cross several balls are close, but the wrong approach makes them block each other.",
   "focus": "Check your cue-ball line to the 7 before taking the 6. The 9 occupies the middle of the cross.",
   "hint": "Put the cue ball on your ideal leave for the 7 and look back toward the 6. Choose your first two shots to reach that side."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.29,
      0.64
     ],
     [
      5,
      0.375,
      0.5
     ],
     [
      6,
      0.625,
      0.5
     ],
     [
      7,
      0.5,
      0.25
     ],
     [
      8,
      0.5,
      0.75
     ],
     [
      9,
      0.5,
      0.5
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "923": {
  "copy": {
   "title": "Link two small-area groups",
   "what": "Clear the 4 through the 9 without losing a playable shot on the next ball.",
   "how": "Play the 4 through the 9 in order. Start each of four runs with ball in hand. Count one point per ball for up to 24 points.",
   "why": "The three balls on each short end are easy to reach until the 6-to-7 transition forces you across the table.",
   "focus": "Watch whether the 5 leaves a cue-ball approach to the 6 that can send you toward the far end.",
   "hint": "Start from the 7’s most open side. Work backward to the line from the 6 that gives you room to change ends."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.23,
      0.74
     ],
     [
      4,
      0.125,
      0.875
     ],
     [
      5,
      0.0625,
      0.5
     ],
     [
      6,
      0.125,
      0.125
     ],
     [
      7,
      0.875,
      0.125
     ],
     [
      8,
      0.9375,
      0.5
     ],
     [
      9,
      0.875,
      0.875
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "924": {
  "copy": {
   "title": "Run six balls from one line",
   "what": "Clear the 4 through the 9 without losing a playable shot on the next ball.",
   "how": "Play the 4 through the 9 in order, starting with ball in hand. Take four runs. One point per ball gives a maximum of 24.",
   "why": "Collinear object balls punish cue-ball leaves that drift onto the line: the next ball may mask the one after it.",
   "focus": "Notice the cue-ball distance from the middle line. The next direct pot should not require shooting along the row.",
   "hint": "Choose an opening pocket that lets the cue ball stay to one side of the row. Switch sides only for a specific next shot."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.08,
      0.65
     ],
     [
      4,
      0.125,
      0.5
     ],
     [
      5,
      0.25,
      0.5
     ],
     [
      6,
      0.375,
      0.5
     ],
     [
      7,
      0.625,
      0.5
     ],
     [
      8,
      0.75,
      0.5
     ],
     [
      9,
      0.875,
      0.5
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "937": {
  "copy": {
   "title": "Connect both squares in rotation",
   "what": "Clear the 3 through the 9 without losing a playable shot on the next ball.",
   "how": "Start at the marked cue-ball position. Run the 3 through the 9 in order three times. Score one point for each ball, up to 21.",
   "why": "The pattern repeatedly sends you between rows. Opening a route to the next row matters more than staying close to this ball.",
   "focus": "On the 5, check whether your leave brings you to the outside of the 6 rather than into the middle of both rows.",
   "hint": "Set your eyes on the 6 and 7 first. Pick a path from the 5 that reaches a side of the 6 without traveling through the next object ball."
  },
  "variants": [
   {
    "label": "Marked start",
    "balls": [
     [
      0,
      0.625,
      0.75
     ],
     [
      3,
      0.125,
      0.25
     ],
     [
      4,
      0.125,
      0.75
     ],
     [
      5,
      0.375,
      0.25
     ],
     [
      6,
      0.375,
      0.75
     ],
     [
      7,
      0.625,
      0.25
     ],
     [
      8,
      0.875,
      0.75
     ],
     [
      9,
      0.875,
      0.25
     ]
    ]
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "941": {
  "copy": {
   "title": "Run seven balls across three areas",
   "what": "Clear the 3 through the 9 without losing a playable shot on the next ball.",
   "how": "Place the cue ball in hand. Run the 3 through the 9 in order three times. Count one point per pot, up to 21.",
   "why": "The 3–5 are in the middle and the 6–7 and 8–9 are at opposite ends. Two good transitions matter more than seven easy-looking pots.",
   "focus": "Judge the 5-to-6 and 7-to-8 leaves separately. Watch which side of the next pocket line the cue ball finishes on.",
   "hint": "Plan the 8 and 9 first, then work back to the side of the 7 that can send the cue ball toward them."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.435,
      0.49
     ],
     [
      3,
      0.4375,
      0.25
     ],
     [
      4,
      0.5,
      0.275
     ],
     [
      5,
      0.5625,
      0.25
     ],
     [
      6,
      0.875,
      0.875
     ],
     [
      7,
      0.9375,
      0.75
     ],
     [
      8,
      0.125,
      0.875
     ],
     [
      9,
      0.0625,
      0.75
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "942": {
  "copy": {
   "title": "Climb the tower in rotation",
   "what": "Clear the 3 through the 9 without losing a playable shot on the next ball.",
   "how": "Place the cue ball in hand. Play the 3 through the 9 in order three times. Count one point per ball for a maximum of 21.",
   "why": "The first four balls sit near one end in two close rows. A useful leave there is often short, but the last three need more travel.",
   "focus": "Check your angle for the 6 before leaving the left end. A straight-in pot can force you to manufacture position for the 7.",
   "hint": "Pick which pocket you want for the 7, then find a cue-ball route from the 6 that arrives on the playable side of that line."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.3,
      0.7
     ],
     [
      3,
      0.0625,
      0.875
     ],
     [
      4,
      0.0625,
      0.125
     ],
     [
      5,
      0.125,
      0.75
     ],
     [
      6,
      0.125,
      0.25
     ],
     [
      7,
      0.4375,
      0.625
     ],
     [
      8,
      0.4375,
      0.375
     ],
     [
      9,
      0.75,
      0.5
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": true
 },
 "947": {
  "copy": {
   "title": "Run the V from the 2",
   "what": "Clear the 2 through the 9 without losing a playable shot on the next ball.",
   "how": "With ball in hand, run the 2 through the 9 in order. Repeat three times. Count one point per pot, up to 24.",
   "why": "The angle of the next pocket line changes as you work up and back down the V. A single speed or spin cannot carry the whole pattern.",
   "focus": "On the 5-to-6 transition, check whether the cue ball has crossed far enough to see a useful side of the 6.",
   "hint": "Choose how to bridge the gap at the top of the V before the opening shot. On each end, favor a short route that preserves an angle."
  },
  "variants": [
   {
    "label": "Ball in hand",
    "balls": [
     [
      0,
      0.395,
      0.61
     ],
     [
      2,
      0.4375,
      0.875
     ],
     [
      3,
      0.3125,
      0.625
     ],
     [
      4,
      0.1875,
      0.375
     ],
     [
      5,
      0.0625,
      0.125
     ],
     [
      6,
      0.9375,
      0.125
     ],
     [
      7,
      0.8125,
      0.375
     ],
     [
      8,
      0.6875,
      0.625
     ],
     [
      9,
      0.5625,
      0.875
     ]
    ],
    "ballInHand": true
   }
  ],
  "profile": "pattern",
  "rotation": true
 }
};
if(typeof module==='object'&&module.exports)module.exports=recovered;else root.BilliardsDrillRecovery=recovered;
})(typeof window!=='undefined'?window:globalThis);
