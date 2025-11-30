// Simple test harness for "选择文献" button
(function(){
  const errors = [];
  const origOnError = window.onerror;
  window.onerror = function(msg, src, line, col, err){ errors.push({msg, src, line, col, err}); if (origOnError) return origOnError.apply(this, arguments); };
  window.addEventListener('unhandledrejection', function(e){ errors.push({type:'unhandledrejection', reason: e.reason}); });

  function isVisible(el){ if (!el) return false; const style = window.getComputedStyle(el); return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null; }

  function waitForModalOpen(timeoutMs){
    return new Promise((resolve, reject)=>{
      const start = performance.now();
      const check = () => {
        const m = document.getElementById('choose-docs-modal');
        if (m && window.getComputedStyle(m).display !== 'none') return resolve({opened:true, dt: performance.now()-start});
        if (performance.now()-start > timeoutMs) return reject(new Error('modal open timeout'));
        requestAnimationFrame(check);
      };
      check();
    });
  }

  function run(){
    const btn = document.getElementById('choose-docs');
    const modal = document.getElementById('choose-docs-modal');
    const results = { exists: !!btn, visible: isVisible(btn), errorsBefore: errors.slice(), opened:false, dt:null, errorsAfter:null };
    if (!btn) { console.warn('[test] choose-docs not found'); return; }
    try {
      const evt = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });
      const t0 = performance.now();
      btn.dispatchEvent(evt);
      waitForModalOpen(1000).then(r=>{
        results.opened = r.opened; results.dt = r.dt; results.errorsAfter = errors.slice();
        console.info('[test] choose-docs results:', results);
      }).catch(err=>{
        results.errorsAfter = errors.slice();
        console.error('[test] choose-docs timeout:', err.message, results);
      });
    } catch (e) {
      console.error('[test] choose-docs click error:', e);
    }
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(run, 300);
  else document.addEventListener('DOMContentLoaded', ()=>setTimeout(run, 300));
})();
