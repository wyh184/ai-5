;(function(){
  try {
    const btn = document.getElementById('choose-docs'); if (!btn) return;
    btn.click();
    setTimeout(()=>{
      const docsList = document.getElementById('docs-list');
      const checks = docsList ? docsList.querySelectorAll('.doc-check') : [];
      if (checks[0]) { checks[0].checked = true; checks[0].dispatchEvent(new Event('change')); }
      if (checks[1]) { checks[1].checked = true; checks[1].dispatchEvent(new Event('change')); }
      setTimeout(()=>{
        const list = document.getElementById('selected-list');
        const rm = list && list.querySelector('.remove-doc'); if (rm) rm.click();
        console.info('[test] selection-remove:', { count: (document.getElementById('selected-count')||{}).textContent });
        const close = document.getElementById('choose-docs-close'); if (close) close.click();
      }, 300);
    }, 200);
  } catch(e) { console.error('[test] selection-remove error:', e); }
})();
