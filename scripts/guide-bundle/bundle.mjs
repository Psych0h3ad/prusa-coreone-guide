// SPDX-License-Identifier: MIT
// Run after packaging. Only read files from the verified static distribution.
import {readFile, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {minify} from 'terser';
import {rollup} from '@rollup/wasm-node';

// This function also runs in the table module, immediately after the existing
// decoder checks the header and lengths. Restore the exact bits, including -0.
function restoreFrames({centres,rotations}){
  function restore(words,stride){
    const width=words.BYTES_PER_ELEMENT;
    const bytes=new Uint8Array(words.buffer,words.byteOffset,words.byteLength);
    const planes=bytes.slice();
    for(let j=0,k=0;j<width;j++){
      for(let i=j;i<bytes.length;i+=width)bytes[i]=planes[k++];
    }
    for(let pass=0;pass<2;pass++){
      for(let i=stride;i<words.length;i++)words[i]+=words[i-stride];
    }
  }
  restore(new Uint32Array(centres.buffer,centres.byteOffset,centres.length),3);
  restore(rotations,4);
}

// Neighboring poses differ little. Take second differences of the integer
// bit patterns and group like bytes for gzip. Only the Pages copy changes.
function packFrames(src){
  const call=/export const BED_FRAME_TABLE=await decodeFrameTable\('([A-Za-z0-9+/=]+)',(\{.*\})\);/;
  const match=src.match(call);
  if(!match)throw Error('Unexpected bed frame module');
  const {format,keys,rows}=JSON.parse(match[2]);
  const raw=gunzipSync(Buffer.from(match[1],'base64'));
  const count=keys.length*rows,offset=16+keys.length*8;
  if(format!=='material-frames-le-v1'||raw.length!==offset+count*20)throw Error('Unexpected bed frame layout');
  const data=new Uint8Array(raw);
  function encode(words,stride){
    for(let pass=0;pass<2;pass++){
      for(let i=words.length-1;i>=stride;i--)words[i]-=words[i-stride];
    }
    const width=words.BYTES_PER_ELEMENT,bytes=data.slice(words.byteOffset,words.byteOffset+words.byteLength);
    for(let j=0,k=words.byteOffset;j<width;j++){
      for(let i=j;i<bytes.length;i+=width)data[k++]=bytes[i];
    }
  }
  encode(new Uint32Array(data.buffer,offset,count*3),3);
  encode(new Int16Array(data.buffer,offset+count*12,count*4),4);
  const packed=gzipSync(data,{level:9});
  packed[9]=255; // Platform-independent gzip OS field.
  const check=new Uint8Array(gunzipSync(packed));
  restoreFrames({
    centres:new Float32Array(check.buffer,offset,count*3),
    rotations:new Int16Array(check.buffer,offset+count*12,count*4)
  });
  if(!raw.equals(check))throw Error('Bed frame round trip failed');
  return src.replace(match[1],packed.toString('base64'))+'\n('+restoreFrames+')(BED_FRAME_TABLE);\n';
}

// Only plain data modules. Keep the literal text (including -0 and exponents)
// so the JS compiler need not build syntax trees for hundreds of thousands
// of numeric literals. Never convert the special object-literal prototype key.
function parseTables(src){
  if(src.length<16384||/\bconst JSON\s*=/.test(src))return src;
  const lines=src.split('\n');
  const declaration=/^((?:export )?const \w+\s*=\s*)([\[{].*[\]}]);\s*$/;
  if(!lines.every(line=>/^\s*(?:\/\/.*)?$/.test(line)||declaration.test(line)))return src;
  return lines.map(line=>line.replace(declaration,(statement,prefix,literal)=>{
    if(literal.length<16384||literal.includes('__proto__')||literal.includes('\\u'))return statement;
    try{JSON.parse(literal);}catch{return statement;}
    return prefix+'JSON.parse('+JSON.stringify(literal)+');';
  })).join('\n');
}

const notices=/^!|@preserve|copyright|©|credits?|attribution|notice|SPDX|\bMIT\b|CC BY|GPL|OCL|Prusa|contributor|original|license|https?:|source|author/i;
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
  const startup=new Set(),deferred=new Set();
  const plugins=[{
    name:'guide-import-map',
    resolveId(source,from){
      const key=source.startsWith('.')?lookup(source,from).href:source;
      const url=imports.get(key) || new URL(key);
      if(url.origin!==root.origin||!url.pathname.endsWith('.js')||/%|\\/.test(url.pathname))throw Error('Unexpected module: '+source);
      return url.pathname.slice(1)+url.search;
    },
    buildEnd(error){
      if(error)return;
      // Group only dependencies already needed for startup AND a later import.
      // Keep the bootstrap separate: it awaits an app using these same helpers.
      const visit=(id,seen)=>{
        if(seen.has(id))return;
        seen.add(id);
        for(const dep of this.getModuleInfo(id).importedIds)visit(dep,seen);
      };
      for(const id of this.getModuleIds()){
        const info=this.getModuleInfo(id);
        if(info.isEntry)visit(id,startup);
        if(info.dynamicImporters.length)visit(id,deferred);
      }
    },
    async load(id){
      const path=id.split('?')[0];
      let src=await readFile(join(dir,path),'utf8');
      // Preserve asset bases for nested modules and expose the lazy viewer edge.
      if(path.endsWith('viewer-loader.js')){
        const viewer=src.match(/const viewerSpecifier = ('[^']+');/);
        if(viewer)src=src.replaceAll('import(viewerSpecifier)','import('+viewer[1]+')');
      }
      if(path==='r16-frame-table.js')return packFrames(src);
      return parseTables(src);
    },
    // Run before Rollup hashes chunks and resolves their import placeholders.
    // Keep notices and function/class names. No property or algebraic rewrites.
    async renderChunk(code,chunk){
      if(/import\(viewerSpecifier\)/.test(code))throw Error('Unresolved viewer import in '+chunk.fileName);
      const result=await minify(code,{module:true,ecma:2020,compress:false,
        keep_fnames:true,keep_classnames:true,format:{comments:notices}});
      if(!result.code)throw Error('Empty guide chunk');
      return {code:result.code,map:null};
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
      // Keep independent, reusable data and Three.js cacheable across editions.
      onlyExplicitManualChunks:true,
      manualChunks(id,{getModuleInfo}){
        const path=id.split('?')[0];
        if(/^(filament-service-routing|loveboard-service-routing)\.js$/.test(path))return 'service-routes';
        if(/^r16-frame-(table|codec)\.js$/.test(path))return 'bed-frames';
        if(/(^|\/)(three\.module|hotend-routing|service-fan-routing|loveboard-main-canonical)\.js$/.test(path))return path;
        if(startup.has(id)&&deferred.has(id)&&!getModuleInfo(id).isEntry)return 'startup';
      }});
    const main=output.find(c=>c.isEntry);
    for(const chunk of output){
      if(chunk.type!=='chunk')throw Error('Unexpected output '+chunk.fileName);
      await writeFile(join(dir,chunk.fileName),chunk.code);
    }
    console.log(page,output.length,'files',output.reduce((n,c)=>n+Buffer.byteLength(c.code),0),'bytes',main.fileName);
    // Let the parser discover only mandatory modules alongside the deferred
    // startup script. The original import map and recovery path stay in place.
    const hints=[main.fileName,...main.imports].map(name=>'<link rel="modulepreload" href="./'+name+'">').join('\n');
    const pageHTML=html.replace('</head>',hints+'\n</head>');
    await writeFile(dest,pageHTML.replace('data-guide-entry="','data-guide-bundle="./'+main.fileName+'" data-guide-entry="'));
  } finally { await graph.close(); }
}
for (const page of ['index','original','gen2','maintenance']) await bundle(page);
