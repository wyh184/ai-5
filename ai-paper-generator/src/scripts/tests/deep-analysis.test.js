;(function(){
  function clickTab(key){ const btn = document.querySelector(`.results-tabs .tab-btn[data-tab="${key}"]`); if (btn) btn.click(); }
  function visibleContentOf(key){ const el = document.getElementById(`tab-${key}`); return el ? (el.textContent||'').trim() : ''; }
  function pickFirstDoc(){ const checks = document.querySelectorAll('.doc-check'); if (checks.length) { checks[0].checked = true; checks[0].dispatchEvent(new Event('change', { bubbles:true })); } }
  function run(){
    const chooseBtn = document.getElementById('choose-docs');
    if (chooseBtn) { chooseBtn.click(); setTimeout(()=>{ pickFirstDoc(); const close = document.getElementById('choose-docs-close'); if (close) close.click(); }, 200); }
    setTimeout(()=>{ clickTab('research-background'); }, 600);
    setTimeout(()=>{ console.info('[test] research-background length=', visibleContentOf('research-background').length); }, 2500);
    setTimeout(()=>{ clickTab('research-methods'); }, 2800);
    setTimeout(()=>{ console.info('[test] research-methods length=', visibleContentOf('research-methods').length); }, 4800);
    setTimeout(()=>{ clickTab('comprehensive-report'); }, 5200);
    setTimeout(()=>{ console.info('[test] comprehensive-report length=', visibleContentOf('comprehensive-report').length); }, 7200);
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(run, 300);
  else document.addEventListener('DOMContentLoaded', ()=>setTimeout(run, 300));
})();
