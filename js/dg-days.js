// ================================================================
//  DG ATHLETE v3 — STATION-PAIRED 2-A-DAYS
//  Morning: cardio  OR  rope/bag + agility×abs pairs + DG work
//  Evening: strength in supersets/tri-sets + yoga
//
//  Pairing rules (home gym: 1 barbell, 1 of each DB/KB weight):
//   • ONE barbell setup per session — rack days and landmine days never mix,
//     so the bar is never stripped/moved mid-session.
//   • Each group lives at one station (or two side by side) and never needs
//     the same piece of equipment twice at once.
//   • Agility drills pair with an ab exercise — the abs are the "rest".
//   • One checkbox per group.
//   • Squats and deadlifts never share a day (Tue = squat, Thu = deadlift).
//     The main lift runs across two groups: top sets, then back-off sets.
//   • Every lift group is tagged with a style:
//       strength   — heavy, low-rep main lifts
//       growth     — higher-rep hypertrophy for tone / fat loss
//       functional — whole-body moves (swings, get-ups, landmine, carries)
//   • Cardio days (Mon/Wed/Fri + easy Sun ride) alternate with agility days
//     (Tue/Thu/Sat, which also open with rope + bag conditioning).
//
//  Format: day.sessions[] → {label,time,setup,groups[]}
//          group → {title,color,rest,kind?,timer?,items[{name,equip,dose}]}
//  Requires engine.js (P, progSets, getBlock, blockWeek, ...).
// ================================================================

