;(function(){
  try {
    const tab = document.getElementById('tab-basic-info');
    const sample = {
      it: { title: 'A&B <C>', fileName:'file.pdf' },
      d: { authors: ['张三','李四','王五'], year: '2024', abstract: '摘要', keywords: ['X','Y'] },
      ok: true
    };
    const html = `<div class="card"><div class="card-header"><span>${window.escapeHtml?window.escapeHtml(sample.it.title):sample.it.title}</span></div><div class="card-content"><div style="color:var(--text-light); font-size:12px; margin-bottom:8px;">${(sample.d.authors||[]).join(', ')} · ${sample.d.year||''}</div></div></div>`;
    if (tab) tab.innerHTML = html;
    console.info('[test] authors-year-format:', { text: tab && tab.textContent });
  } catch(e) { console.error('[test] authors-year-format error:', e); }
})();
