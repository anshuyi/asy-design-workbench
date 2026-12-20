"""Installed-package browser onboarding and manual terminal fallback. Only runs on a disposable macOS Actions runner."""
import errno
import hashlib
import json
import os
from pathlib import Path
import pty
import secrets
import select

import subprocess
import sys
import termios
import time
from urllib.request import urlopen


def run(cmd, **options):
    return subprocess.check_output([str(arg) for arg in cmd], text=True, **options).strip()


def install(temp, candidate, flags, env=None, label='wb'):
    kit = temp / ('wb-' + candidate) / 'codex-design-skill'
    cmd = ['/bin/bash', kit / 'macos/bootstrap.sh', '--install-root', temp / (label+' app'),
           '--skill-root', temp / (label+' skills/设计工作台'), '--client', 'WorkBuddy',
           '--workbuddy-root', temp / (label+' buddy'), *flags]
    result = json.loads(run(cmd, env=env, stdin=subprocess.DEVNULL, timeout=420))
    assert result['localToolsReady'] and result['connector']['registered']
    assert Path(result['connector']['configFile']).is_file()
    assert result['kitVersion'] == candidate
    return result


def exercise_prompt(launcher, invalid, valid, log):
    master, slave = pty.openpty()
    seen = bytearray()
    pos = 0

    def wait_for(phrase):
        nonlocal pos
        token = phrase.encode('utf-8')
        until = time.monotonic() + 45
        while time.monotonic() < until:
            found = seen.find(token, pos)
            if found >= 0:
                pos = found + len(token)
                return
            if select.select([master], [], [], 0.2)[0]:
                try:
                    chunk = os.read(master, 8192)
                except OSError as exc:
                    if exc.errno != errno.EIO:
                        raise
                    break
                if not chunk:
                    break
                seen.extend(chunk)
        raise RuntimeError('The expected terminal message did not appear: ' + phrase)

    prompt = '请粘贴自己的图片密钥，然后按回车'
    try:
        with subprocess.Popen([str(launcher)], stdin=slave, stdout=slave, stderr=slave) as child:
            try:
                wait_for('AI设计大师')
                wait_for('https://code.heihuzi.ai/register?aff=A44KGZ4H4QNG')
                for key in [invalid, valid]:
                    wait_for(prompt)
                    assert not (termios.tcgetattr(slave)[3] & termios.ECHO), 'TTY echo is enabled'
                    os.write(master, key.encode() + b'\r')
                    if key == invalid:
                        wait_for('网站拒绝了这个密钥')
                wait_for('gpt-image-2.5-flare')
                wait_for('账户已连接，密钥已保存在本机')
                assert child.wait(timeout=20) == 0
            finally:
                if child.poll() is None:
                    child.kill()
    finally:
        os.close(master)
        os.close(slave)
    assert valid.encode() not in seen and invalid.encode() not in seen, 'TTY transcript disclosed input'
    assert log.read_text().splitlines() == ['rejected', 'accepted'], 'Unexpected provider requests'


