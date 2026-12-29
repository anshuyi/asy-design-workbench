from pathlib import Path
import subprocess,sys,lzma,hashlib,json,zipfile
kit=Path(__file__).parent
delta=lzma.decompress((kit/'changes.xz').read_bytes())
for name,(prior,expected,ops) in json.loads((kit/'plan.json').read_bytes()).items():
 if len(sys.argv)>1 and sys.argv[1] not in name:continue
 old=name.replace('2.2.0','2.1.0')
 subprocess.run(['curl','-fsSL','--proto','=https','--proto-redir','=https','--retry','4','--retry-all-errors','--max-time','180','-o',old,'https://github.com/anshuyi/asy-design-workbench/releases/download/v2.1.0/'+old],check=True)
 raw=Path(old).read_bytes()
 if hashlib.sha256(raw).hexdigest()!=prior:raise ValueError(old)
 with open(name,'wb') as f:
  for k,i,j in ops:f.write(memoryview([raw,delta][k])[i:j])
 if hashlib.sha256(Path(name).read_bytes()).hexdigest()!=expected:raise ValueError(name)
 with zipfile.ZipFile(name) as z:
  if z.testzip():raise ValueError('crc')
 print('Verified',name,expected,flush=True)
