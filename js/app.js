// ================================================================
//  APP — state, rendering and event wiring shared by every program
//  Requires (in order): engine.js, <program>-days.js, components.js,
//  shell.js, app.js, timer.js — then init({...}) from the page.
//  The days file defines buildDays(w) and weekProgNote(w) globals.
// ================================================================

let _cfg = {};
let currentPhase=0, currentWeek=1;
let _exInfo={}, _timerSets={};

const BLOCK_INFO={A:{label:'BLOCK A',sub:'Control & Foundation'},B:{label:'BLOCK B',sub:'Strength & Power'},C:{label:'BLOCK C',sub:'Strength Heavy'},D:{label:'BLOCK D',sub:'Integration & Peak'}};
const BLOCK_CLS={A:'',B:'b',C:'c',D:'d'};

function getBlockLabel(w){
  const sch=_cfg.schedule, isDL=sch.isDeload(w), b=sch.block(w), p2=sch.isPhase2(w);
  return{
    label:(p2?'P2 ':'')+(isDL?'DELOAD':BLOCK_INFO[b].label),
    sub:isDL?'Recovery — 60% volume, no PR attempts':BLOCK_INFO[b].sub+(p2?' — Phase 2 Elevated':''),
    cls:isDL?'deload':BLOCK_CLS[b], isDeload:isDL
  };
}

// ── STATE ──────────────────────────────────────────────────────
function getState(){ try{return JSON.parse(localStorage.getItem(_cfg.storageKey)||'{}')}catch(e){return{}} }
function saveState(s){ localStorage.setItem(_cfg.storageKey,JSON.stringify(s)) }
function weekData(s,w){ const k=`week_${w}`; if(!s[k]||typeof s[k]!=='object')s[k]={}; return s[k]; }
function saveWeekState(){ localStorage.setItem(_cfg.storageKey+'_week',JSON.stringify({phase:currentPhase,week:currentWeek})) }
function restoreWeekState(){
  try{const w=JSON.parse(localStorage.getItem(_cfg.storageKey+'_week')||'{}');if(w.week!==undefined)currentWeek=w.week;}catch(e){}
  const total=_cfg.schedule.totalWeeks;
  if(!Number.isInteger(currentWeek)||currentWeek<1||currentWeek>total) currentWeek=1;
  currentPhase=_cfg.schedule.phaseOf(currentWeek); // phase always follows the week
}

// Days logged = day_done_* flags that are actually true (unmarking stores false).
function daysLogged(wData){ return Object.keys(wData).filter(k=>k.startsWith('day_done_')&&wData[k]===true).length; }

// Workout (non-rest) days per week — buildDays is deterministic, so cache it.
const _workoutDayCache={};
function workoutDays(w){
  if(_workoutDayCache[w]===undefined){
    const days=buildDays(w);
    _workoutDayCache[w]=Object.keys(days).filter(k=>!days[k].isRest).length||1;
  }
  return _workoutDayCache[w];
}

function weekQuality(logged,total){
  const pct=logged/total;
  if(pct>=0.8) return 'Perfect';
  if(pct>=0.5) return 'Good';
  return 'Low';
}

// ── RENDER GRID ────────────────────────────────────────────────
function renderGrid(){
  const sch=_cfg.schedule, state=getState(), grid=document.getElementById('weekGrid');
  grid.innerHTML='';
  for(let w=sch.phaseStart(currentPhase);w<=sch.phaseEnd(currentPhase);w++){
    const wData=state[`week_${w}`]||{}, logged=daysLogged(wData), total=workoutDays(w);
    const completed=logged>=total, deload=sch.isDeload(w);
    const btn=document.createElement('button');
    btn.className='week-btn'+(currentWeek===w?' active':'')+(completed?' completed':'')+(deload?' deload':'');
    btn.dataset.week=w;
    btn.innerHTML=`<div class="wnum">W${w}</div><div class="wlabel">${deload?'DL':sch.block(w)+sch.blockWeek(w)}</div><div class="prog-bar" style="width:${Math.min(100,Math.round(logged/total*100))}%"></div><div class="check">✓</div>`;
    grid.appendChild(btn);
  }
  let wDone=0,dDone=0;
  for(let i=1;i<=sch.totalWeeks;i++){
    const n=daysLogged(state[`week_${i}`]||{});
    dDone+=n; if(n>=workoutDays(i)) wDone++;
  }
  document.getElementById('weeksDone').textContent=wDone;
  document.getElementById('daysDone').textContent=dDone;
}

