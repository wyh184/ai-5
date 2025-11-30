;(function(){
  try {
    const resultTabs = document.querySelectorAll('.results-tabs .tab-btn');
    const bgBtn = Array.from(resultTabs).find(b=>b.getAttribute('data-tab')==='research-background');
    const mBtn = Array.from(resultTabs).find(b=>b.getAttribute('data-tab')==='research-methods');
    const cBtn = Array.from(resultTabs).find(b=>b.getAttribute('data-tab')==='comprehensive-report');
    const basicBtn = Array.from(resultTabs).find(b=>b.getAttribute('data-tab')==='basic-info');
    if (bgBtn && mBtn && cBtn && basicBtn) {
      bgBtn.click();
      setTimeout(()=>{ mBtn.click(); }, 300);
      setTimeout(()=>{ cBtn.click(); }, 600);
      setTimeout(()=>{
        const comp = document.getElementById('tab-comprehensive-report');
        console.info('[test] tabs-output-consistency:', { compText: comp && comp.textContent?.slice(0,120) });
      }, 1200);
    }
  } catch(e) { console.error('[test] tabs-output-consistency error:', e); }
})();
