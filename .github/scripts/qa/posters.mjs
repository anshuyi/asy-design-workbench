import {lab} from './lab.mjs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const t=await lab();
try{
 const post=async(path,d,method='POST')=>(await t.call(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})).json();
 const acc=await post('/generation/account',{key:'fake-ps'},'PUT');
 const models=await post('/generation/models',{model:acc.model,editModel:acc.model,revision:acc.revision},'PUT');
 const model={accountRevision:models.revision,expectedModel:models.model,confirm:true};
 let p;
 const send=async(op,args={})=>p=await post('/posters/'+p.id,{op,revision:p.revision,...args});
 const check={checked:true,reviewer:'model',notes:'Synthetic test fixture only'};
 const wait=async()=>{for(let n=0;p.running&&n<200;n++){await new Promise(r=>setTimeout(r,180));p=await t.get('posters/'+p.id)}assert.equal(p.stage,'review',p.error)};
 async function quality(){
  if(p.index){await send('preview',check);assert.equal(p.stage,'join');assert.ok((await t.call('/posters/'+p.id+'?file='+p.join)).ok)}
  await send('approve',check)
 }
 const start=async(n,source='api')=>p=await post('/posters',{op:'init',id:randomUUID(),source,style:'blue',policy:'natural',title:'fixture',segments:Array.from({length:n},(_,i)=>'段'+i)});
 await start(3);
 await assert.rejects(()=>send('begin',{...model,confirm:false}),/400/);
 await send('pause');await assert.rejects(()=>send('begin',model),/409/);await send('resume');
 for(let i=0;i<3;i++){
  const rev=p.revision;await send('begin',model);await wait();
  await assert.rejects(()=>send('approve',{...check,revision:rev}),/409/);
  await assert.rejects(()=>send('approve',{}),/400/);
  await quality()
 }
 assert.equal(p.stage,'stitch');await send('stitch');await send('complete',check);
 assert.equal(p.final.height,4544);assert.equal(p.calls,3);assert.equal(p.history.length,1);
 const old=p.final.path;
 await send('redo',{index:1,text:'修改后的第二段'});assert.equal(p.index,1);await send('begin',model);await wait();await quality();
 assert.equal(p.stage,'review');assert.equal(p.index,2);await quality();await send('stitch');await send('complete',check);
 assert.equal(p.history.length,2);assert.equal(p.history[0].path,old);assert.equal(p.calls,4);
 assert.equal((await t.get('artworks')).length,0);
 const copy=await post('/posters/'+p.id,{op:'copy',revision:p.revision,requestId:randomUUID()});assert.ok(copy.artworkId);
 console.log('PASS 3 segments, real seam checks, revision conflict, middle repair, history, editor copy');
 for(const n of [1,5,6]){
  await start(n,n===6?'local':'api');
  for(let i=0;i<n;i++){
   await send('begin',model);
   if(n===6){
    const file=await t.sharp({create:{width:1024,height:1536,channels:3,background:'#ffffff'}}).png().toBuffer();
    p=await (await t.call('/posters/'+p.id+'?revision='+p.revision+'&attempt='+p.attempt,{method:'PUT',body:file})).json()
   }
   await wait();await quality()
  }
  await send('stitch');await send('complete',check);assert.equal(p.final.height,1536*n-32*(n-1));assert.equal(p.calls,n);
  console.log('PASS',n,'segments, height',p.final.height)
 }
 const cli=(args)=>{const f=join(t.data,'req.json');writeFileSync(f,JSON.stringify({poster:args}));return JSON.parse(t.cmd('generate',f))};
 const base={id:randomUUID()};
 p=cli({...base,op:'init',title:'cli',segments:['上','下']});
 for(let i=0;i<2;i++){
  p=cli({...base,op:'begin',revision:p.revision,exportDir:join(t.data,'ref'+i)});
  assert.equal(p.files.length,i);
  const filePath=join(t.data,'f.png');
  writeFileSync(filePath,await t.sharp({create:{width:256,height:384,channels:3,background:'#ffffff'}}).png().toBuffer());
  const cmd={...base,op:'receive',revision:p.revision,filePath,attempt:p.attempt};
  if(i)assert.throws(()=>cli(cmd));
  p=cli({...cmd,hashes:p.files.map(x=>x.sha256)});await quality()
 }
 await send('stitch');await send('complete',check);
 console.log('PASS Codex offline handoff, exported reference, wrong hash refused, same project');
 for(const tag of ['MOCK_UNKNOWN','MOCK_NO_FUNDS']){
  p=await post('/posters',{op:'init',id:randomUUID(),source:'api',style:'neutral',policy:'structural',title:'offline',segments:[tag]});
  await assert.rejects(()=>send('begin',{...model,accountRevision:'stale'}),/409/);
  await send('begin',model);
  for(let j=0;p.running&&j<160;j++){await new Promise(r=>setTimeout(r,200));p=await t.get('posters/'+p.id)}
  assert.equal(p.calls,1);
  if(tag==='MOCK_UNKNOWN'){
   assert.equal(p.stage,'waiting');await assert.rejects(()=>send('begin',model),/409/)
  }else{assert.equal(p.stage,'ready');assert.ok(p.error.includes('额度'))}
 }
 console.log('PASS stale account, unknown request, insufficient balance');
 assert.deepEqual(t.errors,[])
}finally{await t.close()}

