// ================================================================
//  COMPONENTS — small HTML-string builders shared by every program.
//  No state, no storage: app.js passes in what to show and wires up
//  clicks through data-action attributes (one delegated listener).
//
//  Two day formats are supported:
//   • GROUPED (new)  day.sessions[] → session.groups[] → group.items[]
//                    one checkbox per group (superset / tri-set / station)
//   • LEGACY         day.segments{} → segment.items[] (checkbox per exercise)
// ================================================================

const UI = (function(){

  // Escape anything that goes into innerHTML.
  function esc(v){
    return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // data-* attribute string from an object
  function data(obj){
    return Object.keys(obj).map(k=>`data-${k}="${esc(obj[k])}"`).join(' ');
  }

  // Name before an em dash, e.g. "Bench Press — Barbell" → "Bench Press"
  function shortName(name){ return String(name).split('—')[0].trim(); }

  // Leading set count of a dose string ("4×5 — heavy" → 4), or null.
  function setsFromDose(dose){
    const m=/^(\d+)\s*×/.exec(String(dose||''));
    return m?parseInt(m[1],10):null;
  }

  function kindLabel(group){
    if(group.kind) return group.kind;
    const n=group.items.length;
    return n===1?'Station':n===2?'Superset':n===3?'Tri-set':'Circuit';
  }

  function infoBtn(key){
    return `<button class="ex-info-btn" ${data({action:'info',key})} aria-label="How to do this exercise">?</button>`;
  }

  function timerBtn(key, cls){
    return `<button class="${cls}" ${data({action:'timer',key})} title="Open interval timer for these exercises">⏱</button>`;
  }

  // ── GROUPED FORMAT ──────────────────────────────────────────

  // One exercise inside a group. code = "A1", "B2"...
  function groupItem(ex, code, infoKey){
    const equip=ex.equip?`<span class="ex-equip">${esc(ex.equip)}</span>`:'';
    return `<li>
      <span class="item-code">${esc(code)}</span>
      <span class="ex-name">${esc(ex.name)}${equip}</span>
      <span class="ex-sets">${esc(ex.dose)}</span>
      ${infoBtn(infoKey)}
    </li>`;
  }

  // A superset / tri-set / station card with ONE checkbox.
  // opts: {letter, done, dayKey, groupId, timerKey, itemInfoKeys[]}
  function groupCard(group, opts){
    const kind=kindLabel(group);
    // Supersets alternate between items each round. A group with an explicit
    // kind (Cardio, Station, Recovery) runs its items once, in order.
    const n=group.items.length, codes=group.items.map((_,i)=>opts.letter+(i+1)).join(' → ');
    const flow=n<2?'':group.kind?`In order ${codes}`:`Alternate ${codes}`;
    const meta=[flow, group.rest].filter(Boolean).join(' · ');
    const items=group.items.map((ex,i)=>groupItem(ex,opts.letter+(i+1),opts.itemInfoKeys[i])).join('');
    return `<div class="group g-${esc(group.color||'lift')}${opts.done?' done':''}">
      <div class="group-head">
        <button class="grp-check${opts.done?' done':''}" ${data({action:'group',day:opts.dayKey,group:opts.groupId})} aria-pressed="${opts.done}" aria-label="Mark group ${esc(opts.letter)} complete">${opts.done?'✓':''}</button>
        <div class="group-title-wrap">
          <div class="group-title"><span class="group-letter">${esc(opts.letter)}</span>${esc(kind)}${group.title?` · ${esc(group.title)}`:''}${group.style?`<span class="style-chip s-${esc(group.style)}">${esc(group.style)}</span>`:''}</div>
          ${meta?`<div class="group-meta">${esc(meta)}</div>`:''}
        </div>
        ${opts.timerKey?timerBtn(opts.timerKey,'grp-timer'):''}
      </div>
      <ol class="group-items">${items}</ol>
    </div>`;
  }

  function sessionBlock(session, groupsHtml){
    const setup=session.setup?`<div class="session-setup"><span>SETUP</span>${esc(session.setup)}</div>`:'';
    return `<div class="session">
      <div class="session-head"><span class="session-label">${esc(session.label)}</span>${session.time?`<span class="session-time">${esc(session.time)}</span>`:''}</div>
      ${setup}
      ${groupsHtml}
    </div>`;
  }

  // ── LEGACY FORMAT ───────────────────────────────────────────

  // opts: {week, dayKey, segKey, exStates, infoKeys[], timerKey}
  function legacySegment(seg, opts){
    const items=seg.items.map((ex,i)=>{
      const exId=`${opts.dayKey}_${opts.segKey}_${i}`, done=opts.exStates[exId]===true;
      return `<li>
        <button class="ex-check${done?' done':''}" ${data({action:'ex',day:opts.dayKey,seg:opts.segKey,idx:i})} aria-pressed="${done}">${done?'✓':''}</button>
        <span class="ex-name">${esc(ex.name)}</span>
        <span class="ex-sets">${esc(ex.sets)}</span>
        ${infoBtn(opts.infoKeys[i])}
      </li>`;
    }).join('');
    const timer=opts.timerKey?`<button class="seg-timer-btn" ${data({action:'timer',key:opts.timerKey})}>⏱ TIMER</button>`:'';
    return `<div class="segment"><div class="seg-label"><div class="seg-dot ${esc(seg.color)}"></div>${esc(seg.label)}${timer}</div><ul class="exercise-list">${items}</ul></div>`;
  }

  // ── DAY CARD SHELL ──────────────────────────────────────────

  // opts: {dayKey, done, bodyHtml, dayTimerKey, progress:{done,total}|null}
  function dayCard(day, opts){
    const prog=opts.progress&&opts.progress.total
      ? `<div class="day-progress">${opts.progress.done}/${opts.progress.total}</div>`:'';
    const timer=opts.dayTimerKey?timerBtn(opts.dayTimerKey,'day-timer-btn'):'';
    return `<div class="day-card${day.isRest?' rest':''}" ${data({day:opts.dayKey})}>
      <div class="day-header">
        <div class="day-name">${esc(day.name)}</div>
        <div class="day-header-right"><div class="day-tag ${esc(day.tagClass||'')}">${esc(day.tag||'')}</div>${prog}${timer}</div>
      </div>
      <div class="day-body">
        ${opts.bodyHtml}
        <div class="day-notes-wrap"><div class="day-notes-label">Day Notes</div><textarea class="day-notes-input" ${data({day:opts.dayKey})} placeholder="How did it go? Weights, reps, how you felt..."></textarea></div>
        <button class="day-complete-btn${opts.done?' done':''}" ${data({action:'day',day:opts.dayKey})}>${opts.done?'✓ DAY COMPLETE':'MARK DAY COMPLETE'}</button>
      </div>
    </div>`;
  }

  return { esc, data, shortName, setsFromDose, groupCard, sessionBlock, legacySegment, dayCard };
})();
