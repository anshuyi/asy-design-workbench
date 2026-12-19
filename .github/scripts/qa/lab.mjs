import {chromium} from 'playwright-core';
import {spawn,execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {readFileSync,mkdtempSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {setTimeout as wait} from 'node:timers/promises';
import {createHash,randomUUID} from 'node:crypto';
export async function lab(){
 const dir=resolve(process.argv[2]),app=join(dir,'app'),entry=join(app,'dist/workbench-server.mjs'),data=mkdtempSync(resolve('qa/test-'));
 const win=process.platform==='win32',node=process.env.ASY_QA_NODE||join(dir,'runtime/node',win?'node.exe':'bin/node'),bridge=join(app,'scripts/workbench-bridge.mjs');
 const port=30000+Math.floor(Math.random()*8000),origin='http://127.0.0.1:'+port;
 const child=spawn(node,['--import',new URL('mock.mjs',import.meta.url).href,entry],{windowsHide:true,stdio:['ignore','pipe','inherit'],cwd:data,env:{...process.env,PHOTOCRAFT_CLI:join(dir,'runtime/photocraft',win?'photocraft-cli.exe':'photocraft-cli'),WORKBENCH_DATA:data,WORKBENCH_ROOT:process.env.LAB_DEV?resolve('qa/dev'):app,DESIGN_PORT:String(port)}});
 let browser;
 try{
 await Promise.race([new Promise((ok,fail)=>{child.stdout.once('data',ok);child.once('exit',()=>fail(Error('service exited')))}),wait(10000,null,{ref:false}).then(()=>{throw Error('Not ready')})]);
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1320,height:870}}),errors=[];
 if(process.env.ASY_OLD_WEB==='1'){
  await page.addInitScript(()=>{
   Object.defineProperty(HTMLDialogElement.prototype,'showModal',{value:undefined,configurable:true});
   delete Crypto.prototype.randomUUID;delete AbortSignal.timeout;delete Array.prototype.at;delete String.prototype.at;
   delete Object.getPrototypeOf(Uint8Array.prototype).at;delete window.OffscreenCanvas;
  });
  await page.route('**/design/workbench/view-model.js',async route=>{
   const r=await route.fetch();await route.fulfill({response:r,body:'self.createImageBitmap=undefined;self.OffscreenCanvas=undefined;self.ImageData=undefined;\n'+await r.text()})
  })
 }
 page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});
 page.setDefaultTimeout(35000);
 const req=createRequire(entry),sharp=req('sharp'),{writePsdBuffer,readPsd,initializeCanvas}=req('ag-psd');
 initializeCanvas(()=>{throw Error('canvas')},(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}));
 function solid(width,height,r,g,b){let data=new Uint8ClampedArray(width*height*4);for(let i=0;i<data.length;i+=4)data.set([r,g,b,255],i);return {data,width,height}}
 function fixture(blue=false,x=160){
  const bg=solid(560,420,...(blue?[30,122,201]:[242,126,24])),box=solid(140,110,22,40,60),imageData={...bg,data:bg.data.slice()};
  for(let j=0;j<110;j++)imageData.data.set(box.data.slice(j*560,(j+1)*560),((j+120)*560+x)*4);
  return writePsdBuffer({width:560,height:420,imageData,children:[{name:'背景',imageData:bg},{name:'主体',left:x,top:120,imageData:box}]})
 }
 const cmd=(...args)=>execFileSync(node,[bridge,...args],{cwd:data,encoding:'utf8',windowsHide:true,env:{...process.env,WORKBENCH_URL:origin}});
 const {connection}=await import((await import('node:url')).pathToFileURL(bridge).href);
 const {call}=await connection(origin);
 const get=async path=>(await call('/'+path)).json();
 const upload=async(bytes,kind='psd')=>(await call('/artworks/import?kind='+kind+'&title=fixture&requestId='+randomUUID(),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:bytes})).json();
 const read=b=>readPsd(b,{useImageData:true});
 const publish=async(id,v,bytes)=>{
 const root=mkdtempSync(join(data,'rev-')),im=read(bytes).imageData,png=await sharp(Buffer.from(im.data),{raw:{width:im.width,height:im.height,channels:4}}).png().toBuffer();
 const file=(path,content)=>{writeFileSync(join(root,path),content);return {path,sha256:createHash('sha256').update(content).digest('hex')}};
 const m={schemaVersion:1,requestId:randomUUID(),title:'fixture',baseVersion:v,artworkId:id,image:file('preview.png',png),psd:file('design.psd',bytes),quality:{reviewStatus:'checked',notes:[]}};
 const out=join(root,'manifest.json');writeFileSync(out,JSON.stringify(m));return cmd('publish',out)
 };
 return {page,errors,fixture,cmd,get,call,upload,publish,origin,read,writePsdBuffer,sharp,data,close:async()=>{await browser.close();child.kill()}}
 }catch(e){await browser?.close();child.kill();throw e}
}
