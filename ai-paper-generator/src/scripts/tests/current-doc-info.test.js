;(function(){
  try {
    const btn = document.getElementById('choose-docs');
    if (!btn) return;
    btn.click();
    setTimeout(()=>{
      const docsList = document.getElementById('docs-list');
      const checks = docsList ? docsList.querySelectorAll('.doc-check') : [];
      if (checks[0]) { checks[0].checked = true; checks[0].dispatchEvent(new Event('change')); }
      setTimeout(()=>{
        const panel = document.getElementById('current-doc-info');
        console.info('[test] current-doc-info:', panel && panel.textContent);
      }, 300);
      const close = document.getElementById('choose-docs-close'); if (close) close.click();
    }, 200);
  } catch(e) { console.error('[test] current-doc-info error:', e); }
})();
