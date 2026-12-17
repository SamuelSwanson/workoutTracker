// ================================================================
//  SHELL — builds the page chrome every program shares
//  (header, phase tabs, week grid, legend, content area, toast, modal)
//  so a program page only has to supply its config.
//
//  cfg: { title, subtitle, schedule, legend:[[colorVar,label],...],
//         phases?:[label,label] }
// ================================================================

function renderShell(cfg, activePhase){
  const e=UI.esc, sch=cfg.schedule;
  const phases=cfg.phases||[0,1].map(p=>`PHASE ${p+1} — WKS ${sch.phaseStart(p)}–${sch.phaseEnd(p)}`);
  const legend=(cfg.legend||[]).map(([color,label])=>
    `<div class="leg-item"><div class="leg-dot" style="background:var(--${e(color)})"></div>${e(label)}</div>`).join('');

  document.body.insertAdjacentHTML('afterbegin',`
<header>
  <div class="header-left">
    <a class="back-link" href="index.html">← HOME</a>
    <div class="logo">${e(cfg.title)}<span>${e(cfg.subtitle||'')}</span></div>
  </div>
  <div class="header-stats">
    <div class="stat-pill"><span class="dot"></span><span id="weeksDone">0</span>&nbsp;/ ${sch.totalWeeks} WEEKS</div>
    <div class="stat-pill"><span class="dot r"></span><span id="daysDone">0</span>&nbsp;DAYS LOGGED</div>
  </div>
</header>
<nav class="phase-nav">
  ${phases.map((label,p)=>`<button class="phase-tab${p===activePhase?' active':''}" data-phase="${p}">${e(label)}</button>`).join('')}
</nav>
<div class="week-grid-wrap">
  <div class="section-label">SELECT WEEK — dashed border = deload week</div>
  <div class="week-grid" id="weekGrid"></div>
</div>
<div class="legend">${legend}</div>
<main class="content-area" id="contentArea"></main>
<div class="toast" id="toast"></div>
<div class="modal-overlay" id="infoModal">
  <div class="modal-box">
    <button class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
    <div class="modal-ex-name" id="modalName"></div>
    <div class="modal-ex-sets" id="modalSets"></div>
    <a class="modal-yt-link" id="modalYT" target="_blank" rel="noopener noreferrer">▶ SEARCH YOUTUBE — HOW TO DO THIS</a>
  </div>
</div>`);
}
