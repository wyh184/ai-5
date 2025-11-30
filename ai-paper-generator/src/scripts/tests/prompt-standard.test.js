;(function(){
  try {
    const promptsLoaded = !!window.__PROMPTS__;
    const load = async()=>{ if (!promptsLoaded) { await fetch('/api/prompts').then(r=>r.json()).then(j=>window.__PROMPTS__=j).catch(()=>{}); } };
    load().then(()=>{
      const sceneMap = (window.__PROMPTS__||{}).scene_map||{};
      const analysisTabs = sceneMap.analysis_tabs||{};
      const sceneKey = analysisTabs['research-background'];
      const { sys, user } = (window.__buildScenarioMessage||function(){ return { sys:'', user:'' }; })(sceneKey, {
        title:'测试标题', author:'作者甲', year:'2024', journal:'测试期刊', doi:'10.1234/test', keywords:['A','B'], abstract:'摘要内容', fullText:'全文截断...'
      });
      const okSys = typeof sys==='string' && sys.includes('身份') || sys.length>0;
      const okUser = typeof user==='string' && user.includes('文献标题') && user.includes('关键词');
      console.info('[test] prompt-standard:', { okSys, okUser });
    });
  } catch(e) { console.error('[test] prompt-standard error:', e); }
})();
