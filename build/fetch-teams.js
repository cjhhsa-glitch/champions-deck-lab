// 현시점 레귤레이션 실제 대회 파티 받아오기 (Limitless 공개 API)
// 사용: node fetch-teams.js  →  <데이터 폴더>/teams.json  (build-web.js 가 읽어서 번들에 넣음)
// 대상: 레귤레이션 시작일 이후 · 참가 16명 이상 · 이름에 이전 레귤레이션(M-C 등) 표시가 없는 VGC 대회
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = process.env.CDL_DATA || path.join(__dirname, 'data');
const REG = 'M-D', SINCE = '2026-12-02', MIN_PLAYERS = 16;
const API = 'https://play.limitlesstcg.com/api';
const OLD_REG = /\bM-?[ABC]\b|Reg\.?\s*M-?[ABC]\b|REG\s*M[ABC]\b/i;

async function get(url) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': 'champions-deck-lab-fetch' } });
    if (r.ok) return r.json();
    await new Promise(res => setTimeout(res, 1500));
  }
  throw new Error('fetch failed ' + url);
}

(async () => {
  const list = [];
  for (let page = 1; page <= 6; page++) {
    const t = await get(`${API}/tournaments?game=VGC&limit=50&page=${page}`);
    if (!t.length) break;
    list.push(...t);
    if (t[t.length - 1].date.slice(0, 10) < SINCE) break;
  }
  const events = list.filter(t => t.date.slice(0, 10) >= SINCE && t.players >= MIN_PLAYERS && !OLD_REG.test(t.name) && (t.format === 'CUSTOM' || t.format === 'M-C' || /M-?D/i.test(t.name)));
  const out = { regulation: REG, since: SINCE, fetched: new Date().toISOString(), source: 'Limitless (play.limitlesstcg.com)', events: [] };
  for (const ev of events) {
    const st = await get(`${API}/tournaments/${ev.id}/standings`);
    const teams = st.filter(p => Array.isArray(p.decklist) && p.decklist.length === 6 && p.record).map(p => ({
      placing: p.placing, player: p.name, w: p.record.wins, l: p.record.losses, t: p.record.ties,
      team: p.decklist.map(m => ({ id: m.id, name: m.name, item: m.item || '', ability: m.ability || '', nature: m.nature || '', moves: m.attacks || [] }))
    }));
    out.events.push({ id: ev.id, name: ev.name, date: ev.date.slice(0, 10), players: ev.players, teams });
    console.log(ev.date.slice(0, 10), ev.players, ev.name, '→', teams.length);
  }
  fs.writeFileSync(path.join(SRC, 'teams.json'), JSON.stringify(out));
  console.log('events', out.events.length, 'teams', out.events.reduce((a, e) => a + e.teams.length, 0));
})().catch(e => { console.error(e); process.exit(1); });