// ── RENDER DAY BODIES ──────────────────────────────────────────

// Grouped format: one checkbox per group. Letters run A, B, C… across the day.
function renderGroupedBody(w,dayKey,day,wData){
  const grpStates=wData[`grp_${dayKey}`]||{};
  let letter=0, done=0, total=0;
  const html=day.sessions.map((session,si)=>{
    const groupsHtml=session.groups.map((group,gi)=>{
      const L=String.fromCharCode(65+letter++), groupId=`${si}_${gi}`, isDone=grpStates[groupId]===true;
      total++; if(isDone) done++;
      const itemInfoKeys=group.items.map((ex,i)=>{
        const k=`${w}_${dayKey}_${groupId}_${i}`; _exInfo[k]={name:ex.name,sets:ex.dose}; return k;
      });
      let timerKey=null;
      if(window._timerLoaded&&group.timer!==false){
        timerKey=`${w}_${dayKey}_${groupId}`;
        _timerSets[timerKey]={names:group.items.map(ex=>UI.shortName(ex.name)),rounds:UI.setsFromDose(group.items[0].dose)};
      }
      return UI.groupCard(group,{letter:L,done:isDone,dayKey,groupId,timerKey,itemInfoKeys});
    }).join('');
    return UI.sessionBlock(session,groupsHtml);
  }).join('');
  return {html, progress:{done,total}};
}

function renderLegacyBody(w,dayKey,day,wData){
  const exStates=wData[`ex_${dayKey}`]||{};
  const liftNames=[];
  const html=Object.keys(day.segments).map(segKey=>{
    const seg=day.segments[segKey];
    const infoKeys=seg.items.map((ex,i)=>{
      const k=`${w}_${dayKey}_${segKey}_${i}`; _exInfo[k]={name:ex.name,sets:ex.sets}; return k;
    });
    let timerKey=null;
    if(seg.color==='lift'&&window._timerLoaded){
      timerKey=`${w}_${dayKey}_${segKey}`;
      const names=seg.items.map(ex=>UI.shortName(ex.name));
      _timerSets[timerKey]={names}; liftNames.push(...names);
    }
    return UI.legacySegment(seg,{dayKey,segKey,exStates,infoKeys,timerKey});
  }).join('');
  let dayTimerKey=null;
  if(liftNames.length&&!day.isRest){ dayTimerKey=`${w}_${dayKey}_day`; _timerSets[dayTimerKey]={names:liftNames}; }
  return {html, dayTimerKey, progress:null};
}

