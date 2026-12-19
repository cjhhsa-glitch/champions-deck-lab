// 데이터 자동 업데이트 (GitHub Actions 가 매일 실행 · 손으로 돌려도 됨)
// 사용: node update.js [--force] [--no-fetch]
//   1) 배틀 데이터 목록(index) · 실제 대회 파티 받기
//   2) 지난번과 같으면 끝 (--force 면 계속)
//   3) 포켓몬별 사용률 받기 → gen.ps1 (로스터·세트) → build-web.js (cdl.js)
//   4) 헤드리스 크롬으로 CDL.selfTest() → PASS 일 때만 data/stamp.json 갱신 (실패면 종료 코드 1 → 올리지 않음)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { execFileSync } = require('child_process');
const { fetchIndex, fetchRows } = require('./fetch-usage.js');

const HERE = __dirname, DATA = process.env.CDL_DATA || path.join(HERE, 'data');
const STAMP = path.join(DATA, 'stamp.json');
const force = process.argv.includes('--force'), noFetch = process.argv.includes('--no-fetch');
const run = (cmd, args) => execFileSync(cmd, args, { cwd: HERE, stdio: 'inherit', env: Object.assign({}, process.env, { CDL_DATA: DATA }) });

function teamsHash() {   // 받은 시각(got)은 빼고 내용만 비교
  const t = JSON.parse(fs.readFileSync(path.join(DATA, 'teams.json'), 'utf8'));
  return crypto.createHash('sha1').update(JSON.stringify([t.regulation, t.since, t.events.map(e => Object.assign({}, e, { got: undefined }))])).digest('hex').slice(0, 12);
}

function findChrome() {
  const c = [process.env.CHROME,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const f = c.find(x => x && fs.existsSync(x));
  if (!f) throw new Error('크롬(또는 엣지)을 찾지 못함 — CHROME 환경 변수로 경로 지정');
  return f;
}

function selfTest() {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'cdl-st-'));
  const url = 'file:///' + path.join(HERE, 'selftest.html').replace(/\\/g, '/');
  let html;
  try {
    html = execFileSync(findChrome(), ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--user-data-dir=' + prof,
      '--virtual-time-budget=60000', '--dump-dom', url], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: 300000 });
  } finally { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } }
  const m = /@@BEGIN@@\n([\s\S]*?)\n@@END@@/.exec(html.replace(/\r\n/g, '\n'));  // (윈도 크롬은 줄바꿈이 \r\n)
  const out = m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : '[self-test] FAIL 결과를 읽지 못함';
  console.log(out);
  return /\[self-test\] PASS\s*$/.test(out);
}

// 원본 사이트 접속 실패(잠깐 다운·연결 끊김)는 이번 회차만 건너뜀 → 3시간 뒤 다시 시도.
// 단, 마지막으로 성공한 데이터가 48시간보다 오래됐으면 진짜 문제일 수 있으니 실패로 알림.
const STALE_H = 48;
function skipOrFail(old, e) {
  const h = old.generatedAt ? (Date.now() - Date.parse(old.generatedAt)) / 3600e3 : Infinity;
  if (h < STALE_H) { console.log('::warning::원본 데이터를 못 받음 (' + (e && e.message || e) + ') — 이번 회차는 건너뜀 (마지막 데이터 ' + Math.round(h) + '시간 전)'); process.exit(0); }
  console.error('원본 데이터를 ' + STALE_H + '시간 넘게 못 받음 — 확인 필요'); throw e;
}

(async () => {
  const old = fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, 'utf8')) : {};
  let idx;
  if (noFetch) idx = JSON.parse(fs.readFileSync(path.join(DATA, 'index.json'), 'utf8'));
  else {
    try {
      console.log('▶ 배틀 데이터 목록 받기');
      idx = await fetchIndex();
      console.log('  집계 ' + idx.generatedAt + ' (버전 ' + idx.dataVersion + ')');
      console.log('▶ 실제 대회 파티 받기');
      run(process.execPath, ['fetch-teams.js']);
    } catch (e) { skipOrFail(old, e); }
  }
  const th = teamsHash();
  if (!force && old.dataVersion === idx.dataVersion && old.teams === th) { console.log('변경 없음 — 끝'); return; }
  if (!noFetch) { console.log('▶ 포켓몬별 사용률 받기'); try { await fetchRows(idx); } catch (e) { skipOrFail(old, e); } }
  console.log('▶ 로스터·세트 만들기 (gen.ps1)');
  run(process.platform === 'win32' ? 'powershell' : 'pwsh', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(HERE, 'gen.ps1'), '-Dir', DATA]);
  console.log('▶ cdl.js 만들기');
  run(process.execPath, ['build-web.js']);
  console.log('▶ 자체 시험');
  if (!selfTest()) { console.error('자체 시험 실패 — 이번 업데이트는 올리지 않음'); process.exit(1); }
  fs.writeFileSync(STAMP, JSON.stringify({ dataVersion: idx.dataVersion, generatedAt: idx.generatedAt, teams: th }, null, 2) + '\n');
  console.log('완료: 데이터 ' + idx.generatedAt);
})().catch(e => { console.error(e); process.exit(1); });
