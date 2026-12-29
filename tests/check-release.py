"""Offline consistency checks. --online also validates the latest public release assets."""
import hashlib, json, sys, urllib.request
from pathlib import Path
root = Path(__file__).resolve().parents[1]
def load(file):
    return json.loads((root/'install'/file).read_text(encoding='utf-8-sig'))
def require(ok, msg):
    if not ok: raise ValueError(msg)
index = load('releases.json')
version, tag = index['version'], index['tag']
require(tag == 'v'+version, 'tag mismatch')
require(set(index['packages']) == set(load('architecture.json')['platforms']), 'platform mismatch')
require(load('clients.json')['Codex']['edition']=='codex', 'Codex')
require(load('clients.json')['WorkBuddy']['edition']=='agent', 'WorkBuddy')
require(load('repairs.json')['maxDistinctAttempts']==2, 'retry limit')
require(len(load('dependencies.json')['offlineModels'])==3, 'models')
for name in ('README.md','AGENTS.md','SKILL.md','install/project.md','.agents/skills/asy-design-setup/SKILL.md','docs/checks.md','docs/services.md','docs/repair.md','docs/upgrade.md','docs/adaptation.md','install/macos.sh','install/windows.ps1'):
    require((root/name).stat().st_size > 100, name)
skill = (root/'SKILL.md').read_text(encoding='utf8')
for key, p in index['packages'].items():
    name = 'asy-design-workbench-'+version+'-'+key+'.zip'
    url = 'https://github.com/anshuyi/asy-design-workbench/releases/download/'+tag+'/'+name
    require(p['name']==name and p['url']==url and url in skill, name)
    require(len(bytes.fromhex(p['sha256']))==32 and p['sha256'] in skill and p['bytes']>0, 'integrity '+name)
if '--online' in sys.argv:
    api='https://api.github.com/repos/anshuyi/asy-design-workbench/releases/latest'
    with urllib.request.urlopen(api,timeout=30) as res: release=json.load(res)
    require(release['tag_name']==tag and not release['prerelease'] and not release['draft'], 'not latest stable')
    assets={a['name']:a for a in release['assets']}
    for p in index['packages'].values():
        a=assets[p['name']]
        require(a['digest']=='sha256:'+p['sha256'] and a['size']==p['bytes'], 'GitHub checksum')
        with urllib.request.urlopen(urllib.request.Request(p['url'],headers={'Range':'bytes=0-31'}),timeout=45) as res:
            require(res.read(4)==b'PK\x03\x04', 'invalid archive')
    print('Anonymous downloads and server digests match')
print('PASS',tag,'five archives, documentation, compatibility and recovery policy')