// ── RENDER WEEK ────────────────────────────────────────────────
function renderWeek(){
  _exInfo={}; _timerSets={};
  const w=currentWeek, bl=getBlockLabel(w), days=buildDays(w);
  const state=getState(), wData=state[`week_${w}`]||{}, pn=weekProgNote(w);
  const total=workoutDays(w), logged=daysLogged(wData), quality=weekQuality(logged,total);
  const progressColor=quality==='Perfect'?'var(--accent2)':quality==='Good'?'var(--accent)':'var(--yellow)';

  const cards=Object.keys(days).map(dayKey=>{
    const day=days[dayKey];
    const body=day.sessions?renderGroupedBody(w,dayKey,day,wData):renderLegacyBody(w,dayKey,day,wData);
    return UI.dayCard(day,{dayKey,done:wData[`day_done_${dayKey}`]===true,bodyHtml:body.html,dayTimerKey:body.dayTimerKey,progress:body.progress});
  }).join('');

  const content=document.getElementById('contentArea');
  content.innerHTML=`
    <div class="week-header">
      <div class="week-title">WEEK <span>${w}</span></div>
      <div class="week-meta"><div class="block-badge ${bl.cls}">${bl.label}</div><div class="week-focus">${bl.sub}</div></div>
    </div>
    <div class="quality-summary">Weekly Quality: <strong>${quality}</strong> (${logged}/${total} workouts complete)</div>
    <div class="weekly-progress-bar" aria-label="Weekly progress"><div class="weekly-progress-fill" style="width:${Math.min(100,Math.round(logged/total*100))}%;background:${progressColor}"></div></div>
    <div class="prog-banner ${bl.isDeload?'deload-banner':''}"><strong>${UI.esc(pn.title)}</strong>${UI.esc(pn.body)}</div>
    <div class="days-grid">${cards}</div>
    <div class="notes-area">
      <div class="notes-label">Week Notes / PRs / Weights / How You Felt</div>
      <textarea class="notes-input" id="weekNotes" placeholder="e.g. Squats: 185×5. Session felt strong. HR avg 142 on bike..."></textarea>
      <div class="io-row"><button class="io-btn" data-action="export">↓ EXPORT PROGRESS</button><button class="io-btn imp" data-action="import">↑ IMPORT PROGRESS</button></div>
    </div>`;

  // Textarea values are set via .value (never innerHTML) so notes can't inject markup.
  document.getElementById('weekNotes').value=wData.notes||'';
  content.querySelectorAll('.day-notes-input').forEach(el=>{ el.value=wData[`day_notes_${el.dataset.day}`]||''; });
}

function rerender(){ renderGrid(); renderWeek(); }

// ── ACTIONS ────────────────────────────────────────────────────
function toggleFlag(path){
  // Flip a boolean nested under the current week, e.g. ['grp_monday','0_1'].
  const s=getState(), wd=weekData(s,currentWeek);
  let obj=wd;
  for(let i=0;i<path.length-1;i++){ if(!obj[path[i]]||typeof obj[path[i]]!=='object')obj[path[i]]={}; obj=obj[path[i]]; }
  const key=path[path.length-1], now=obj[key]!==true;
  obj[key]=now; saveState(s);
  return now;
}

function toggleGroup(btn){
  const now=toggleFlag([`grp_${btn.dataset.day}`,btn.dataset.group]);
  btn.classList.toggle('done',now); btn.textContent=now?'✓':''; btn.setAttribute('aria-pressed',now);
  btn.closest('.group').classList.toggle('done',now);
  updateDayProgress(btn.dataset.day);
}

function updateDayProgress(dayKey){
  const card=document.querySelector(`.day-card[data-day="${CSS.escape(dayKey)}"]`); if(!card)return;
  const el=card.querySelector('.day-progress'); if(!el)return;
  const groups=card.querySelectorAll('.grp-check');
  const done=card.querySelectorAll('.grp-check.done').length;
  el.textContent=`${done}/${groups.length}`;
  // Every group checked → offer to log the day.
  if(done===groups.length&&groups.length){
    const btn=card.querySelector('.day-complete-btn');
    if(btn&&!btn.classList.contains('done')) showToast('All groups done — tap MARK DAY COMPLETE to log it');
  }
}

function toggleEx(btn){
  const exId=`${btn.dataset.day}_${btn.dataset.seg}_${btn.dataset.idx}`;
  const now=toggleFlag([`ex_${btn.dataset.day}`,exId]);
  btn.classList.toggle('done',now); btn.textContent=now?'✓':''; btn.setAttribute('aria-pressed',now);
}

function toggleDay(btn){
  const now=toggleFlag([`day_done_${btn.dataset.day}`]);
  showToast(now?'🏆 Day logged!':'Day unmarked');
  rerender();
}

