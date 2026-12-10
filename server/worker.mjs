// The build appends the frozen asset table and official PDF allowlist to this module.
function assetResponse(path, request) {
  const asset = ASSETS[path === '/' ? '/index.html' : path];
  if (!asset) return new Response('File not found', {status:404});
  if (request.headers.get('If-None-Match') === asset.etag) return new Response(null,{status:304,headers:{ETag:asset.etag}});
  const headers = {
    'Content-Type':asset.mime, 'Content-Length':String(asset.size), 'ETag':asset.etag,
    'Cache-Control':'private, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'
  };
  if (request.method === 'HEAD') return new Response(null,{headers});
  const binary = atob(asset.b64);
  const bytes = Uint8Array.from(binary,ch=>ch.charCodeAt(0));
  const stream = new Response(bytes).body;
  return new Response(asset.gzip ? stream.pipeThrough(new DecompressionStream('gzip')) : stream,{headers});
}

const noCache = {'Cache-Control':'no-store'};
function json(data, status = 200) { return Response.json(data,{status,headers:noCache}); }

function paperHeaders(url) {
  const filename = 'GATE-' + url.pathname.split('/').slice(2).join('-') + '.pdf';
  const disposition = url.searchParams.get('download') === '1' ? 'attachment' : 'inline';
  return new Headers({
    'Content-Type':'application/pdf', 'Content-Disposition':disposition + '; filename="' + filename + '"',
    'Cache-Control':'private, max-age=86400', 'X-Content-Type-Options':'nosniff', 'Accept-Ranges':'bytes'
  });
}

function parseRange(raw, size) {
  if (!raw) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(raw.trim());
  if (!match || (!match[1] && !match[2])) return null; // Unsupported range units or multipart ranges use the full response.
  const first = match[1] ? Number(match[1]) : null;
  const last = match[2] ? Number(match[2]) : null;
  const start = first === null ? Math.max(0,size-last) : first;
  const end = first === null || last === null ? size-1 : Math.min(size-1,last);
  if (size === 0 || start >= size || start > end) return {unsatisfiable:true};
  return {offset:start,length:end-start+1};
}

function matchesExpected(object, expected) {
  return !!object && (!expected || (object.size === expected.size && object.customMetadata?.sha256 === expected.sha256));
}