def main(temp):
    assert os.environ.get('GITHUB_ACTIONS') == 'true' and sys.platform == 'darwin'
    assert temp == Path(os.environ['RUNNER_TEMP']).resolve()
    root = temp / 'wb app'
    prior = install(temp, '1.7.2', ['--no-start'])
    prior_release = (root / 'current-release').read_text().strip()
    sentinel = root / 'data/test-upgrade.txt'
    sentinel.parent.mkdir(exist_ok=True)
    sentinel.write_text('1.7.2 user data')
    valid = 'test-' + secrets.token_hex(32)
    invalid = 'rejected-' + secrets.token_hex(32)
    log = temp / 'terminal-model-calls.txt'
    # Only the installed, isolated server receives the mock. It cannot call a real provider.
    hook = temp / 'terminal-provider.mjs'
    hook.write_text('''
import {appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
if (process.argv[1]?.endsWith('/dist/workbench-server.mjs')) {
  globalThis.fetch = async function(url, options={}) {
    if (String(url) !== 'https://code.heihuzi.ai/v1/models' || (options.method || 'GET') !== 'GET') {
      appendFileSync(process.env.ASY_CI_CALLS, 'unexpected\\n');
      throw Error('The terminal fixture only permits model lookup');
    }
    const token = (new Headers(options.headers).get('authorization') ?? '').replace(/^Bearer /, '');
    const accepted = createHash('sha256').update(token).digest('hex') === process.env.ASY_CI_DIGEST;
    appendFileSync(process.env.ASY_CI_CALLS, accepted ? 'accepted\\n' : 'rejected\\n');
    return accepted ? Response.json({data:[{id:'gpt-image-2.5-flare'}]}) : new Response('', {status:401});
  };
}
''')
    env = dict(os.environ, NODE_OPTIONS='--import=' + hook.as_uri(),
               ASY_CI_CALLS=str(log), ASY_CI_DIGEST=hashlib.sha256(valid.encode()).hexdigest())
    current = install(temp, '2.0.1', [], env)
    assert sentinel.read_text() == '1.7.2 user data'
    release_name = (root / 'current-release').read_text().strip()
    assert release_name != prior_release
    assert Path(prior['runner']).parent == Path(current['runner']).parent
    assert current['edition']=='agent' and Path(current['runner']).name=='run-agent.sh'
    native = json.loads(run(['/bin/bash',temp/'wb-2.0.1/codex-design-skill/macos/bootstrap.sh',
        '--install-root',root,'--skill-root',Path(current['runner']).parent,
        '--client','Auto','--no-onboarding'],env=dict(env,CODEX_THREAD_ID='ci-codex'), stdin=subprocess.DEVNULL,timeout=420))
    assert native['edition']=='codex' and native['onboarding']['state']=='native'
    assert native['workbenchUrl']!=current['workbenchUrl']
    with urlopen(native['workbenchUrl'],timeout=10) as response:
        content=response.read().decode()
        assert 'Codex 版' in content and 'keyForm' not in content and 'heihuzi' not in content
    assert 'codex' in Path(native['runner']).name
    release = root / 'releases' / release_name
    wizard = release / 'app/scripts/workbench-account-wizard.mjs'
    studio = current['workbenchUrl']
    with urlopen(studio, timeout=10) as page:
        html = page.read().decode('utf-8')
    assert '<title>AI设计大师</title>' in html and '>AI设计大师</span>' in html
    assert 'AI设计大师' in Path(current['connector']['installedSkill']).read_text()
    launcher = Path(current['onboarding']['launcher'])
    assert launcher.is_file() and os.access(launcher, os.X_OK)
    try:
        assert current['onboarding']['state'] in ('web','manual')
        assert 'id="connect"' in html and 'id="keyForm"' in html and 'id="creator"' in html
        assert 'id="detail"' not in html and 'id="tutorial"' in html
        assert "https://code.heihuzi.ai/keys" in html and "https://code.heihuzi.ai/register?aff=A44KGZ4H4QNG" in html
        with urlopen(studio.replace('/design/studio','/design/editor'), timeout=10) as page:
            editor=page.read().decode('utf-8')
        assert 'id="layerList"' in editor and '分层预览' in editor and 'id="switch"' in editor
        with urlopen(studio.replace('/design/studio','/design/workbench/view-model.js'), timeout=10) as worker:
            assert 'agPsd.readPsd' in worker.read().decode('utf-8')
        assert '安十一 出品' in html and 'id="ip-art"' in html and 'data:image/png;base64,' in html
        assert 'AI设计大师 2.0.1' in html and 'class="portrait"' in html
        with urlopen(studio.replace('/design/studio','/design/workbench/style.css'), timeout=10) as css:
            assert '.portrait' in css.read().decode('utf-8')
        assert not log.exists(), 'Opening the workbench made a provider request before the user entered a key'
        exercise_prompt(launcher, invalid, valid, log)
        status = run([release / 'runtime/node/bin/node', wizard, '--status', studio])
        assert status == 'configured'
        restored = install(temp, '2.0.1', [], env)
        assert restored['onboarding']['state'] == 'configured'
        assert restored['onboarding']['launcher'] == str(launcher)
        assert log.read_text().splitlines() == ['rejected', 'accepted']
        print('1.7.2 upgrade, WorkBuddy connector, hidden-input retry, native keychain and configured reinstall passed. Zero image requests.', flush=True)
    finally:
        run(['/bin/bash', current['runner'], 'stop'])
    for candidate, label in [('2.0.1','fresh'),('1.7.2','fallback')]:
        standalone = install(temp, candidate, ['--no-start'], label=label)
        other = temp / (label+' app')
        assert other != root and standalone['runner'] != current['runner']
        if label == 'fallback':
            marker = other / 'data/test-upgrade.txt'
            marker.parent.mkdir(exist_ok=True)
            marker.write_bytes(sentinel.read_bytes())
            assert marker.read_text() == '1.7.2 user data'
        run(['/bin/bash', standalone['runner'], 'doctor'])
        current_dir = other / 'releases' / (other / 'current-release').read_text().strip()
        assert (current_dir/'app/dist/workbench-server.mjs').is_file()
        assert (current_dir/'app/plugins/design-agent/web/workbench/compat.js').is_file()
        print('PASS isolated',label,candidate,flush=True)


if __name__ == '__main__':
    main(Path(sys.argv[1]).resolve())

