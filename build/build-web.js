// Champions Deck Lab 웹판 번들 생성기
// 사용: node build-web.js  →  ../cdl.js, ../img/p/*.png, ../img/i/*.png, ../index.html
// 데이터 입력은 데스크톱판과 같은 생성 결과(roster-data / calc-data / calc-extra)와 배틀 데이터 원본(rows, rowsD)을 그대로 씁니다.
// (매일 자동 업데이트: update.js 가 data/ 를 새로 받아 이 파일을 실행)
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const SRC = process.env.CDL_DATA || path.join(HERE, 'data');
const OUT = path.join(HERE, '..');
const norm = s => String(s).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^\uFEFF/, '');
const lines = f => read(f).split(/\r?\n/).filter(l => l !== '');

// 챔피언스에서 본가와 다른 값 (champions.json) — moves.csv·계산기 기술에 덮어씀
const CH = JSON.parse(read('champions.json'));
const TYPE_ID = { Normal: 1, Fighting: 2, Flying: 3, Poison: 4, Ground: 5, Rock: 6, Bug: 7, Ghost: 8, Steel: 9, Fire: 10, Water: 11, Grass: 12, Electric: 13, Psychic: 14, Ice: 15, Dragon: 16, Dark: 17, Fairy: 18 };
function csv(f) {
  const rows = csv0(f);
  if (f === 'moves.csv') rows.forEach(r => { const c = CH.moves[norm(r.identifier)]; if (!c) return; if (c.power) r.power = String(c.power); if (c.acc) r.accuracy = String(c.acc); if (c.type) r.type_id = String(TYPE_ID[c.type]); });
  return rows;
}
function csv0(f) {
  const ls = lines(f); const head = ls[0].split(',');
  return ls.slice(1).map(l => {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (q) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
    }
    out.push(cur);
    const o = {}; head.forEach((h, i) => o[h] = out[i]); return o;
  });
}

// ── 1. 데스크톱판 데이터 (그대로) ──
const roster = lines('roster-data.txt');
const calcAll = lines('calc-data.txt').concat(lines('calc-extra.txt'));
const calc = []; let sec = '';
const sprites = {}, icons = {};
for (const l of calcAll) {
  if (l.startsWith('#')) { sec = l; if (sec !== '#SPRITES' && sec !== '#ITEMICONS') calc.push(l); continue; }
  const bar = l.indexOf('|');
  if (sec === '#SPRITES') sprites[l.slice(0, bar)] = l.slice(bar + 1);
  else if (sec === '#ITEMICONS') icons[l.slice(0, bar)] = l.slice(bar + 1);
  else calc.push(sec === '#MOVES' ? champMove(l) : l);
}
function champMove(l) {
  const f = l.split('|'), c = Object.assign({ flags: CH.flags[f[0]] }, CH.moves[f[0]]);
  if (c.type) f[2] = c.type; if (c.power) f[3] = String(c.power); if (c.acc) f[5] = String(c.acc); if (c.flags) f[8] = c.flags; if (c.sec) f[11] = '1';
  return f.join('|');
}

