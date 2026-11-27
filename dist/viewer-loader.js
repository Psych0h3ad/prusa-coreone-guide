const viewerSpecifier = './cable-assembly/viewer.js?v=20261113-118';
const transientStatus = new Set([408, 500, 502, 503, 504]);

// Retry only an unsuccessful HTTP transfer of the optional entry itself.
// An evaluated module or one of its failed dependencies must not run twice.
async function importViewer() {
  if (typeof import.meta.resolve !== 'function' || typeof PerformanceObserver !== 'function') {
    return import(viewerSpecifier);
  }
  const entry = import.meta.resolve(viewerSpecifier);
  let failedTransfer = false;
  function observe(entries) {
    for (const record of entries) {
      if (record.name === entry && record.initiatorType === 'script' && transientStatus.has(record.responseStatus)) {
        failedTransfer = true;
      }
    }
  }
  const observer = new PerformanceObserver(list => observe(list.getEntries()));
  try {
    observer.observe({entryTypes:['resource']});
  } catch {
    return import(viewerSpecifier);
  }
  try {
    return await import(viewerSpecifier);
  } catch (cause) {
    // The performance entry can arrive in the task following import rejection.
    if (!(cause instanceof TypeError)) throw cause;
    await new Promise(resolve => setTimeout(resolve, 300));
    observe(observer.takeRecords());
    if (!failedTransfer) throw cause;
    return import(viewerSpecifier);
  } finally {
    observer.disconnect();
  }
}

export function createViewerLoader(importer=importViewer){
 let pending;
 return async function load(timeout=20000){
  pending??=Promise.resolve().then(importer).catch(cause=>{const error=new Error('Viewer code could not load',{cause});error.needsReload=true;throw error;});
  let timer;
  try{return await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Viewer code loading timed out')),timeout);})]);}
  finally{clearTimeout(timer);}
 };
}
