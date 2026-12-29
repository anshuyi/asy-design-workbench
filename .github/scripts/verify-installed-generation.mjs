// node tests/verify-installed-generation.mjs <installed-release-dir>
// Windows: directory containing runtime/node/node.exe and app/. Mac: releases/<version>-darwin-<arch>/.
// For a source build: node tests/verify-installed-generation.mjs --source-build <design-agent-dir>
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash, randomBytes, randomUUID} from 'node:crypto';
import {appendFile, mkdtemp, readFile, realpath, rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const digest = input => createHash('sha256').update(input).digest('hex');
const model = 'gpt-image-2.5-flare';

// Registered only in the child serving the test library. Every fetch either returns a
// deterministic provider response or throws locally. No provider network request is made.
function mockProvider() {
  globalThis.fetch = async (input, options = {}) => {
    const headers = new Headers(options.headers);
    const bearer = headers.get('Authorization') || '';
    if (!bearer.startsWith('Bearer ') || digest(bearer.slice(7)) !== process.env.ASY_SMOKE_DIGEST) {
      throw new Error('Test credential did not round-trip through the native vault');
    }
    const url = String(input);
    if (url === 'https://code.heihuzi.ai/v1/models' && (options.method || 'GET') === 'GET') {
      await appendFile(process.env.ASY_SMOKE_CALLS, 'models\n');
      const off=(await readFile(process.env.ASY_SMOKE_CALLS,'utf8')).includes('offmarket');
      return Response.json({data:[{id:model},{id:'gpt-image-future'},{id:'chat-only'},...off?[]:[{id:'gpt-image-2.6-flare'}]]});
    }
    if(url==='https://code.heihuzi.ai/v1/images/edits' && options.method==='POST'){
      const request=JSON.parse(options.body);
      assert.equal(request.model,'gpt-image-2.5-flare');
      assert.match(request.images[0].image_url,/^data:image\/png;base64,iVBOR/);
      await appendFile(process.env.ASY_SMOKE_CALLS,'edit\n');
      return Response.json({data:[{b64_json:request.images[0].image_url.split(',')[1]}]});
    }
    if (url === 'https://code.heihuzi.ai/v1/images/generations' && options.method === 'POST') {
      const request = JSON.parse(options.body);
      const second=(await readFile(process.env.ASY_SMOKE_CALLS,'utf8')).includes('edit');
      assert.equal(request.model,second?'gpt-image-2.6-flare':model);
      assert.equal(request.size,'1024x1024');
      const sharp = createRequire(process.env.ASY_SMOKE_ENTRY)('sharp');
      const png = await sharp({create:{width:1024,height:1024,channels:3,background:'#6b3760'}}).png().toBuffer();
      await appendFile(process.env.ASY_SMOKE_CALLS, 'generation\n');
      return Response.json({data:[{b64_json:png.toString('base64')}]});
    }
    throw new Error('Unexpected external request in isolated native test');
  };
}

async function unusedPort() {
  const probe = createServer();
  await new Promise((ok,fail) => probe.once('error',fail).listen(0,'127.0.0.1',ok));
  const {port} = probe.address();
  await new Promise((ok,fail) => probe.close(error => error ? fail(error) : ok()));
  return port;
}

async function launch(node, entry, temp, keyDigest) {
  const port = await unusedPort();
  const origin = 'http://127.0.0.1:' + port;
  const env = {};
  for (const name of ['PATH','SystemRoot','SYSTEMDRIVE','WINDIR','COMSPEC','HOME','USERPROFILE','LANG']) {
    if (process.env[name]) env[name] = process.env[name];
  }
  const child = spawn(node, ['--import', import.meta.url, entry], {
    cwd:temp, windowsHide:true, stdio:['ignore','ignore','pipe'],
    env:{...env, PHOTOCRAFT_CLI:join(dirname(dirname(dirname(entry))),'runtime','photocraft',process.platform==='win32'?'photocraft-cli.exe':'photocraft-cli'), TEMP:temp, TMP:temp, TMPDIR:temp, WORKBENCH_ROOT:temp, WORKBENCH_DATA:join(temp,'data'),
      DESIGN_PORT:String(port), ASY_NATIVE_SMOKE_CHILD:'1', ASY_SMOKE_DIGEST:keyDigest,
      ASY_SMOKE_CALLS:join(temp,'requests.log'), ASY_SMOKE_ENTRY:entry},
  });
  child.stderr.resume();
  const exited = new Promise(resolveExit => {
    child.once('error',() => resolveExit(-1));
    child.once('exit',code => resolveExit(code));
  });
  const stop = async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await Promise.race([exited,delay(5000,undefined,{ref:false})]);
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    await exited;
  };
  try {
    let ready = false;
    for (let i=0;i<200;i++) {
      if (child.exitCode !== null || child.signalCode !== null) throw new Error('Isolated package process stopped before startup');
      try {
        const receipt = JSON.parse(await readFile(join(temp,'.runtime','workbench-'+port+'.json'),'utf8'));
        if (receipt.pid === child.pid && receipt.root === temp && receipt.port === port) {ready=true;break;}
      } catch { /* process has not yet written its private startup receipt */ }
      await delay(100);
    }
    assert.ok(ready,'No startup receipt from the isolated package process');
    const boot = await fetch(origin+'/design/api/bootstrap',{redirect:'error',signal:AbortSignal.timeout(8000)});
    assert.ok(boot.ok);
    const {token,service} = await boot.json();
    assert.equal(service,'codex-workbench');
    const headers = {Cookie:boot.headers.get('set-cookie').split(';')[0],Origin:origin,'X-Design-Token':token,'Content-Type':'application/json'};
    const api = async (path,method='GET',input) => {
      const r = await fetch(origin+'/design/api/generation/'+path, {
        method,headers,body:input === undefined ? undefined : JSON.stringify(input),
        redirect:'error',signal:AbortSignal.timeout(35000),
      });
      assert.ok(r.ok, method+' '+path+' failed with '+r.status);
      return r;
    };
    const local=(path,options={})=>fetch(origin+'/design/api/'+path,{...options,headers:{...headers,...options.headers},signal:AbortSignal.timeout(15000)});
    return {local,api,stop,origin};
  } catch(error) { await stop();throw error; }
}