function setPhase(p){
  currentPhase=p; currentWeek=_cfg.schedule.phaseStart(p);
  saveWeekState();
  document.querySelectorAll('.phase-tab').forEach(t=>t.classList.toggle('active',Number(t.dataset.phase)===p));
  rerender();
}

function setWeek(w){ currentWeek=w; saveWeekState(); rerender(); }

let _toastTimer=null;
function showToast(msg){
  const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show');
  clearTimeout(_toastTimer); _toastTimer=setTimeout(()=>t.classList.remove('show'),2200);
}

// ── INFO MODAL ─────────────────────────────────────────────────
function openInfoModal(key){
  const ex=_exInfo[key]; if(!ex)return;
  document.getElementById('modalName').textContent=ex.name;
  document.getElementById('modalSets').textContent=ex.sets;
  document.getElementById('modalYT').href='https://www.youtube.com/results?search_query='+encodeURIComponent('how to '+UI.shortName(ex.name)+' exercise');
  document.getElementById('infoModal').classList.add('open');
}
function closeModal(){ document.getElementById('infoModal').classList.remove('open'); }

function openTimerFor(key){
  const t=_timerSets[key]; if(!t||!window.openTimerModal)return;
  openTimerModal(t.names,{rounds:t.rounds});
}

// ── IMPORT / EXPORT ────────────────────────────────────────────
function exportProgress(){
  const data=localStorage.getItem(_cfg.storageKey)||'{}';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  a.download=_cfg.exportFilename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  showToast('Progress exported!');
}
function importProgress(){
  const input=document.createElement('input');
  input.type='file'; input.accept='.json,application/json';
  input.onchange=e=>{
    const file=e.target.files[0]; if(!file)return;
    const reader=new FileReader();
    reader.onload=ev=>{
      try{
        const parsed=JSON.parse(ev.target.result);
        if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)) throw new Error('not an object');
        localStorage.setItem(_cfg.storageKey,JSON.stringify(parsed));
        rerender(); showToast('Progress imported!');
      }catch(err){ showToast('Invalid file — import failed'); }
    };
    reader.readAsText(file);
  };
  input.click();
}

// ── EVENT WIRING (delegated — no inline onclick) ───────────────
function wireEvents(){
  document.addEventListener('click',e=>{
    const phaseTab=e.target.closest('.phase-tab');
    if(phaseTab){ setPhase(Number(phaseTab.dataset.phase)); return; }
    const weekBtn=e.target.closest('.week-btn');
    if(weekBtn){ setWeek(Number(weekBtn.dataset.week)); return; }
    if(e.target.id==='infoModal'){ closeModal(); return; }

    const el=e.target.closest('[data-action]'); if(!el)return;
    switch(el.dataset.action){
      case 'group': toggleGroup(el); break;
      case 'ex': toggleEx(el); break;
      case 'day': toggleDay(el); break;
      case 'info': openInfoModal(el.dataset.key); break;
      case 'timer': openTimerFor(el.dataset.key); break;
      case 'close-modal': closeModal(); break;
      case 'export': exportProgress(); break;
      case 'import': importProgress(); break;
    }
  });
  document.addEventListener('input',e=>{
    const el=e.target;
    if(el.id==='weekNotes'){ const s=getState(); weekData(s,currentWeek).notes=el.value; saveState(s); }
    else if(el.classList.contains('day-notes-input')){ const s=getState(); weekData(s,currentWeek)[`day_notes_${el.dataset.day}`]=el.value; saveState(s); }
  });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape')closeModal(); });
}

// ── INIT ───────────────────────────────────────────────────────
// cfg: { storageKey, exportFilename, title, subtitle, legend, phases?, schedule? }
function init(cfg){
  _cfg=Object.assign({},cfg,{schedule:cfg.schedule||makeSchedule()});
  restoreWeekState();
  renderShell(_cfg,currentPhase);
  if(window.tmMountHeaderButton) tmMountHeaderButton();
  wireEvents();
  rerender();
}
