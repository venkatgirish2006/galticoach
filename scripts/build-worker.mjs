// Bundle the browser app and local OCR resources into a self-contained Sites Worker.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const frontend=path.join(root,'dist');
const types={mjs:'text/javascript; charset=utf-8',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',otf:'font/otf',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',md:'text/plain; charset=utf-8',txt:'text/plain; charset=utf-8',wasm:'application/wasm',gz:'application/octet-stream'};
const assets={};
function walk(dir) {
  for(const item of fs.readdirSync(dir,{withFileTypes:true})) {
    if(item.name.startsWith('.') || (dir===frontend && item.name==='server')) continue;
    const file=path.join(dir,item.name);
    if(item.isDirectory()){walk(file);continue;}
    const original=fs.readFileSync(file), gzip=gzipSync(original,{level:9});
    const packed=gzip.length<original.length?gzip:original;
    const name='/'+path.relative(frontend,file).split(path.sep).join('/');
    const mime=types[path.extname(item.name).slice(1)] || 'application/octet-stream';
    assets[name]={mime,size:original.length,etag:'"'+createHash('sha256').update(original).digest('hex').slice(0,24)+'"',gzip:packed===gzip,b64:packed.toString('base64')};
  }
}
walk(frontend);
const source=fs.readFileSync(path.join(root,'server','worker.mjs'),'utf8');
const exams=JSON.parse(fs.readFileSync(path.join(root,'server','exam-files.json'),'utf8'));
const hashes=JSON.parse(fs.readFileSync(path.join(root,'server','exam-hashes.json'),'utf8'));
for (const [route,item] of Object.entries(hashes)) {
  if (!Object.hasOwn(exams,route) || !Number.isSafeInteger(item.size) || item.size <= 0 ||
      !/^[a-f0-9]{64}$/.test(item.sha256)) throw new Error('Invalid official PDF manifest record: '+route);
}
fs.mkdirSync(path.join(frontend,'server'),{recursive:true});
const out=source+'\nconst EXAMS = '+JSON.stringify(exams)+';\nconst EXAM_HASHES = '+JSON.stringify(hashes)+';\nconst ASSETS = '+JSON.stringify(assets)+';\n';
fs.writeFileSync(path.join(frontend,'server','index.js'),out);
console.log('Bundled '+Object.keys(assets).length+' web assets and '+Object.keys(exams).length+' official PDF routes.');
