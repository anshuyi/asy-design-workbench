import {createRequire} from 'node:module';
import {appendFileSync} from 'node:fs';
const sharp=createRequire(process.argv[1])('sharp');
globalThis.fetch=async(url,opts={})=>{
 const key=new Headers(opts.headers).get('authorization');
 if(!key?.startsWith('Bearer fake-'))return new Response(null,{status:401});
 if(String(url).endsWith('/models')){
   if(key.endsWith('network'))throw Error('Offline');
   const ids=key.endsWith('text')?['chat']:key.endsWith('legacy')?['gpt-image-2.6-flare']:['gpt-image-2.5-flare','gpt-image-2.6-flare'];
   return Response.json({data:ids.map(id=>({id}))})
 }
 if(!/\/images\/(edits|generations)$/.test(url))throw Error('not mocked');
 const body=JSON.parse(opts.body), [width,height]=body.size.split('x').map(Number);
 if(String(url).endsWith('/edits')&&!body.images?.[0]?.image_url.startsWith('data:image/png;base64,'))return new Response(null,{status:400});
 if(body.prompt.includes('MOCK_NO_FUNDS'))return new Response(null,{status:402});
 if(body.prompt.includes('MOCK_UNKNOWN'))throw Error('Offline after submit');
 appendFileSync(process.env.WORKBENCH_DATA+'/calls.txt',body.model+'\n');
 const png=await sharp({create:{width,height,channels:3,background:'#e5c67b'}}).png().toBuffer();
 return Response.json({data:[{b64_json:png.toString('base64')}]})
}
