// 배틀 데이터 받아오기 (Pokémon Champions Battle Data 공개 API)
// 사용: node fetch-usage.js [--index-only]  →  data/index.json, data/rows/<id>.json (싱글), data/rowsD/<id>.json (더블)
// 규칙(예전 fetch2.ps1 과 같음): 현재 시즌 집계가 있으면 그것, 없으면 가장 최근 시즌의 하루치(days=1)
// 한 개라도 못 받으면 기존 자료를 건드리지 않고 실패로 끝냄 → 사이트는 이전 데이터 그대로
'use strict';
const fs = require('fs');
const path = require('path');

const DATA = process.env.CDL_DATA || path.join(__dirname, 'data');
const API = 'https://championsbattledata.com/api';
const UA = { 'User-Agent': 'champions-deck-lab-update (fan-made, daily)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, asText) {
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.ok) return asText ? r.text() : r.json();
      last = new Error('HTTP ' + r.status + ' ' + url);
      if (r.status === 404) break;
    } catch (e) { last = e; }
    await sleep(2000 * (i + 1));
  }
  throw last;
}

async function fetchIndex() {
  const txt = await get(API + '/index', true);
  const idx = JSON.parse(txt);
  if (!idx.dataVersion || !Array.isArray(idx.pokemon) || idx.pokemon.length < 200) throw new Error('index 형식이 이상함');
  fs.writeFileSync(path.join(DATA, 'index.json.tmp'), txt);
  fs.renameSync(path.join(DATA, 'index.json.tmp'), path.join(DATA, 'index.json'));
  return idx;
}

function urlFor(p, fmt, seasons) {
  const bs = p.summary && p.summary.battleSummary || {};
  const has = x => x && x.values && x.values.move;
  if (bs.Current && has(bs.Current[fmt])) return API + '/battle/' + fmt + '/' + p.showdownId;
  for (const s of seasons) if (bs[s] && has(bs[s][fmt])) return API + '/battle/' + fmt + '/' + p.showdownId + '?season=' + s + '&days=1';
  return null;
}

async function fetchRows(idx) {
  const jobs = [];
  for (const [fmt, dir] of [['Singles', 'rows'], ['Doubles', 'rowsD']]) {
    const tmp = path.join(DATA, dir + '.tmp');
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    for (const p of idx.pokemon) { const u = urlFor(p, fmt, idx.battleDataFolders || []); if (u) jobs.push({ u, f: path.join(tmp, p.showdownId + '.json') }); }
  }
  let done = 0;
  async function worker() {
    while (jobs.length) {
      const j = jobs.shift();
      const txt = await get(j.u, true);
      JSON.parse(txt);  // 깨진 응답이면 여기서 실패
      fs.writeFileSync(j.f, txt);
      if (++done % 100 === 0) console.log('  ' + done + '개 받음');
      await sleep(120);
    }
  }
  const total = jobs.length;
  await Promise.all([worker(), worker(), worker()]);  // 동시 3개까지만 (원본 사이트 부담 줄이기)
  // 전부 받은 뒤에만 교체
  for (const dir of ['rows', 'rowsD']) {
    fs.rmSync(path.join(DATA, dir), { recursive: true, force: true });
    fs.renameSync(path.join(DATA, dir + '.tmp'), path.join(DATA, dir));
  }
  console.log('rows', fs.readdirSync(path.join(DATA, 'rows')).length, 'rowsD', fs.readdirSync(path.join(DATA, 'rowsD')).length, '(요청 ' + total + ')');
}

module.exports = { fetchIndex, fetchRows };
if (require.main === module) {
  (async () => {
    const idx = await fetchIndex();
    console.log('index', idx.generatedAt, idx.dataVersion, 'pokemon', idx.pokemon.length);
    if (!process.argv.includes('--index-only')) await fetchRows(idx);
  })().catch(e => { console.error(e); process.exit(1); });
}