function buildDays(w){
  const blk=getBlock(w), bw=blockWeek(w), p2=isPhase2(w), dl=DELOAD_WEEKS.has(w);

  // ── dose helpers ──
  const main=(s,r,note)=>P(s,r,note,bw,blk,p2,dl);                        // block-aware main lift
  const acc=(s,r,note)=>`${progSets(s,bw,blk,p2,dl)}×${r}${note?` (${note})`:''}`; // accessory / drill
  const secs=(s,sec,note)=>acc(s,`${sec}s`,note);
  // Fixed set count (no weekly add) — used for back-off groups so a main lift
  // split across two groups doesn't double its weekly progression.
  const fixed=(s,r,note)=>`${dl?Math.max(1,s-1):s}×${r}${note?` (${note})`:''}`;
  const ex=(name,equip,dose)=>({name,equip,dose});

  // ── shared sessions ──
  const bikeMorning={label:'MORNING', time:'~30 MIN', groups:[
    {title:'Bike', color:'cardio', kind:'Cardio', timer:false, items:[
      ex('Peloton — Zone 2 Steady Ride','Peloton', dl?'20 min easy':'25–30 min'),
      ex('Speed Jump Rope — cool-down','Speed rope','3 min'),
    ]},
  ]};
  const ropeBag={title:'Rope + Bag', color:'cardio', rest:'No rest — switch on the buzzer', items:[
    ex('Heavy Jump Rope — power intervals','Heavy rope', acc(3,'2 min')),
    ex('Punching Bag — speed combos + footwork','Bag + gloves', acc(3,'2 min')),
  ]};
  const yoga=(focus)=>({title:'Yoga', color:'yoga', kind:'Recovery', timer:false, items:[
    ex(`Peloton Yoga/Stretch — ${focus}`,'Mat','20 min'),
  ]});

  return {
    monday:{
      name:'MONDAY', tag:'Bike | Upper Strength', tagClass:'tag-upper',
      sessions:[
        bikeMorning,
        {label:'EVENING', time:'~45 MIN + YOGA',
         setup:'Barbell in the rack at bench height, flat bench inside. Rings hung. Incline bench + DBs + cable rope beside the rack.',
         groups:[
          {title:'Rack', color:'lift', style:'strength', rest:'Rest 90s after each round', items:[
            ex('Bench Press','Barbell · Rack · Bench', main(4,5)),
            ex('Weighted Pull-ups','Pull-up bar · Plate belt', main(4,5,'add weight ea. set')),
          ]},
          {title:'Bench + DBs', color:'lift', style:'growth', rest:'Rest 60s after each round', items:[
            ex('Single-Arm DB Push Press','Dumbbell', acc(3,8,'per side')),
            ex('Chest-Supported Incline DB Row','Dumbbells · Incline bench', acc(3,10)),
          ]},
          {title:'Rings + DBs', color:'lift', style:'growth', rest:'Rest 60s after each round', items:[
            ex('Ring Dips','Olympic rings', acc(3,8)),
            ex('DB Lateral Raise','Light dumbbells', acc(3,12,'strict')),
          ]},
          {title:'Cable rope', color:'lift', style:'growth', rest:'Same rope + pulley — just move the pin', items:[
            ex('Rope Pushdown','Cable machine · Rope', acc(3,12)),
            ex('Rope Face Pull','Cable machine · Rope', acc(3,15,'squeeze rear delts')),
          ]},
          yoga('Full Body Recovery'),
        ]},
      ]
    },

    tuesday:{
      name:'TUESDAY', tag:'Agility × Abs | Squat Strength', tagClass:'tag-lower',
      sessions:[
        {label:'MORNING', time:'~40 MIN',
         setup:'Ladder + 3 cones in one lane. Mat, ab roller and balance board at the end of the lane. Long band anchored to the rack. Handle band on the disc anchor.',
         groups:[
          ropeBag,
          {title:'Ladder × Core', color:'agility', rest:'Walk back = rest', items:[
            ex('In-In-Out-Out Ladder','Agility ladder', acc(3,'2 passes','fast feet')),
            ex('Ab Roller — Extended Range','Ab roller · Mat', acc(3,10,'slow return')),
          ]},
          {title:'Ladder × Anti-rotation', color:'agility', rest:'Rest 45s after each round', items:[
            ex('Lateral Shuffle Through Ladder','Agility ladder', acc(3,'2 passes','each way')),
            ex('Pallof Press','Long loop band · Rack', acc(3,12,'per side')),
          ]},
          {title:'Cones × Balance', color:'agility', rest:'Rest 60s after each round', items:[
            ex('5-10-5 Shuttle Sprint','Cones', acc(3,1,'max effort')),
            ex('Balance Board Plank Hold','Balance board', secs(3,40)),
            ex('Dead Bug','Mat', acc(3,8,'per side')),
          ]},
          {title:'DG band station', color:'dg', rest:'Rest 45s after each round', items:[
            ex('Coil Drill — Handle Band','Resistance handle band', acc(3,10,'per side')),
            ex('Snap Drill — Handle Band','Resistance handle band', acc(3,8,'per side')),
            ex('X-Step Footwork','Cones (same lane)', acc(3,'4 reps','plant → hips → reach-back')),
          ]},
        ]},
        {label:'EVENING', time:'~45 MIN + YOGA',
         setup:'SQUAT DAY — no deadlifts. Barbell in the rack at Zercher height all session. Ham curl / leg ext machine, bench + DBs and slant board beside the rack.',
         groups:[
          {title:'Squat × Machine', color:'lift', style:'strength', rest:'Rest 2–3 min after each round', items:[
            ex('Zercher Squat — top sets','Barbell · Rack · Bumpers', main(3,5)),
            ex('Hamstring Curl — 3s lowering','Ham curl machine', acc(3,8)),
          ]},
          {title:'Squat back-off × Hang', color:'lift', style:'strength', rest:'Same bar — drop ~20% and go', items:[
            ex('Zercher Squat — back-off sets','Barbell · Rack', fixed(2,6,'~80% of top set')),
            ex('Dead Hang — spine decompression','Pull-up bar on rack', fixed(2,'30s')),
          ]},
          {title:'Bench + Machine', color:'lift', style:'growth', rest:'Rest 60s after each round', items:[
            ex('Bulgarian Split Squat','Dumbbells · Bench', acc(3,10,'per leg')),
            ex('Leg Extension','Leg ext machine', acc(3,12)),
          ]},
          {title:'DBs + Slant board', color:'lift', style:'growth', rest:'Rest 45s after each round', items:[
            ex('DB Reverse Lunge','Dumbbells', acc(3,10,'per leg')),
            ex('Slant Board Calf Raise — slow','Slant board · DB', acc(3,15)),
          ]},
          yoga('Lower Body Recovery'),
        ]},
      ]
    },

    wednesday:{
      name:'WEDNESDAY', tag:'Bike | Upper Growth', tagClass:'tag-upper',
      sessions:[
        bikeMorning,
        {label:'EVENING', time:'~45 MIN + YOGA',
         setup:'Barbell in the LANDMINE today (no rack lifts). Bench at 30°. Rings at hip height. Curl bar + cable rope.',
         groups:[
          {title:'Bench + Rings', color:'lift', style:'growth', rest:'Rest 75s after each round', items:[
            ex('Incline DB Press','Dumbbells · Bench 30°', acc(4,10)),
            ex('Ring Row — feet elevated','Olympic rings · Bench', acc(4,10)),
          ]},
          {title:'Landmine', color:'lift', style:'functional', rest:'Same plates for both — rest 60s', items:[
            ex('Landmine Rotational Press','Landmine', acc(3,10,'per side')),
            ex('Landmine Meadows Row','Landmine', acc(3,10,'per side')),
          ]},
          {title:'Rings + DBs', color:'lift', style:'growth', rest:'Rest 60s after each round', items:[
            ex('Ring Dips','Olympic rings (same height)', acc(3,12)),
            ex('DB Lateral Raise','Light dumbbells', acc(3,15)),
          ]},
          {title:'Arms', color:'lift', style:'growth', rest:'Rest 45s after each round', items:[
            ex('Curl Bar Bicep Curl','Curl bar', acc(3,12,'slow lowering')),
            ex('Rope Overhead Tricep Extension','Cable machine · Rope', acc(3,15)),
          ]},
          yoga('Full Body Recovery'),
        ]},
      ]
    },

    thursday:{
      name:'THURSDAY', tag:'Agility × Abs | Deadlift Strength', tagClass:'tag-lower',
      sessions:[
        {label:'MORNING', time:'~40 MIN',
         setup:'Plyo box + mini hurdles in one lane by the pull-up bar. Rope anchor + mat next to it. Net + TechDisc set up.',
         groups:[
          ropeBag,
          {title:'Box × Hanging core', color:'agility', rest:'Rest 60s after each round', items:[
            ex('Broad Jump to Box','Plyo box', acc(3,3,'stick the landing')),
            ex('Hanging Knee Raise','Pull-up bar', acc(3,10,'no swing')),
          ]},
          {title:'Hurdles × Anchor', color:'agility', rest:'Rest 45s after each round', items:[
            ex('Mini Hurdle Lateral Hops','Mini hurdles', acc(3,10,'per side')),
            ex('Rope-Anchored Leg Raise','Rope anchor · Mat', acc(3,12)),
          ]},
          {title:'Hurdles × Anchor', color:'agility', rest:'Rest 45s after each round', items:[
            ex('Mini Hurdle High Knees','Mini hurdles', acc(3,'2 passes','drive knees')),
            ex('Rope-Anchored Sit-up','Rope anchor · Mat', acc(3,12,'fast up, slow down')),
          ]},
          {title:'DG net station', color:'dg', kind:'Station', timer:false, rest:'Throw at 60–70% effort', items:[
            ex('Lag Drills — TechDisc feedback','TechDisc','5 min'),
            ex('Form Throws into Net','Net · Trainer disc','10 min'),
          ]},
        ]},
        {label:'EVENING', time:'~45 MIN + YOGA',
         setup:'DEADLIFT DAY — no squats. Barbell on the floor with bumpers all session. Plyo box, ham curl / leg ext machine, yoga ball and ankle bands nearby.',
         groups:[
          {title:'Deadlift × Bands', color:'lift', style:'strength', rest:'Rest 2–3 min after each round', items:[
            ex('Conventional Deadlift — top sets','Barbell · Bumpers', main(3,5)),
            ex('Ankle Band Walks — glute activation','Small loop band', acc(3,'20 steps','fwd / lateral / back')),
          ]},
          {title:'Deadlift back-off × Machine', color:'lift', style:'strength', rest:'Same bar — strip ~20% and go', items:[
            ex('Conventional Deadlift — back-off sets','Barbell · Bumpers', fixed(2,6,'~80% of top set')),
            ex('Leg Extension','Leg ext machine', fixed(2,12)),
          ]},
          {title:'Box × Machine', color:'lift', style:'growth', rest:'Rest 60s after each round', items:[
            ex('DB Step-Up','Dumbbells · Plyo box', acc(3,10,'per leg')),
            ex('Hamstring Curl','Ham curl machine', acc(3,12,'slow lowering')),
          ]},
          {title:'Yoga ball + Slant board', color:'lift', style:'growth', rest:'Rest 45s after each round', items:[
            ex('Yoga Ball Hamstring Curl','Yoga ball · Mat', acc(3,12)),
            ex('Slant Board Single-Leg Calf Raise','Slant board', acc(3,12,'per leg')),
          ]},
          yoga('Full Body Recovery'),
        ]},
      ]
    },

    friday:{
      name:'FRIDAY', tag:'Bike | Functional', tagClass:'tag-explosive',
      sessions:[
        bikeMorning,
        {label:'EVENING', time:'~40 MIN + YOGA',
         setup:'Barbell in the LANDMINE. Two KBs out (heavy for swings, light for get-ups). Battle rope anchored.',
         groups:[
          {title:'Kettlebells', color:'lift', style:'functional', rest:'Rest 60s after each round', items:[
            ex('Kettlebell Swing','Heavy KB', acc(3,15,'explosive hips')),
            ex('Turkish Get-up','Light KB', acc(3,3,'per side, slow')),
          ]},
          {title:'Landmine', color:'lift', style:'functional', rest:'Same plates for all three — rest 60s', items:[
            ex('Landmine 180 Rotation','Landmine', acc(3,10,'per side')),
            ex('Landmine Step-Through — hip drive','Landmine', acc(3,8,'per side')),
            ex('Landmine Single-Arm Row','Landmine', acc(3,12,'per side')),
          ]},
          {title:'KB + Battle rope', color:'lift', style:'functional', rest:'Rest 60s after each round', items:[
            ex('Kettlebell Goblet Squat to Press','Heavy KB', acc(3,10)),
            ex('Battle Rope Alternating Waves','Battle rope', secs(3,30)),
          ]},
          yoga('Full Body Recovery'),
        ]},
      ]
    },

    saturday:{
      name:'SATURDAY', tag:'Agility × Abs | Functional Power', tagClass:'tag-explosive',
      sessions:[
        {label:'MORNING', time:'~40 MIN',
         setup:'Slant board, slam ball and yoga ball in one corner. Mini band. Net + discs. Handle band.',
         groups:[
          ropeBag,
          {title:'Slant board × Slam ball', color:'agility', rest:'Rest 45s after each round', items:[
            ex('Slant Board Side-to-Side Hops','Slant board', acc(3,10,'quick feet')),
            ex('Slam Ball Rotational Slam','Slam ball', acc(3,8,'per side')),
          ]},
          {title:'Slant board × Yoga ball', color:'agility', rest:'Rest 45s after each round', items:[
            ex('Slant Board Single-Leg Hold','Slant board', secs(3,30,'per leg, eyes closed')),
            ex('Yoga Ball Crunch','Yoga ball', acc(3,15)),
          ]},
          {title:'Slant board × Slam ball', color:'agility', rest:'Rest 45s after each round', items:[
            ex('Slant Board Lateral Band Walk','Slant board · Mini band', acc(3,12,'per direction')),
            ex('Slam Ball Overhead Slam','Slam ball', acc(3,12)),
          ]},
          {title:'DG throws', color:'dg', kind:'Station', rest:'Rest as needed', timer:false, items:[
            ex('Full Throws into Net — various discs','Net · Discs','10 min @ 70–80%'),
            ex('X-Step with Handle Band Resistance','Handle band', acc(3,8,'per side')),
          ]},
        ]},
        {label:'EVENING', time:'~40 MIN + YOGA',
         setup:'Barbell in the LANDMINE. Plyo box. Heavy KBs for swings and carries. Battle rope.',
         groups:[
          {title:'Power', color:'lift', style:'functional', rest:'Rest 90s — quality jumps only', items:[
            ex('Box Jump — max height','Plyo box', acc(4,5,'step down')),
            ex('Kettlebell Clean & Press','Kettlebell', acc(4,6,'per side')),
          ]},
          {title:'Landmine + Carry', color:'lift', style:'functional', rest:'Rest 60s after each round', items:[
            ex('Landmine Rotational Press — explosive','Landmine', acc(3,8,'per side')),
            ex('Landmine Single-Arm Row','Landmine', acc(3,10,'per side')),
            ex('KB Farmer Carry — heavy','2 KBs', acc(3,'40 yd')),
          ]},
          {title:'Finisher', color:'lift', style:'functional', kind:'Station', items:[
            ex('Battle Rope Alternating Waves','Battle rope', secs(3,30,'full power')),
          ]},
          yoga('Full Body Recovery'),
        ]},
      ]
    },

    sunday:{
      name:'SUNDAY', tag:'Recovery + Grip/Hang', tagClass:'tag-recovery',
      sessions:[
        {label:'MORNING', time:'~25 MIN', groups:[
          {title:'Bike', color:'cardio', kind:'Cardio', timer:false, items:[
            ex('Peloton — Easy Recovery Ride','Peloton', dl?'20 min easy':'25 min Zone 2'),
          ]},
        ]},
        {label:'EVENING', time:'~35 MIN + YOGA',
         setup:'Everything at the pull-up bar: hang board, rings, mace and forearm roller within reach.',
         groups:[
          {title:'Pull + Mace', color:'grip', rest:'Rest 60s after each round', items:[
            ex('Weighted Pull-up — light','Pull-up bar · Plate belt', acc(3,8,'grip focus')),
            ex('Mace 360 + Grave Digger','Mace bell', acc(3,8,'per direction')),
          ]},
          {title:'Rings + Hang', color:'grip', rest:'Rest 60s after each round', items:[
            ex('Ring Row — feet elevated','Olympic rings', acc(3,12)),
            ex('Dead Hang','Pull-up bar', acc(3,'max hold','log seconds')),
          ]},
          {title:'Grip finisher', color:'grip', rest:'Rest 60s after each round', items:[
            ex('Hang Board — crimp / open hand','Hang board', `3×${15+bw*5}s`),
            ex('Forearm Roller','Loaded dog leash roller', '3× full up + down'),
          ]},
          yoga('Full Body Recovery'),
        ]},
      ]
    },
  };
}

