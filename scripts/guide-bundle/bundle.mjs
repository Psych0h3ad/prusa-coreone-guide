// SPDX-License-Identifier: MIT
// Run after packaging. Only read files from the verified static distribution.
import {readFile, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {rollup} from '@rollup/wasm-node';

const dir=resolve(process.argv[2]);
const root=new URL('https://guide.invalid/');
const lookup=(name,from='')=>new URL(name,new URL(from,root));
async function bundle(page){
  const dest=join(dir,page+'.html');
  const html=await readFile(dest,'utf8');
  const entry=html.match(/data-guide-entry="([^"]+)"/)[1];
  const map=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  const imports=new Map(Object.entries(map).map(([a,b])=>[a.startsWith('.')?lookup(a).href:a,lookup(b)]));
  if(html.includes('data-guide-bundle='))throw Error('Already bundled: '+page);
  const plugins=[{
    name:'guide-import-map',
    resolveId(source,from){
      const key=source.startsWith('.')?lookup(source,from).href:source;
      const url=imports.get(key) || new URL(key);
      if(url.origin!==root.origin||!url.pathname.endsWith('.js')||/%|\\/.test(url.pathname))throw Error('Unexpected module: '+source);
      return url.pathname.slice(1)+url.search;
    },
    async load(id){
      let src=await readFile(join(dir,id.split('?')[0]),'utf8');
      // Preserve asset bases for nested modules and expose the lazy viewer edge.
      if(id.split('?')[0].endsWith('viewer-loader.js')){
        const viewer=src.match(/const viewerSpecifier = ('[^']+');/);
        if(viewer)src=src.replaceAll('import(viewerSpecifier)','import('+viewer[1]+')');
      }
      return src;
    },
    resolveImportMeta(property,{moduleId}){
      if(property!=='url')throw Error('Unexpected module metadata: '+moduleId);
      return 'new URL('+JSON.stringify('./'+moduleId)+',import.meta.url).href';
    }
  }];
  const graph=await rollup({input:entry,plugins,treeshake:false,
    onwarn(w,log){
      if(w.code==='CIRCULAR_DEPENDENCY')return;
      if(['UNRESOLVED_IMPORT','MISSING_EXPORT'].includes(w.code))throw Error(w.message);
      log(w);
    }});
  try{
    const {output}=await graph.generate({format:'es',entryFileNames:'guide-[hash:16].js',chunkFileNames:'guide-[hash:16].js',generatedCode:'es2015',
      // Separate the large neutral data tables. Keep computed code and its
      // initialization order in the chunks chosen by Rollup.
      onlyExplicitManualChunks:true,
      manualChunks(id){
        const path=id.split('?')[0];
        if(/(^|\/)(three\.module|hotend-routing|r16-frame-table|filament-service-routing|service-fan-routing|loveboard-service-routing|loveboard-main-canonical)\.js$/.test(path))return path;
      }});
    const main=output.find(c=>c.isEntry);
    for(const chunk of output){
      if(chunk.type!=='chunk'||/import\(viewerSpecifier\)/.test(chunk.code))throw Error('Unexpected output '+chunk.fileName);
      await writeFile(join(dir,chunk.fileName),chunk.code);
    }
    console.log(page,output.length,'files',output.reduce((n,c)=>n+Buffer.byteLength(c.code),0),'bytes',main.fileName);
    await writeFile(dest,html.replace('data-guide-entry="','data-guide-bundle="./'+main.fileName+'" data-guide-entry="'));
  } finally { await graph.close(); }
}
for (const page of ['index','original','gen2','maintenance']) await bundle(page);
