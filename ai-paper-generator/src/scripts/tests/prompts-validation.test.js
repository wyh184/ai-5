;(function(){
  try {
    const sceneMap = (window.__PROMPTS__||{}).scene_map||{};
    const analysisTabs = sceneMap.analysis_tabs||{};
    const tabs = ['basic-info','research-background','research-methods','comprehensive-report'];
    tabs.forEach(k=>{
      const key = analysisTabs[k];
      const m = (window.__buildScenarioMessage||function(){return{sys:'',user:''};})(key, { title:'T', author:'A', year:'2023', journal:'J', doi:'D', keywords:['k'], abstract:'S', fullText:'F' });
      const okNoMarkdown = !/```|^\s*[-*•]|^\s*#/.test(m.user);
      const okHasTitle = /文献标题\s*:\s*T/.test(m.user);
      console.info('[test] prompts-validation:', k, { okNoMarkdown, okHasTitle });
    });
  } catch(e) { console.error('[test] prompts-validation error:', e); }
})();
