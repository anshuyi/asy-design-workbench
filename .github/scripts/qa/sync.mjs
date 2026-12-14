import {lab} from './lab.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const t=await lab(),{page,get,fixture,origin,publish,read,cmd,sharp}=t;
try{
 const r=await t.upload(fixture()),id=r.artworkId,doc=()=>get('documents/'+id),at=s=>page.locator('#'+s);
 let mode=false;page.on('dialog',d=>mode?d.accept():d.dismiss());
 const ui=async v=>{await at('version').filter({hasText:'V'+v}).waitFor();await at('editor').waitFor();if(await at('aiView').isVisible())await at('professional').click();await page.locator('#save:enabled').waitFor();assert.equal(new URL(page.url()).searchParams.get('v'),String(v))};
 const picture=async name=>{
  const png=await page.screenshot({path:'qa/'+name+'.png'}),{data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
  return {pixel:(x,y)=>[...data.slice((y*info.width+x)*3,(y*info.width+x)*3+3)],data,info}
 };
 await page.goto(origin+'/design/studio?view=library');
 await at('search').fill('fixt');await at('filter').selectOption('PSD');await page.locator('.work').click();await ui(1);
 assert.equal((await doc()).current,1);assert.equal(new URL(page.url()).pathname,'/design/editor');
 await at('professional').click();const a=await picture('sync-v1');assert.ok(a.pixel(310,430)[0]>180);
 await at('back').click();await at('filter').waitFor();await page.locator('.work').waitFor();assert.equal(await at('search').inputValue(),'fixt');assert.equal(await at('filter').inputValue(),'PSD');
 await at('home').click();await page.locator('.work').first().click();await ui(1);assert.match(await at('back').innerText(),/首页/);await at('professional').click();
 const checkout=()=>{const dir=join(t.data,'out-'+Date.now());const m=JSON.parse(cmd('checkout',id,'--out',dir));return {v:m.baseVersion,psd:read(readFileSync(join(dir,'design.psd')))}};
 assert.equal(checkout().v,1);await publish(id,1,fixture(true));const start=Date.now();
 await at('message').filter({hasText:'V2'}).waitFor();const seen=Date.now()-start;
 await ui(2);console.log('detected ms',seen,'ready ms',Date.now()-start);assert.ok(seen<3000);
 const b=await picture('sync-v2');assert.ok(b.pixel(310,430)[2]>140);
 await at('version').click();await page.locator('#versions button').last().click();assert.match(await at('past').getAttribute('src'),/\/1\/png/);await page.keyboard.press('Escape');
 for(const width of [375,425,768,1440,1320]){
  await page.setViewportSize({width,height:870});assert.ok(await page.evaluate(()=>document.querySelector('header').scrollWidth<=innerWidth+1));
  if(width===425){await at('more').click();await at('previewLayers').click();await page.locator('.layerRow:enabled').first().click();await at('isolated').waitFor();await at('merge').click();await at('preview').waitFor();await page.screenshot({path:'qa/inspect.png'});await page.keyboard.press('Escape')}
 }
 await page.waitForTimeout(500);
 const drag=async (x=460)=>{await page.mouse.move(x,465);await page.mouse.down();await page.mouse.move(x+48,465,{steps:15});await page.mouse.up();await page.waitForTimeout(300)};
 await drag();await page.keyboard.press(process.platform==='darwin'?'Meta+s':'Control+s');await ui(3);
 const co=checkout(),pos=co.psd.children.at(-1).left;console.log('saved layer x',pos);assert.ok(pos>180);assert.equal(co.v,3);
 await publish(id,3,fixture(false,pos));await ui(4);assert.equal(checkout().psd.children.at(-1).left,pos);
 const c=await picture('sync-v4');assert.ok(c.pixel(410,465)[0]>180&&c.pixel(500,465)[0]<80);
 await drag(510);await publish(id,4,fixture(true,pos));await at('message').filter({hasText:'V5'}).waitFor();await at('draft').waitFor();
 await at('switch').click();assert.match(await at('version').innerText(),/V4/);
 const download=page.waitForEvent('download');await at('draft').click();const out=await (await download).path();assert.ok(read(readFileSync(out)).children.at(-1).left>pos);
 assert.equal((await doc()).current,5);mode=true;await at('switch').click();await ui(5);
 await page.route('**/versions/6/psd?*',route=>route.fulfill({status:200,body:'broken'}));await publish(id,5,fixture());
 await at('status').filter({hasText:/校验|尺寸/}).waitFor();assert.match(await at('version').innerText(),/V5/);await at('editor').waitFor();
 await page.unroute('**/versions/6/psd?*');await at('switch').click();await ui(6);
 await page.goto(origin+r.viewUrl);await ui(6);
 await publish(id,6,fixture(true));await page.locator('.staging').waitFor({state:'attached'});await page.mouse.click(465,470);
 await at('draft').waitFor();assert.match(await at('version').innerText(),/V6/);
 await at('switch').click();await ui(7);assert.equal((await doc()).current,7);
 assert.deepEqual(t.errors,[]);console.log('PASS sync, manual position retained, draft download, damaged file retry, history, direct routes, narrow panes and switch race')
}catch(e){console.log((await page.locator('body').innerText()).slice(-320));await page.screenshot({path:'qa/sync-fail.png'});throw e}finally{await t.close()}
