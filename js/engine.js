// ================================================================
//  ENGINE — pure computation, no DOM
//  Loaded first so per-athlete day files can use P(), CT(), etc.
// ================================================================

const DELOAD_WEEKS = new Set([4,8,12,16,20,24,28,32]);

function blockWeek(w){ const wk=w>16?w-16:w; return((wk-1)%4)+1; }
function getBlock(w){ const wk=w>16?w-16:w; if(wk<=4)return'A';if(wk<=8)return'B';if(wk<=12)return'C';return'D'; }
function isPhase2(w){ return w>16; }

// ── SCHEDULE ──
// Describes a program's calendar so the app never hard-codes week counts.
// Default is the 32-week / 2-phase / 4-block layout above.
function makeSchedule(opts){
  const o=opts||{};
  const totalWeeks=o.totalWeeks||32;
  const weeksPerPhase=totalWeeks/2;
  const deload=new Set(o.deloadWeeks||DELOAD_WEEKS);
  const block=o.block||getBlock;
  const bWeek=o.blockWeek||blockWeek;
  return {
    totalWeeks, weeksPerPhase,
    isDeload: w=>deload.has(w),
    block, blockWeek: bWeek,
    isPhase2: w=>w>weeksPerPhase,
    phaseOf:  w=>w>weeksPerPhase?1:0,
    phaseStart: p=>p===0?1:weeksPerPhase+1,
    phaseEnd:   p=>p===0?weeksPerPhase:totalWeeks,
  };
}

// ── PROGRESSIVE OVERLOAD ENGINE ──
// bw=block week 1-4, blk=A/B/C/D, p2=bool, dl=deload

// Set count for a given week — shared by P() and any timed/accessory dose.
function progSets(baseSets, bw, blk, p2, dl){
  if(dl) return Math.max(2,baseSets-2);
  let s=baseSets;
  if(bw===2) s=baseSets+1;
  if(bw===3) s=baseSets+2;
  if(blk==='C') s=Math.max(3,baseSets+1);
  if(p2&&bw===3) s=s+1;
  return s;
}

function P(baseSets, baseReps, note, bw, blk, p2, dl){
  if(dl) return `${progSets(baseSets,bw,blk,p2,dl)}×${baseReps} @ 60%`;
  let r=baseReps, tag='';
  if(blk==='B') tag=' — bar speed';
  if(blk==='C'){ r=Math.max(2,baseReps-2); tag=' — heavy'; }
  if(blk==='D') tag=' — game speed';
  const noteStr=note?` (${note})`:'';
  return `${progSets(baseSets,bw,blk,p2,dl)}×${r}${tag}${noteStr}`;
}

function CT(base, bw, blk, p2, dl){
  if(dl) return `${base} min easy`;
  let t=base;
  if(bw>=2) t+=5;
  if(bw===3) t+=5;
  if(p2) t+=5;
  if(t>55) t=55;
  return `${t} min`;
}