function weekProgNote(w){
  const bw=blockWeek(w), blk=getBlock(w), p2=isPhase2(w), dl=DELOAD_WEEKS.has(w);
  if(dl) return{title:'🟡 DELOAD WEEK — Mandatory Recovery',body:'Sets drop by 2 and main lifts use ~60% weight. Keep the pairings the same, just move easier. No PRs, no grinding.'};
  const bNotes={A:'BLOCK A FOCUS: Control every rep. Learn the station setups. Record starting weights — everything progresses from here.',B:'BLOCK B FOCUS: Bar speed is the goal. Move weight fast. DG work focuses on whip and lag.',C:'BLOCK C FOCUS: Load the bar. Main lifts drop reps and add weight — PRs this block.',D:'BLOCK D FOCUS: Everything becomes athletic. Higher intent, DG throws at 70–80%. Grip strength at peak.'};
  const wNotes=['','WEEK 1 OF BLOCK — Set the baseline and log every weight.','WEEK 2 OF BLOCK — +1 round on every group.','WEEK 3 OF BLOCK — Peak volume (+2 rounds). Go after PRs.',''];
  return{title:`📈 ${p2?'PHASE 2 — ':''}BLOCK ${blk} — WEEK ${bw}/4`,body:`${wNotes[bw]||''} ${bNotes[blk]} Run each lettered group at one station: A1 → A2 (→ A3), repeat for the listed rounds, then move on. On squat/deadlift days the main lift continues into the next group as back-off sets.`};
}