// ── 2. 해설 사전: Program.template.cs 의 Notes 에서 그대로 추출 ──
// 데스크톱 원본(저장소 밖 ../../data-src)이 있으면 거기서 뽑아 data/notes.json 을 새로 쓰고, 없으면(자동 업데이트 서버) notes.json 을 씀
const TEMPLATE = process.env.CDL_TEMPLATE || path.join(HERE, '..', '..', 'data-src', 'Program.template.cs');
const cs = fs.existsSync(TEMPLATE) ? fs.readFileSync(TEMPLATE, 'utf8').replace(/^﻿/, '') : null;
function dict(name) {
  const start = cs.indexOf('Dictionary<string, string> ' + name + ' = new');
  if (start < 0) throw new Error('dict ' + name);
  const end = cs.indexOf('};', start);
  const body = cs.slice(start, end);
  const o = {}; const re = /\{\s*"((?:[^"\\]|\\.)*)",\s*"((?:[^"\\]|\\.)*)"\s*\}/g; let m;
  while ((m = re.exec(body))) o[m[1]] = m[2].replace(/\\"/g, '"');
  return o;
}
const notes = cs ? { ab: dict('Abilities'), st: dict('StatusMoves'), at: dict('AttackMoves'), it: dict('Items') } : JSON.parse(read('notes.json'));
for (const k in CH.notes) Object.assign(notes[k], CH.notes[k]);   // 챔피언스에서 바뀐 효과 설명
if (cs) fs.writeFileSync(path.join(SRC, 'notes.json'), JSON.stringify(notes, null, 0).replace(/","/g, '",\n"'));

// ── 3. 배틀 데이터(사용률) 한국어화 ──
const moveKo = {}, abilKo = {}, natKo = {};
{ const en = {}, ko = {}; for (const r of csv('move_names.csv')) { if (r.local_language_id === '9') en[r.move_id] = r.name; else if (r.local_language_id === '3') ko[r.move_id] = r.name; } for (const id in en) if (ko[id]) moveKo[norm(en[id])] = ko[id]; }
{ const en = {}, ko = {}; for (const r of csv('ability_names.csv')) { if (r.local_language_id === '9') en[r.ability_id] = r.name; else if (r.local_language_id === '3') ko[r.ability_id] = r.name; } for (const id in en) if (ko[id]) abilKo[norm(en[id])] = ko[id]; }
{ const ident = {}; for (const r of csv('natures.csv')) ident[r.id] = r.identifier; for (const r of csv('nature_names.csv')) if (r.local_language_id === '3') natKo[norm(ident[r.nature_id])] = r.name; }
const calcAbil = {}, calcItem = {}, calcMove = {}, stoneDex = {};   // stoneDex: 메가스톤 → 주인 전국도감 번호 (계산기와 같은 대응표)
{ let s = ''; for (const l of calc) { if (l.startsWith('#')) { s = l; continue; } const f = l.split('|'); if ((s === '' || s === '#MOVES') && f.length > 8) calcMove[f[0]] = 1; if (s === '#ABILITIES') calcAbil[f[0]] = f[1]; if (s === '#STONES') stoneDex[f[0]] = f[1]; if (s === '#ITEMS') calcItem[f[0]] = f[1]; } }
// 새 데이터에 해설이 아직 없는 특성·도구가 나오면 게임 속 공식 설명(PokeAPI, calc-extra)으로 채움 → 매일 업데이트가 멈추지 않게
const notesFilled = [];
{
  const txt = { '#ABILITYTEXT': {}, '#ITEMTEXT': {} }; let s = '';
  for (const l of calc) { if (l.startsWith('#')) { s = l; continue; } if (txt[s]) { const b = l.indexOf('|'); txt[s][l.slice(0, b)] = l.slice(b + 1); } }
  const rosterText = roster.join('\n');
  for (const [tab, ko, t] of [[notes.ab, calcAbil, txt['#ABILITYTEXT']], [notes.it, calcItem, txt['#ITEMTEXT']]])
    for (const en in ko) {
      const k = ko[en];
      if (k && t[en] && !Object.prototype.hasOwnProperty.call(tab, k) && rosterText.includes(k) && !(tab === notes.it && /나이트[XYZ]?$/.test(k))) { tab[k] = t[en].replace(/\s+/g, ' ').trim(); notesFilled.push(k); }
    }
}
const statKo = { 'HP': 0, 'Attack': 1, 'Defense': 2, 'Sp. Atk': 3, 'Sp. Def': 4, 'Speed': 5 };
// 기술 타입·분류 (변화기 포함): PokeAPI moves.csv
const TYPE_EN = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
const PK_TYPE = { 1: 'Normal', 2: 'Fighting', 3: 'Flying', 4: 'Poison', 5: 'Ground', 6: 'Rock', 7: 'Bug', 8: 'Ghost', 9: 'Steel', 10: 'Fire', 11: 'Water', 12: 'Grass', 13: 'Electric', 14: 'Psychic', 15: 'Ice', 16: 'Dragon', 17: 'Dark', 18: 'Fairy' };
const moveMeta = {};
{ const en = {}; for (const r of csv('move_names.csv')) if (r.local_language_id === '9') en[r.move_id] = r.name; for (const r of csv('moves.csv')) if (en[r.id]) moveMeta[norm(en[r.id])] = [TYPE_EN.indexOf(PK_TYPE[r.type_id]), +r.damage_class_id]; }

const idx = JSON.parse(read('index.json'));
const byName = {};
for (const p of idx.pokemon) for (const n of [p.name, p.battleName, p.showdownName, p.showdownId]) if (n) byName[norm(n)] = p.showdownId;
const rosterIds = new Set(roster.map(l => l.split('|')[0]));

const missing = new Set();
function usage(dir) {
  const out = {};
  for (const f of fs.readdirSync(path.join(SRC, dir))) {
    if (!f.endsWith('.json')) continue;
    const j = JSON.parse(fs.readFileSync(path.join(SRC, dir, f), 'utf8').replace(/^\uFEFF/, ''));
    const id = j.showdownId;
    if (!rosterIds.has(id)) { missing.add('notinroster:' + id); continue; }
    // 현재 시즌 집계는 j.rows, 이전 시즌 일간 데이터는 j.daily[0].rows
    const day = !Array.isArray(j.rows) && Array.isArray(j.daily) && j.daily.length ? j.daily[0] : null;
    const rows = day ? day.rows : j.rows;
    if (!Array.isArray(rows)) { missing.add('norows:' + dir + '/' + id); continue; }
    const u = { s: day ? day.season || j.season : j.season, d: day ? day.date : null, mv: [], it: [], ab: [], na: [], sp: [], mt: [] };
    for (const r of rows) {
      const p = r.percentage_value == null ? null : Math.round(r.percentage_value * 10) / 10;
      switch (r.category) {
        case 'move': { const k = norm(r.name); if (!moveKo[k]) missing.add('move:' + r.name); const mm = moveMeta[k] || [-1, 0]; u.mv.push([moveKo[k] || r.name, p, mm[0], mm[1]]); break; }
        case 'held_item': { const k = norm(r.name) === 'leek' ? 'leek' : norm(r.name); if (!calcItem[k]) missing.add('item:' + r.name); u.it.push([calcItem[k] || r.name, p, k]); break; }
        case 'ability': { const k = norm(r.name); const ko = calcAbil[k] || abilKo[k]; if (!ko) missing.add('ability:' + r.name); u.ab.push([ko || r.name, p, k]); break; }
        case 'stat_alignment': { const k = norm(r.name); if (!natKo[k]) missing.add('nature:' + r.name); u.na.push([natKo[k] || r.name, p, r.stat_up in statKo ? statKo[r.stat_up] : -1, r.stat_down in statKo ? statKo[r.stat_down] : -1]); break; }
        case 'stat_points': u.sp.push([+r.hp_points || 0, +r.attack_points || 0, +r.defense_points || 0, +r.sp_atk_points || 0, +r.sp_def_points || 0, +r.speed_points || 0, p]); break;
        case 'teammate': { const t = byName[norm(r.name)]; if (!t || !rosterIds.has(t)) missing.add('mate:' + r.name); else u.mt.push(t); break; }
      }
    }
    out[id] = u;
  }
  return out;
}
const use = { S: usage('rows'), D: usage('rowsD') };

// ── 3-1. 파티 직접 짜기용: 변화기 배우는 목록 · 역할 태그 기술 (대회 파티 encode 와 같은 규칙) ──
const moveRow = {}; { const en = {}; for (const r of csv('move_names.csv')) if (r.local_language_id === '9') en[r.move_id] = r.name; for (const r of csv('moves.csv')) if (en[r.id]) moveRow[norm(en[r.id])] = r; }
const L = a => new Set(a);
const TAGS = [['H', L(['stealthrock', 'spikes', 'toxicspikes', 'stickyweb'])], ['P', L(['uturn', 'voltswitch', 'flipturn', 'partingshot', 'teleport', 'chillyreception', 'shedtail'])],
  ['S', L(['swordsdance', 'dragondance', 'nastyplot', 'calmmind', 'bulkup', 'quiverdance', 'shellsmash', 'irondefense', 'curse', 'bellydrum', 'coil', 'shiftgear', 'tidyup', 'victorydance', 'agility', 'rockpolish', 'tailglow', 'geomancy', 'workup', 'growth', 'autotomize', 'cottonguard', 'acidarmor', 'amnesia', 'filletaway', 'clangoroussoul', 'noretreat'])],
  ['R', L(['recover', 'roost', 'slackoff', 'softboiled', 'moonlight', 'morningsun', 'synthesis', 'strengthsap', 'wish', 'rest', 'shoreup', 'milkdrink', 'healorder', 'junglehealing', 'lifedew', 'painsplit'])],
  ['T', L(['trickroom'])], ['V', L(['willowisp', 'toxic', 'thunderwave', 'yawn', 'spore', 'sleeppowder', 'hypnosis', 'glare', 'nuzzle', 'stunspore', 'encore', 'taunt'])],
  ['X', L(['rapidspin', 'defog', 'mortalspin', 'courtchange'])], ['F', L(['fakeout', 'firstimpression'])], ['Y', L(['followme', 'ragepowder', 'spotlight'])],
  ['Q', L(['tailwind', 'icywind', 'electroweb', 'thunderwave', 'bulldoze', 'rocktomb', 'glare', 'nuzzle'])], ['K', L(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark', 'obstruct'])]];
const weatherMv = { sunnyday: 'sun', raindance: 'rain', sandstorm: 'sand', snowscape: 'snow', chillyreception: 'snow' };
const build = { stm: [], learn: {}, tags: TAGS.map(([t, set]) => [t, [...set].map(k => moveKo[k]).filter(Boolean)]), wx: {} };
for (const k in weatherMv) if (moveKo[k]) build.wx[moveKo[k]] = weatherMv[k];
// 배틀 시뮬레이터: 공격기 추가 효과 (PokeAPI move_meta.csv) — 계산기 id → [상태 이상, 확률 %, 풀죽음 확률 %] · 얼음을 녹이는 기술
{
  const meta = {}; for (const r of csv('move_meta.csv')) meta[r.move_id] = r;
  const statCh = {}; for (const r of csv('move_meta_stat_changes.csv')) (statCh[r.move_id] = statCh[r.move_id] || []).push(r);
  const AIL = { 1: 'par', 2: 'slp', 3: 'frz', 4: 'brn', 5: 'psn', 6: 'conf' };
  build.sec = {};
  for (const k in moveRow) {
    const r = moveRow[k], m = meta[r.id], ch = CH.moves[k] || {};
    if (ch.sec) { build.sec[k] = ch.sec; continue; }
    if (r.damage_class_id === '1' || !m) continue;
    let a = AIL[m.meta_ailment_id] || '', c = a ? +m.ailment_chance || +r.effect_chance || 100 : 0;
    if (a === 'psn' && r.effect_id === '203') a = 'tox';          // 독니: 맹독
    if (r.identifier === 'tri-attack') { a = 'tri'; c = +m.ailment_chance; } // 트라이어택: 마비·화상·얼음 중 하나
    const f = ch.flinch || +m.flinch_chance || 0;
    // 능력치 변화 (move_meta_stat_changes.csv): 분류 6 = 상대, 7 = 자신 · stat_id 2~6 → 공격~스피드(1~5), 명중·회피는 시뮬레이터에 없어서 뺌
    const sm = {}; (statCh[r.id] || []).forEach(x => { const i = +x.stat_id - 1; if (i >= 1 && i <= 5) sm[i] = +x.change; });
    const hasS = Object.keys(sm).length && (m.meta_category_id === '6' || m.meta_category_id === '7');
    const sc = hasS ? ch.statChance || +m.stat_chance || +r.effect_chance || 100 : 0;
    if ((a && c > 0) || f > 0 || hasS) build.sec[k] = hasS ? [a, a ? c : 0, f, sc, sm, m.meta_category_id === '6' ? 't' : 's'] : [a, c, f];
  }
  const fl = {}; for (const r of csv('move_flags.csv')) fl[r.identifier] = r.id;
  const byId = {}; for (const k in moveRow) byId[moveRow[k].id] = k;
  build.thaw = csv('move_flag_map.csv').filter(r => r.move_flag_id === fl.defrost && byId[r.move_id]).map(r => byId[r.move_id]);
}
{
  const stIdx = {}, ix = JSON.parse(read('index.json'));
  const ALIAS0 = { floette: 'floetteeternal', vivillon: 'vivillonfancy', maushold: 'mausholdfour', basculegionm: 'basculegion', indeedeem: 'indeedee', meowsticm: 'meowstic' };
  for (const p of ix.pokemon) {
    const sid = [p.showdownId, norm(p.showdownId), ALIAS0[norm(p.showdownId)]].find(x => x && rosterIds.has(x));
    if (!sid || build.learn[sid]) continue;
    const list = [];
    for (const en of p.learnableMoveNames || []) {
      const k = norm(en), r = moveRow[k];
      if (!r || r.damage_class_id !== '1' || !moveKo[k]) continue;
      if (!(k in stIdx)) { stIdx[k] = build.stm.length; build.stm.push([moveKo[k], TYPE_EN.indexOf(PK_TYPE[r.type_id]), +r.accuracy || 0, +r.priority || 0]); }
      if (list.indexOf(stIdx[k]) < 0) list.push(stIdx[k]);
    }
    build.learn[sid] = list.join(',');
  }
}

// ── 3-2. 실제 대회 파티 (fetch-teams.js 결과) → 덱스 세트 문자열 (gen.ps1 과 같은 규칙) ──
const tourn = { meta: null, events: [], teams: [] };
const dropped = {};
if (fs.existsSync(path.join(SRC, 'teams.json'))) {
  const tj = JSON.parse(read('teams.json'));
  const rosterLine = {}; for (const l of roster) { const f = l.split('|'); rosterLine[f[0]] = f; }
  const idxById = {}; for (const p of idx.pokemon) idxById[p.showdownId] = p;
  const natRow = {}; for (const r of csv('natures.csv')) natRow[norm(r.identifier)] = r;
  const weatherAb = { drought: 'sun', drizzle: 'rain', sandstream: 'sand', snowwarning: 'snow', orichalcumpulse: 'sun' };
  const abuserAb = { chlorophyll: 'sun', solarpower: 'sun', flowergift: 'sun', protosynthesis: 'sun', swiftswim: 'rain', raindish: 'rain', hydration: 'rain', sandrush: 'sand', sandforce: 'sand', sandveil: 'sand', slushrush: 'snow', icebody: 'snow', snowcloak: 'snow' };
  const ALIAS = { floette: 'floetteeternal', vivillon: 'vivillonfancy', maushold: 'mausholdfour', basculegionm: 'basculegion', indeedeem: 'indeedee', meowsticm: 'meowstic' };
  const style = sp => sp[1] >= 16 && sp[1] >= sp[3] ? 'P' : sp[3] >= 16 ? 'X' : 'D';
  const drop = why => { dropped[why] = (dropped[why] || 0) + 1; return null; };
  function encode(m) {
    let sid = norm(m.id); if (!rosterLine[sid] && ALIAS[sid]) sid = ALIAS[sid];
    if (!rosterLine[sid]) return drop('종:' + m.id);
    const f = rosterLine[sid], u = use.D[sid] || use.S[sid] || { mv: [], it: [], ab: [], na: [], sp: [] };
    const itK = norm(m.item), itemKo = m.item ? calcItem[itK] : '';
    if (m.item && !itemKo) return drop('도구:' + m.item);
    const abN = norm(m.ability), abKo = calcAbil[abN] || abilKo[abN];
    if (!abKo) return drop('특성:' + m.ability);
    const nr = natRow[norm(m.nature)], natureKo = natKo[norm(m.nature)];
    if (!nr || !natureKo) return drop('성격:' + m.nature);
    const mvIds = m.moves.map(norm);
    // 공격 기술은 계산기 데이터에 있어야 함 (진흙폭탄·아이스볼 등 로스터 세트에 없는 기술은 피해 계산 불가)
    if (mvIds.some(k => moveKo[k] && moveRow[k] && moveRow[k].damage_class_id !== '1' && !calcMove[k])) return drop('계산기에 없는 기술');
    if (mvIds.length < 1 || mvIds.some(k => !moveKo[k] || !moveRow[k])) return drop('기술:' + m.moves.filter(x => !moveKo[norm(x)]).join(','));
    // 메가스톤이면 메가 폼
    let name = f[2], types = f[3], ab = abKo, isMega = false, fst = f[6], megaAbN = '';
    const p = idxById[sid], forms = p && p.summary && p.summary.forms ? p.summary.forms.filter(x => /^Mega/.test(x.form_kind)) : [];
    const mm = /나이트([XYZ]?)$/.exec(itemKo || '');
    if (mm) {
      // 남의 메가스톤이거나 지역 폼(알로라 라이츄 등)이면 메가진화 불가 → 잘못 적힌 팀으로 보고 뺌
      if (stoneDex[itK] !== f[1] || /^(Alolan|Galarian|Hisuian|Paldean)/.test(p.summary.primary.form_kind || '')) return drop('메가스톤 주인 불일치');
    }
    if (mm && forms.length) {
      const suf = mm[1];
      const cand = forms.find(x => suf === 'Z' ? x.form_kind === 'Mega Z' : suf ? / [XY]$/.test(x.title) && x.title.endsWith(' ' + suf) : x.form_kind === 'Mega');
      if (!cand) return drop('메가폼:' + m.id + ' ' + m.item);
      isMega = true; name = '메가' + f[2].replace(/ \(.*\)$/, '') + suf; types = cand.types.join('/');
      fst = [cand.hp, cand.attack, cand.defense, cand.sp_attack, cand.sp_defense, cand.speed].join(',');
      megaAbN = norm(String(cand.abilities || '').split('|')[0]);
      const mk = calcAbil[megaAbN] || abilKo[megaAbN];
      if (!mk) return drop('메가특성:' + cand.abilities);
      if (mk !== ab) ab = ab + '→' + mk;
    }
    // 성격 보정 (natures.csv: 2 공격 3 방어 4 특공 5 특방 6 스피드)
    let nu = -1, nd = -1; if (nr.increased_stat_id !== nr.decreased_stat_id) { nu = +nr.increased_stat_id - 1; nd = +nr.decreased_stat_id - 1; }
    // SP: 대회 자료에 없으므로 배틀 데이터 채용 배분 중 성격과 맞는 첫 번째
    let spRow = u.sp.find(r => { const st = style(r); return nu === 1 ? st !== 'X' : nu === 3 ? st !== 'P' : true; }) || u.sp[0];
    const sp = spRow ? spRow.slice(0, 6) : [32, 0, 17, 0, 17, 0], spPct = spRow ? spRow[6] : -1;
    const st = style(sp);
    const tags = [];
    for (const [t, set] of TAGS) if (mvIds.some(k => set.has(k))) tags.push(t);
    if (mvIds.some(k => (moveRow[k].target_id === '9' || moveRow[k].target_id === '11') && moveRow[k].damage_class_id !== '1')) tags.push('G');
    if (abN === 'intimidate' || (isMega && megaAbN === 'intimidate')) tags.push('I');
    let wx = weatherAb[abN] || ''; if (!wx) for (const k of mvIds) if (weatherMv[k]) { wx = weatherMv[k]; break; }
    if (wx) tags.push('W' + wx);
    if (abuserAb[abN]) tags.push('A' + abuserAb[abN]);
    if (/^Choice/.test(m.item)) tags.push('C');
    if (m.item === 'Focus Sash') tags.push('L');
    const key = TAGS.map(([t, set]) => { const k = mvIds.find(x => set.has(x)); return k ? t + '=' + moveKo[k] : null; }).filter(Boolean);
    const pctOf = (arr, k) => { const r = arr.find(x => x[0] === k); return r && r[1] != null ? r[1] : -1; };
    const infos = mvIds.map(k => { const r = moveRow[k]; return [TYPE_EN[TYPE_EN.indexOf(PK_TYPE[r.type_id])], r.power || 0, r.accuracy || 0, r.priority, r.damage_class_id, pctOf(u.mv, moveKo[k])].join(','); });
    const itPct = (u.it.find(x => x[2] === itK) || [])[1]; const naPct = pctOf(u.na, natureKo); const abPct = pctOf(u.ab, abKo);
    return { sid, dex: f[1], item: itemKo, isMega, s: [name, types, ab, itemKo, natureKo, sp.join(','), mvIds.map(k => moveKo[k]).join('/'), tags.join(','), st, isMega ? 1 : 0, key.join(';'),
      infos.join('~'), [abPct, itPct == null ? -1 : itPct, naPct, spPct].join(','), fst, nu + ',' + nd].join('^') };
  }
  tourn.meta = { reg: tj.regulation, since: tj.since, fetched: tj.fetched.slice(0, 10), fetchedAt: tj.fetched, source: tj.source };
  tj.events.forEach(ev => {
    const ei = tourn.events.length; let used = 0;
    ev.teams.forEach(t => {
      const sets = t.team.map(encode);
      if (sets.some(x => !x)) return;
      if (new Set(sets.map(x => x.dex)).size !== 6) return drop('종 중복');
      const its = sets.map(x => x.item).filter(Boolean); if (new Set(its).size !== its.length) return drop('도구 중복');
      tourn.teams.push({ e: ei, rk: t.placing, who: String(t.player || '').replace(/\s*\b(undefined|null)\b/g, '').trim() || '(이름 없음)', w: t.w, l: t.l, t: t.t, ids: sets.map(x => x.sid), sets: sets.map(x => x.s) });
      used++;
    });
    tourn.events.push({ name: ev.name, date: ev.date, players: ev.players, n: used });
  });
  // 승률 좋은 파티만: 5판 이상 · 승률 65% 이상 → 승률 하한(윌슨 90%) 높은 순 최대 150개
  const wilson = (w, n) => { if (!n) return 0; const z = 1.2816, p = w / n; return (p + z * z / (2 * n) - z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n); };
  tourn.total = tourn.teams.length;
  tourn.teams.forEach(t => { const n = t.w + t.l + t.t; t.sc = Math.round(wilson(t.w + t.t / 2, n) * 1000) / 1000; });
  tourn.teams = process.env.CDL_ALL_TEAMS ? tourn.teams : tourn.teams.filter(t => t.w + t.l >= 5 && t.w / (t.w + t.l) >= 0.65).sort((a, b) => b.sc - a.sc || b.w - a.w).slice(0, 150);   // CDL_ALL_TEAMS=1: 전부 넣어 점검용
}

// ── 4. 이미지 파일 ──
fs.mkdirSync(path.join(OUT, 'img', 'p'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'img', 'i'), { recursive: true });
for (const k in sprites) fs.writeFileSync(path.join(OUT, 'img', 'p', k + '.png'), Buffer.from(sprites[k], 'base64'));
for (const k in icons) fs.writeFileSync(path.join(OUT, 'img', 'i', k + '.png'), Buffer.from(icons[k], 'base64'));

// ── 5. 번들 ──
const data = { roster, calc, notes, use, tourn, build, sprites: Object.keys(sprites), icons: Object.keys(icons) };
// 시즌·집계일은 받아 온 배틀 데이터(index.json)에서, 레귤레이션은 대회 자료에서 채움 (매일 자동 업데이트 때 날짜가 저절로 바뀜)
const kstDate = iso => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10);
const metaAuto = {
  season: /^M(\d+)$/.test(idx.battleDataFolders[0]) ? 'M-' + idx.battleDataFolders[0].slice(1) : null,
  dataDate: kstDate(idx.generatedAt),  // 한국 날짜 (원본은 UTC라 하루 늦게 보일 수 있음)
  regulation: tourn.meta && tourn.meta.reg || null
};
let core = fs.readFileSync(path.join(HERE, 'core.js'), 'utf8');
for (const k in metaAuto) {
  if (!metaAuto[k]) continue;
  const re = new RegExp('(\\b' + k + ': )"[^"]*"');
  if (!re.test(core)) throw new Error('META.' + k + ' not found in core.js');
  core = core.replace(re, '$1' + JSON.stringify(metaAuto[k]));
}
core = core.replace(/(\bdataDate: "[^"]*")/, '$1, dataTime: ' + JSON.stringify(new Date(Date.parse(idx.generatedAt) + 9 * 3600e3).toISOString().slice(11, 16)) + ', dataVersion: ' + JSON.stringify(idx.dataVersion) + ', teamsDate: ' + JSON.stringify(tourn.meta && tourn.meta.fetchedAt ? kstDate(tourn.meta.fetchedAt) : ''));
const app = [core, fs.readFileSync(path.join(HERE, 'ui.js'), 'utf8')].join('\n');
const cssLight = fs.readFileSync(path.join(HERE, 'app.css'), 'utf8');
const css = cssLight + require('./dark-css.js')(cssLight);  // 다크 모드 규칙은 app.css에서 자동 생성
const bundle = '/* Champions Deck Lab 웹판 — 팬 메이드 · Battle data provided by Pokémon Champions Battle Data · 그림 PokeAPI */\n' +
  '(function(){"use strict";\nvar DATA=' + JSON.stringify(data) + ';\nvar CSS=' + JSON.stringify(css) + ';\n' + app + '\n})();\n';
fs.writeFileSync(path.join(OUT, 'cdl.js'), bundle);
fs.writeFileSync(path.join(OUT, 'index.html'),
  '<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Champions Deck Lab — 포켓몬 챔피언스 파티·배틀 데이터·데미지 계산·배틀 시뮬레이터 (팬 메이드)</title>\n' +
  '<style>body{margin:0;background:#eef0f4;font-family:sans-serif}.post-body{max-width:860px;margin:24px auto;background:#fff;padding:20px;border-radius:8px}</style></head>\n' +
  '<body><div class="post-body">\n<div id="cdl-app"></div>\n<script src="cdl.js"></script>\n</div></body></html>\n');
console.log('roster', roster.length, 'calc lines', calc.length, 'sprites', Object.keys(sprites).length, 'icons', Object.keys(icons).length);
console.log('usage S', Object.keys(use.S).length, 'D', Object.keys(use.D).length);
console.log('notes', Object.keys(notes.ab).length, Object.keys(notes.st).length, Object.keys(notes.at).length, Object.keys(notes.it).length);
console.log('cdl.js', Math.round(bundle.length / 1024) + 'KB');
console.log('missing:', [...missing].sort().join(' | ') || 'none');
console.log('tournament teams', tourn.teams.length, '/', tourn.total, 'best', tourn.teams.slice(0, 3).map(t => t.w + '-' + t.l + ' ' + t.sc).join(' '), 'worst kept', tourn.teams.length ? tourn.teams[tourn.teams.length - 1].w + '-' + tourn.teams[tourn.teams.length - 1].l : '', 'events', tourn.events.length, 'dropped', JSON.stringify(dropped));
console.log('해설 없음 → 게임 설명으로 채움:', notesFilled.join(', ') || '없음');