function callMcp(node,app,origin,name,args) {
  const req = (id,method,params) => JSON.stringify({jsonrpc:'2.0',id,method,params});
  const input = [
    req(1,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'native-package-test',version:'1'}}),
    JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'}),
    req(2,'tools/list',{}),req(3,'tools/call',{name,arguments:args}),'',
  ].join('\n');
  const client=spawnSync(node,[join(app,'scripts','workbench-bridge.mjs'),'mcp'],{
    windowsHide:true,env:{WORKBENCH_URL:origin,SystemRoot:process.env.SystemRoot||''},
    encoding:'utf8',input,maxBuffer:2*1024*1024,timeout:15000,
  });
  assert.equal(client.status,0,'The installed stdio MCP adapter should exit normally');
  const messages=client.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line));
  assert.equal(messages[0].result.protocolVersion,'2025-06-18');
  assert.deepEqual(messages[1].result.tools.map(tool=>tool.name).sort(),['design_health','generate_image','get_image_job','long_poster']);
  assert.ok(!messages[2].result.isError,'The installed MCP operation should succeed');
  return messages[2].result.content;
}

async function verify() {
  assert.ok(['win32','darwin'].includes(process.platform),'Run on native Windows or macOS');
  const args = process.argv.slice(2);
  const source = args.length===2 && args[0]==='--source-build';
  if ((!source && args.length!==1) || args.at(-1)?.startsWith('--')) throw Error('Expected an installed release directory or --source-build <directory>');
  const directory = await realpath(resolve(args.at(-1)));
  const app = source ? directory : join(directory,'app');
  const runtime = source ? process.execPath : join(directory,'runtime','node',process.platform==='darwin'?'bin/node':'node.exe');
  const node = await realpath(runtime);
  const entry = await realpath(join(app,'dist','workbench-server.mjs'));
  const tempBase = await realpath(tmpdir());
  const temp = await mkdtemp(join(tempBase,'asy-native-'));
  const key = 'test-'+randomBytes(32).toString('hex');
  let server, canRemove = false;
  try {
    server = await launch(node,entry,temp,digest(key));
    assert.equal((await (await server.api('account')).json()).configured,false);
    canRemove = true;
    const initial=await (await server.api('account','PUT',{key})).json();
    assert.ok(initial.configured && initial.usable && initial.model===model);
    assert.ok(!JSON.stringify(initial).includes(key));
    assert.equal(initial.models.length,3);
    assert.deepEqual(initial.models.find(m=>m.id==='gpt-image-future').modes,[]);
    await server.stop();server=undefined;
    server=await launch(node,entry,temp,digest(key));
    const checked=await (await server.api('account/test','POST')).json();
    assert.equal(checked.model,model);
    const other='gpt-image-2.6-flare';
    await assert.rejects(server.api('models','PUT',{model:'gpt-image-future',editModel:'',revision:checked.revision}),/409/);
    await assert.rejects(server.api('models','PUT',{model,editModel:other,revision:checked.revision}),/409/);
    const input = {requestId:randomUUID(),prompt:'原生安装包验收',size:'1024x1024'};
    const job = JSON.parse(callMcp(node,app,server.origin,'generate_image',input)[0].text);
    const replay = await (await server.api('jobs','POST',input)).json();
    assert.equal(replay.jobId,job.jobId);
    let result;
    for (let i=0;i<200;i++) {
      result=await (await server.api('jobs/'+job.jobId)).json();
      if (!['running','queued','saving'].includes(result.status)) break;
      await delay(100);
    }
    assert.equal(result.status,'ready');
    assert.equal(result.version,1);
    const preview=await server.api('jobs/'+job.jobId+'/preview');
    const bytes=Buffer.from(await preview.arrayBuffer());
    assert.match(preview.headers.get('content-type')||'',/^image\//);
    assert.ok(bytes.length>100);
    assert.equal((await (await server.api('requests/'+input.requestId)).json()).jobId,job.jobId);
    const doc=await (await server.local('artworks/'+result.artworkId)).json();
    assert.ok(doc.versions[0].label.includes(model));
    const upload='artworks/import?title=test&kind=image&requestId='+randomUUID();
    const binary={method:'POST',headers:{'Content-Type':'application/octet-stream'},body:bytes};
    const imported=await server.local(upload,binary);
    assert.equal(imported.status,201);
    const localDoc=await imported.json();
    assert.equal((await (await server.local(upload,binary)).json()).artworkId,localDoc.artworkId);
    assert.equal((await server.local(upload.replace('kind=image','kind=psd'),binary)).status,400);
    const editLocal=await server.local('artworks/'+localDoc.artworkId+'/edit-image',{method:'POST',body:JSON.stringify({baseVersion:1})});
    assert.ok(editLocal.ok);
    const layered=await editLocal.json();
    const psd=await server.local('artworks/'+layered.artworkId+'/versions/'+layered.version+'/psd');
    assert.equal(psd.status,200);
    const raw=Buffer.from(await psd.arrayBuffer());
    assert.equal(raw.toString('ascii',0,4),'8BPS');
    const opened=await server.local('artworks/import?title=psd&kind=psd&requestId='+randomUUID(),{...binary,body:raw});
    assert.ok(opened.ok);
    const restored=await opened.json();
    assert.ok(restored.editorUrl.includes(restored.artworkId));
    assert.deepEqual(Buffer.from(await (await server.local('artworks/'+restored.artworkId+'/versions/1/psd')).arrayBuffer()),raw);
    const content=callMcp(node,app,server.origin,'get_image_job',{jobId:job.jobId});
    assert.equal(JSON.parse(content[0].text).artworkId,result.artworkId);
    const image=content.find(block=>block.type==='image' && block.mimeType==='image/png');
    assert.ok(image,'A successful MCP job must return standard image content');
    assert.deepEqual(Buffer.from(image.data,'base64'),bytes);
    const chosen=await (await server.api('models','PUT',{model:other,editModel:model,revision:checked.revision})).json();
    assert.ok(chosen.editable);
    await server.stop();server=undefined;
    server=await launch(node,entry,temp,digest(key));
    const saved=await (await server.api('account')).json();
    assert.equal(saved.model,other);
    const synced=await (await server.api('account/test','POST')).json();
    assert.equal(synced.model,other);
    assert.equal(synced.editModel,model);
    assert.equal(saved.editModel,model);
    assert.equal((await (await server.api('jobs','POST',input)).json()).jobId,job.jobId);
    await assert.rejects(server.api('jobs','POST',{...input,requestId:randomUUID(),expectedModel:model}),/409/);
    const edit=JSON.parse(callMcp(node,app,server.origin,'generate_image',{...input,requestId:randomUUID(),source:{id:result.artworkId,version:1}})[0].text);
    for(let i=0;i<200;i++){
      const value=await (await server.api('jobs/'+edit.jobId)).json();
      if(value.status==='ready'){assert.notEqual(value.artworkId,result.artworkId);break}
      assert.ok(i<199&&!['failed','unknown'].includes(value.status),value.error);
      await delay(100);
    }
    const second=JSON.parse(callMcp(node,app,server.origin,'generate_image',{...input,requestId:randomUUID()})[0].text);
    for(let i=0;i<200;i++){
      const v=await (await server.api('jobs/'+second.jobId)).json();
      if(v.status==='ready'){assert.equal(v.model,other);break}
      assert.ok(i<199&&!['failed','unknown'].includes(v.status),v.error);
      await delay(100);
    }
    await appendFile(join(temp,'requests.log'),'offmarket\n');
    const unavailable=await (await server.api('account/test','POST')).json();
    assert.ok(!unavailable.usable&&unavailable.editable&&unavailable.warning);
    await assert.rejects(server.api('jobs','POST',{...input,requestId:randomUUID()}),/409/);
    assert.equal((await (await server.api('account','DELETE')).json()).configured,false);
    canRemove=false;
    assert.equal((await readFile(join(temp,'requests.log'),'utf8')).trim(),'models\nmodels\ngeneration\nmodels\nedit\ngeneration\noffmarket\nmodels');
    console.log(JSON.stringify({passed:true,platform:process.platform,arch:process.arch,build:source?'source':'installed',
      credential:'native write, restart, authenticated read, delete',provider:'local fixture',numberOfGenerations:2,defaultModel:model,manualModel:other,edits:1,
      mcp:'stdio discovery, submission and image result',previewBytes:bytes.length}));
  } finally {
    try {
      if (canRemove) {
        server ??= await launch(node,entry,temp,digest(key));
        await server.api('account','DELETE');
      }
    } finally {
      if (server) await server.stop();
      assert.equal(dirname(await realpath(temp)),tempBase);
      assert.match(basename(temp),/^asy-native-[\w-]+$/);
      await rm(temp,{recursive:true,force:true});
    }
  }
}

if (process.env.ASY_NATIVE_SMOKE_CHILD === '1') mockProvider();
else await verify();
