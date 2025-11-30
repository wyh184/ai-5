;(function(){
  try {
    const start = performance.now();
    const n = 100;
    const reqs = Array.from({length:n}, ()=>fetch('/api/health').then(r=>r.json()).catch(()=>({})));
    Promise.all(reqs).then(()=>{
      const ms = Math.round(performance.now()-start);
      console.info('[test] performance:', { concurrent:n, duration_ms: ms, pass: ms < 2000 });
    });
  } catch(e) { console.error('[test] performance error:', e); }
})();
