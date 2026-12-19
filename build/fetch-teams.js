// 현시점 레귤레이션 실제 대회 파티 받아오기 (Limitless 공개 API)
// 사용: node fetch-teams.js  →  <데이터 폴더>/teams.json  (build-web.js 가 읽어서 번들에 넣음)
// 대상: 레귤레이션 시작일 이후 · 참가 16명 이상 · 이름에 이전 레귤레이션(M-C 등) 표시가 없는 VGC 대회
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = process.env.CDL_DATA || path.join(__dirname, 'data');
const REG = 'M-D', SINCE = '2026-12-02', MIN_PLAYERS = 16;
const API = 'https://play.limitlesstcg.com/api';
const SETTLE_H = 48;   // 시작하고 이만큼 지난 뒤에 받은 순위는 확정으로 보고 다시 받지 않음
const OLD_REG = /\bM-?[ABC]\b|Reg\.?\s*M-?[ABC]\b|REG\s*M[ABC]\b/i;

const sleep = ms => new Promise(res => setTimeout(res, ms));
// 연결 끊김·서버 오류·요청 제한(429)은 기다렸다 다시 시도 (2·4·8·16초, 429면 Retry-After 만큼 — 이 사이트는 5분에 50번까지라 최대 5분 남짓)
async function get(url) {
  let last = '';
  for (let i = 0; i < 5; i++) {
    let wait = 2000 * 2 ** i;
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'champions-deck-lab-fetch' }, signal: AbortSignal.timeout(30000) });
      if (r.ok) return r.json();
      last = 'HTTP ' + r.status;
      if (r.status === 404) break;
      const ra = +r.headers.get('retry-after'); if (r.status === 429 && ra > 0) wait = Math.min(310000, (ra + 1) * 1000);
    } catch (e) { last = e.message; }
    if (i < 4) await sleep(wait);
  }
  throw new Error('fetch failed ' + url + ' (' + last + ')');
}

(async () => {
  // 지난번 결과: 끝난 대회 순위는 바뀌지 않으므로, 이번에 못 받은 대회는 지난번 것을 그대로 씀
  const OUT = path.join(SRC, 'teams.json');
  let prev = null; try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); if (prev.regulation !== REG || prev.since !== SINCE) prev = null; } catch (e) { }
  const prevEv = {}; if (prev) for (const e of prev.events) prevEv[e.id] = e;
  const list = [];
  try {
  for (let page = 1; page <= 30; page++) {   // 시작일에 닿으면 멈춤 (30쪽 = 1500개는 안전 한도)
    const t = await get(`${API}/tournaments?game=VGC&limit=50&page=${page}`);
    if (!t.length) break;
    list.push(...t);
    if (t[t.length - 1].date.slice(0, 10) < SINCE) break;
  }
  } catch (e) {
    if (!prev) throw e;
    console.log('::warning::대회 목록을 못 받음 (' + e.message + ') — 지난번 대회 파티를 그대로 씀');
    return;
  }
  let failed = 0, streak = 0;   // 3번 연속 실패하면 사이트가 안 되는 것으로 보고 나머지는 바로 지난번 것 사용 (실행 시간 제한)
  const events = list.filter(t => t.date.slice(0, 10) >= SINCE && t.players >= MIN_PLAYERS && !OLD_REG.test(t.name) && (t.format === 'CUSTOM' || t.format === 'M-C' || /M-?D/i.test(t.name)));
  const out = { regulation: REG, since: SINCE, fetched: new Date().toISOString(), source: 'Limitless (play.limitlesstcg.com)', events: [] };
  // 확정된 대회인지: 시작 48시간 뒤에 받은 것 + 참가 인원 그대로 + 파티가 있음. got(받은 시각)이 없는 예전 보관본은 다시 받음
  const settled = ev => { const p = prevEv[ev.id]; return !!p && !!p.got && p.teams.length > 0 && p.players === ev.players && Date.parse(p.got) - Date.parse(ev.date) >= SETTLE_H * 3600e3; };
  let reused = 0;
  for (const ev of events) {
    let st;
    if (settled(ev)) { out.events.push(Object.assign({}, prevEv[ev.id], { name: ev.name, date: ev.date.slice(0, 10) })); reused++; continue; }
    try { if (streak >= 3) throw new Error('연속 실패로 생략'); st = await get(`${API}/tournaments/${ev.id}/standings`); streak = 0; await sleep(200); }
    catch (e) {
      failed++; streak++;
      if (prevEv[ev.id]) { out.events.push(prevEv[ev.id]); console.log(ev.date.slice(0, 10), ev.name, '→ 못 받음, 지난번 것 사용'); }
      else console.log(ev.date.slice(0, 10), ev.name, '→ 못 받음, 건너뜀 (' + e.message + ')');
      continue;
    }
    const teams = st.filter(p => Array.isArray(p.decklist) && p.decklist.length === 6 && p.record).map(p => ({
      placing: p.placing, player: p.name, w: p.record.wins, l: p.record.losses, t: p.record.ties,
      team: p.decklist.map(m => ({ id: m.id, name: m.name, item: m.item || '', ability: m.ability || '', nature: m.nature || '', moves: m.attacks || [] }))
    }));
    out.events.push({ id: ev.id, name: ev.name, date: ev.date.slice(0, 10), players: ev.players, got: new Date().toISOString(), teams });
    console.log(ev.date.slice(0, 10), ev.players, ev.name, '→', teams.length);
  }
  // 절반 넘게 실패하면 접속 문제로 보고, 지난번 결과가 있으면 그대로 둠
  if (prev && failed > (events.length - reused) / 2 && failed > 2) { console.log('::warning::대회 ' + failed + '/' + (events.length - reused) + '개를 못 받음 — 지난번 대회 파티를 그대로 씀'); return; }
  if (!out.events.length && events.length) throw new Error('대회 파티를 하나도 못 받음');
  if (failed) console.log('::warning::대회 ' + failed + '개를 못 받음 (지난번 것 사용 또는 건너뜀)');
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log('events', out.events.length, 'teams', out.events.reduce((a, e) => a + e.teams.length, 0), '(보관본', reused + ', 새로 받음', (out.events.length - reused) + ')');
})().catch(e => { console.error(e); process.exit(1); });
