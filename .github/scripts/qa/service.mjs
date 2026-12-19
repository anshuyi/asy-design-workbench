import {lab} from './lab.mjs';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
const t=await lab(),{page:p,origin,upload,fixture}=t;
try{
 p.setDefaultTimeout(22000);
 const {artworkId}=await upload(fixture());
 const at=id=>p.locator('#'+id);
 await p.goto(origin+'/design/studio');
 await at('help').click();await at('guide').waitFor();
 assert.equal(await at('guide').locator('a').count(),2,'教程应提供注册与申请入口');
 assert.equal(await at('guide').locator('a').first().getAttribute('href'),'https://code.heihuzi.ai/register?aff=A44KGZ4H4QNG');
 await at('tutorial').click();await at('secret').waitFor();await p.keyboard.press('Escape');
 await at('account').click();await at('next').click();await at('secret').fill('fake-service-a');await p.locator('#keyForm .primary').click();
 await at('summary').filter({hasText:'gpt-image-2.5-flare'}).waitFor();
 const stale={method:'PUT',headers:{'Content-Type':'application/json','X-Account-Revision':'none'},body:JSON.stringify({key:'fake-stale'})};
 await assert.rejects(()=>t.call('/generation/account',stale),/409/);
 await assert.rejects(()=>t.call('/generation/account',{method:'DELETE',headers:stale.headers}),/409/);
 await p.keyboard.press('Escape');await p.reload();await at('badge').filter({hasText:'绘画已连接'}).waitFor();
 await p.locator('.work').first().click();await at('aiView').waitFor({timeout:45000});await p.locator('.layerRow:enabled').first().waitFor();
 assert.ok(p.url().includes(artworkId));await p.screenshot({path:'qa/real-editor.png'});
 await p.locator('.layerRow:enabled').first().click();await at('isolated').waitFor();await at('merge').click();
 if(process.env.ASY_OLD_WEB==='1')assert.ok(await p.evaluate(()=>document.querySelector('dialog.compatModal')&&typeof crypto.randomUUID==='function'&&crypto.randomUUID()[14]==='4'));
 for(const name of ['guide','setup']){
  await at(name==='guide'?'help':'account').click();
  const f=p.frameLocator('#settingsFrame');await f.locator('#'+name).waitFor();
  if(name==='setup')await f.locator('#summary').filter({hasText:'2.5-flare'}).waitFor();
  await f.locator('#'+name+' .close').click();await at('settingsDialog').waitFor({state:'hidden'});
  await at('aiView').waitFor()
 }
 await at('professional').click();await at('editor').waitFor();await at('simple').click();await at('aiView').waitFor();
 await at('back').click();await at('dashboard').waitFor();
 await at('account').click();await at('refresh').click();await at('feedback').filter({hasText:'账户已连接'}).waitFor();
 assert.ok(!existsSync(join(t.data,'calls.txt')));assert.ok(!JSON.stringify(await p.context().storageState()).includes('fake-service-a'));
 assert.deepEqual(t.errors,[]);console.log('PASS tutorial, registration, key, model, account, editor, no generation');
}finally{await t.close()}
