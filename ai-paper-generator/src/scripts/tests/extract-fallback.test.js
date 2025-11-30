;(function(){
  try {
    const sample = '作者：张三\n摘要：本研究探讨深度学习在医学影像中的应用。关键词：深度学习，医学影像，分类\n发表于：2023年';
    fetch('/api/extract', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ text: sample }) })
      .then(r=>r.json()).then(j=>{
        console.info('[test] extract-fallback:', j && j.data);
      }).catch(e=>console.error('[test] extract-fallback error:', e));
  } catch(e) { console.error('[test] extract-fallback error:', e); }
})();
