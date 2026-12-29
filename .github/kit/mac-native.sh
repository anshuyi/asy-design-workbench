#!/bin/bash
set -euo pipefail
export ASY_TEST_TRACE=1 NODE_NO_WARNINGS=1
a=$1
base="$(pwd)"
t="$(cd "$RUNNER_TEMP" && pwd -P)/设计 测试"
mkdir -p "$t"
for v in 2.1.0 2.2.0; do
  ditto -x -k "asy-design-workbench-$v-darwin-$a.zip" "$t/$v"
done
ditto -x -k "asy-design-workbench-2.2.0-darwin-$a-compat.zip" "$t/compat"
/bin/bash "$t/compat/codex-design-skill/macos/bootstrap.sh" --check-only
boot="$t/2.2.0/codex-design-skill/macos/bootstrap.sh"
flags=(--no-onboarding --install-root "$t/app" --skill-root "$t/skill")
/bin/bash "$t/2.1.0/codex-design-skill/macos/bootstrap.sh" --client WorkBuddy --workbuddy-root "$t/buddy" --no-start "${flags[@]}"
echo original > "$t/app/data/retain.txt"
mkdir -p "$t/cache/v2.2.0"
cp "asy-design-workbench-2.2.0-darwin-$a.zip" "$t/cache/v2.2.0/"
trap '/bin/bash "$t/skill/run.sh" stop || true' EXIT
/bin/bash install/macos.sh --action Install --offline --cache "$t/cache" --client Codex --saved --install-root "$t/app" --skill-root "$t/skill" | tee "$t/codex.json"
test "$(cat "$t/app/data/retain.txt")" = original
/bin/bash "$t/skill/run-codex.sh" status
/bin/bash "$t/skill/run-codex.sh" stop
/bin/bash install/macos.sh --action Install --offline --cache "$t/cache" --client WorkBuddy --saved --workbuddy-root "$t/buddy" --install-root "$t/app" --skill-root "$t/skill" | tee "$t/agent.json"
/bin/bash "$t/skill/run-agent.sh" status
python3 - "$t" <<'PY'
import json,sys,pathlib
p=pathlib.Path(sys.argv[1])
def get(e):
 d=json.loads((p/(e+'.json')).read_text())
 assert d['kitVersion']==d['runtimeVersion']=='2.2.0' and d['edition']==e
 assert d['acceptance']['status']=='local-passed' and d['acceptance']['edition']==e
 assert len(d['acceptance']['checks'])>=9
 if e=='agent':assert d['connector']['registered'] and pathlib.Path(d['connector']['installedSkill']).exists()
 else:assert d['onboarding']['state']=='native'
 return d['workbenchUrl']
assert get('codex')!=get('agent')
print('PASS Mac upgrade, multi-edition runtime, models, poster, PSD, WorkBuddy setup and compatibility preflight')
PY


