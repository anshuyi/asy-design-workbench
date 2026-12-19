import {lab} from './lab.mjs';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
const t=await lab(),{page:p,origin,sharp}=t;
const click=async text=>p.getByRole('button',{name:text,exact:true}).click();
try{
 p.setDefaultTimeout(16000);
 await p.goto(origin+'/design/studio');
 await p.locator('#makePoster').waitFor();
 for(const width of [1440,1100,900,520,375,320]){
  await p.setViewportSize({width,height:850});
  if(width===1440||width===375)await p.screenshot({path:'qa/start-'+width+'.png'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))
 }
 await p.locator('#makePoster').click();await p.locator('#pText').fill('山居一日\n第一缕晨光\n\n山谷回声');
 await click('按原文分段');await p.locator('#pMode').selectOption('local');
 await p.reload();await p.locator('#pText').waitFor();
 assert.equal(await p.locator('#pParts textarea').count(),2);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await p.setViewportSize({width:1280,height:900});
 await p.screenshot({path:'qa/plan.png'});await click('保存方案并继续');
 const png=await sharp({create:{width:256,height:384,channels:3,background:'#edefff'}}).png().toBuffer();
 for(let i=1;i<=2;i++){
  await click('准备导入第 '+i+' 段');
  await p.locator('#poster input[type=file]').setInputFiles({name:'example.png',mimeType:'image/png',buffer:png});
  if(i===1)await click('已核对首段，继续');
  else{await click('本段检查通过，预览接缝');await click('文字与接缝均通过')}
 }
 await click('合成完整长图');await click('整图已核对，保存到我的作品');
 await p.locator('#poster .pBadge',{hasText:'已保存'}).waitFor();
 await click('返回首页'.replace('返回','← 返回'));await p.locator('.work').first().click();await p.locator('.pBadge',{hasText:'已保存'}).waitFor();
 const file=p.waitForEvent('download');await p.getByText('下载原尺寸 PNG').click();const target=await (await file).path();assert.equal((await sharp(target).metadata()).height,3008);
 const dir=resolve(process.argv[2]),node=join(dir,'runtime/node',process.platform==='win32'?'node.exe':'bin/node');
 const args={op:'init',id:randomUUID(),title:'MCP',segments:['测试']};
 const input=[{method:'initialize',params:{protocolVersion:'2025-06-18'}},{method:'tools/call',params:{name:'long_poster',arguments:args}}].map((m,i)=>JSON.stringify({jsonrpc:'2.0',id:i+1,...m})).join('\n')+'\n';
 const r=spawnSync(node,[join(dir,'app/scripts/workbench-bridge.mjs'),'mcp'],{input,encoding:'utf8',windowsHide:true,env:{...process.env,WORKBENCH_URL:origin}});
 const result=JSON.parse(r.stdout.trim().split('\n').at(-1)).result;
 assert.equal(JSON.parse(result.content[0].text).source,'api');
 assert.deepEqual(t.errors,[]);console.log('PASS home, responsive, draft reload, local upload, seam, save, open, download, WorkBuddy MCP')
}finally{await t.close()}

