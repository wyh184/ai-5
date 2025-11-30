;(function(){
  try {
    const btn = document.getElementById('choose-docs');
    if (!btn) return;
    btn.click();
    setTimeout(()=>{
      const docsList = document.getElementById('docs-list');
      const first = docsList && docsList.querySelector('.doc-check');
      if (first) { first.checked = true; first.dispatchEvent(new Event('change')); }
      setTimeout(()=>{
        const count = document.getElementById('selected-count');
        const list = document.getElementById('selected-list');
        console.info('[test] selection-panel:', { count: count && count.textContent, listItems: list && list.children.length });
        const clear = document.getElementById('clear-selected'); if (clear) clear.click();
      }, 300);
      const close = document.getElementById('choose-docs-close'); if (close) close.click();
    }, 200);
  } catch(e) { console.error('[test] selection-panel error:', e); }
})();