async function storedPaper(request, url, bucket) {
  if (!bucket) return null;
  const key = url.pathname;
  const meta = await bucket.head(key);
  if (!matchesExpected(meta,EXAM_HASHES[key])) return null;
  const headers = paperHeaders(url);
  const etag = meta.httpEtag || (meta.etag ? '"' + meta.etag + '"' : '');
  if (etag) headers.set('ETag',etag);
  if (meta.uploaded) headers.set('Last-Modified',new Date(meta.uploaded).toUTCString());
  const validators = (request.headers.get('If-None-Match') || '').split(',').map(s=>s.trim().replace(/^W\//,''));
  if (validators.includes('*') || (etag && validators.includes(etag))) return new Response(null,{status:304,headers});

  const ifRange = request.headers.get('If-Range');
  const useRange = !ifRange || ifRange === etag || ifRange === headers.get('Last-Modified');
  const range = parseRange(useRange ? request.headers.get('Range') : null,meta.size);
  if (range?.unsatisfiable) {
    headers.set('Content-Range','bytes */'+meta.size);
    return new Response(null,{status:416,headers});
  }
  const length = range ? range.length : meta.size;
  if (range) headers.set('Content-Range','bytes '+range.offset+'-'+(range.offset+length-1)+'/'+meta.size);
  headers.set('Content-Length',String(length));
  const init = {status:range ? 206 : 200,headers};
  if (request.method === 'HEAD') return new Response(null,init);
  const object = await bucket.get(key,range ? {range} : undefined);
  if (!object?.body) return null;
  return new Response(object.body,init);
}

async function servePaper(request, url, original, bucket) {
  try {
    const stored = await storedPaper(request,url,bucket);
    if (stored) return stored;
  } catch { /* A storage outage falls back to the fixed official source. */ }
  const headers = new Headers();
  const range = request.headers.get('Range');
  if (range && /^bytes=(?:\d+-\d*|-\d+)$/.test(range)) headers.set('Range',range);
  let upstream;
  try {
    upstream = await fetch(original,{method:request.method,headers,redirect:'error'});
  } catch { /* Some archive hosts decline Worker requests but allow browser navigation. */ }
  if (upstream?.status === 416) return new Response(null,{status:416,headers:{'Content-Range':upstream.headers.get('Content-Range') || 'bytes */*'}});
  if (!upstream?.ok || !upstream.headers.get('Content-Type')?.toLowerCase().includes('application/pdf')) {
    if (upstream?.body) await upstream.body.cancel();
    return new Response(null,{status:302,headers:{...noCache,Location:original}});
  }
  const responseHeaders = paperHeaders(url);
  for (const name of ['Content-Range','Content-Length','Last-Modified','ETag']) {
    const val = upstream.headers.get(name);
    if (val) responseHeaders.set(name,val);
  }
  return new Response(request.method === 'HEAD' ? null : upstream.body,{status:upstream.status,headers:responseHeaders});
}

async function importManifest(bucket) {
  if (!bucket) return json({available:false,files:[]});
  const existing = new Set();
  let cursor;
  do {
    const result = await bucket.list({prefix:'/exam-file/',limit:1000,include:['customMetadata'],cursor});
    for (const object of result.objects) {
      if (Object.hasOwn(EXAM_HASHES,object.key) && matchesExpected(object,EXAM_HASHES[object.key])) existing.add(object.key);
    }
    cursor = result.truncated ? result.cursor : undefined;
  } while (cursor);
  const files = [];
  for (const [path,record] of Object.entries(EXAM_HASHES)) {
    if (!existing.has(path)) files.push({path,importPath:path.replace('/exam-file/','/library-import/'),
      url:EXAMS[path],size:record.size,sha256:record.sha256});
  }
  return json({available:true,files});
}

async function readExactBody(request, size) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const data = new Uint8Array(size);
  let at = 0;
  try {
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      if (value.length > size-at) { await reader.cancel(); return null; }
      data.set(value,at);
      at += value.length;
    }
  } finally { reader.releaseLock(); }
  return at === size ? data : null;
}

async function importPaper(request, url, bucket) {
  const path = url.pathname.replace('/library-import/','/exam-file/');
  if (!Object.hasOwn(EXAM_HASHES,path) || !Object.hasOwn(EXAMS,path)) return json({error:'Unknown official PDF.'},404);
  if (!bucket) return json({error:'The paper library is unavailable.'},503);
  const origin = request.headers.get('Origin');
  if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return json({error:'Open the importer on this site.'},403);
  }
  const {size,sha256} = EXAM_HASHES[path];
  const length = request.headers.get('Content-Length');
  if (length !== null && Number(length) !== size) return json({error:'The PDF has an unexpected size.'},422);
  const data = await readExactBody(request,size);
  if (!data) return json({error:'The PDF has an unexpected size.'},422);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  const hex = Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
  if (hex !== sha256) return json({error:'The PDF does not match the official file.'},422);
  if (matchesExpected(await bucket.head(path),EXAM_HASHES[path])) return json({stored:false,path});
  await bucket.put(path,data,{httpMetadata:{contentType:'application/pdf'},customMetadata:{sha256}});
  return json({stored:true,path},201);
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url), bucket = env.PAPER_LIBRARY;
    if (url.pathname.startsWith('/library-import/')) {
      if (request.method !== 'PUT') return new Response(null,{status:405,headers:{Allow:'PUT'}});
      try { return await importPaper(request,url,bucket); }
      catch { return json({error:'The paper could not be stored. Try the import again.'},503); }
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    if (url.pathname === '/api/library-import') {
      try { return await importManifest(bucket); }
      catch { return json({available:false,files:[],error:'The paper library could not be read.'},503); }
    }
    if (url.pathname === '/api/paper-service') return Response.json({available:true,storage:!!bucket});
    if (Object.hasOwn(EXAMS,url.pathname)) return servePaper(request,url,EXAMS[url.pathname],bucket);
    return assetResponse(url.pathname,request);
  }
};
