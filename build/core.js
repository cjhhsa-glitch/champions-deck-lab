// ───────────── Champions Deck Lab 웹판: 계산·데이터 (데스크톱판 Program.cs 를 그대로 옮김) ─────────────
var TYPE_EN = ["Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"];
var TYPE_KO = ["노말", "불꽃", "물", "전기", "풀", "얼음", "격투", "독", "땅", "비행", "에스퍼", "벌레", "바위", "고스트", "드래곤", "악", "강철", "페어리"];
var TYPE_COLOR = ["#9fa19f", "#e62829", "#2980ef", "#e0ae00", "#3fa129", "#3dc7ef", "#ff8000", "#9141cb", "#915121", "#81b9ef", "#ef4179", "#91a119", "#afa981", "#704170", "#5060e1", "#624d4e", "#60a1b8", "#ef70ef"];
// 행 = 공격 타입, 열 = 방어 타입. 2 효과 굉장, h 효과 별로, 0 효과 없음
var CHART = ["111111111111h011h1", "1hh122111112h1h121", "12h1h111211121h111", "112hh111021111h111", "1h21h11h2h1h21h1h1", "1hh12h1122111121h1",
  "2111121h1hhh20122h", "1111211hh111hh1102", "1212h112101h211121", "111h21211112h111h1", "1111112211h11110h1", "1h1121hh1h211h12hh",
  "121112h1h2121111h1", "011111111121121h11", "1111111111111121h0", "111111h11121121h1h", "1hhh121111112111h2", "1h11112h11111122h1"];
var STAT = ["HP", "공격", "방어", "특공", "특방", "스피드"];
var NATURES = ["노력", "외로움", "용감", "고집", "개구쟁이", "대담", "온순", "무사태평", "장난꾸러기", "촐랑", "겁쟁이", "성급", "성실", "명랑", "천진난만", "조심", "의젓", "냉정", "수줍음", "덜렁", "차분", "얌전", "건방", "신중", "변덕"];
var NAT_UP = [-1, 1, 1, 1, 1, 2, -1, 2, 2, 2, 5, 5, -1, 5, 5, 3, 3, 3, -1, 3, 4, 4, 4, 4, -1];
var NAT_DOWN = [-1, 2, 5, 3, 4, 1, -1, 5, 3, 4, 1, 2, -1, 3, 4, 1, 2, 5, -1, 4, 1, 2, 5, 3, -1];
var SP_TOTAL = 66, SP_PER_STAT = 32;
var META = {
  baseDate: "2026-12-03", season: "M-9", regulation: "M-D", dataDate: "2026-12-03", officialCount: 288,
  official1: "https://champions-news.pokemon-home.com/ko/page/884.html",
  official2: "https://champions-news.pokemon-home.com/ko/page/878.html",
  battleDataUrl: "https://championsbattledata.com",
  attribution: "Battle data provided by Pokémon Champions Battle Data"
};

function tIdx(en) { return TYPE_EN.indexOf(en); }
function eff(a, d) { var c = CHART[a][d]; return c === "2" ? 2 : c === "h" ? 0.5 : c === "0" ? 0 : 1; }
function defense(types, levitate) {
  var r = [];
  for (var a = 0; a < 18; a++) { var m = 1; for (var i = 0; i < types.length; i++) m *= eff(a, types[i]); if (levitate && a === 8) m = 0; r.push(m); }
  return r;
}
function R18() { var r = []; for (var i = 0; i < 18; i++) r.push(i); return r; }
function uniq(a) { var o = []; a.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
function sum(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
function fmt1(p) { return String(Math.round(p * 10) / 10); }
function pct(p) { return p < 0 ? "집계 없음" : fmt1(p) + "%"; }
function ratio(x) { return Math.round(x * 100) + "%"; }
function typesKo(ts) { return uniq(ts).map(function (t) { return TYPE_KO[t]; }).join("·"); }
function classKo(c) { return c === 2 ? "물리" : c === 3 ? "특수" : "변화"; }
var PARTICLE = ["를", "을", "를", "을", "을", "를"];
// 정렬: 키 함수 목록 [f, desc] — 안정 정렬(LINQ OrderBy/ThenBy 와 같음)
function orderBy(arr, keys) {
  return arr.map(function (x, i) { return [x, i]; }).sort(function (p, q) {
    for (var k = 0; k < keys.length; k++) {
      var a = keys[k][0](p[0]), b = keys[k][0](q[0]);
      if (a !== b) return (a < b ? -1 : 1) * (keys[k][1] ? -1 : 1);
    }
    return p[1] - q[1];
  }).map(function (p) { return p[0]; });
}

// 한국어 조사: 받침에 맞춰 이/가, 을/를, 은/는, 과/와, 으로/로 (괄호 안 설명은 건너뜀)
function jo(w, pair) {
  var p = pair.split("/");
  var core = w.replace(/\s+$/, "");
  while (core.endsWith(")") && core.lastIndexOf("(") > 0) core = core.slice(0, core.lastIndexOf("(")).replace(/\s+$/, "");
  var c = core.length > 0 ? core.charCodeAt(core.length - 1) : 32, has = false, rieul = false;
  if (c >= 0xAC00 && c <= 0xD7A3) { var f = (c - 0xAC00) % 28; has = f !== 0; rieul = f === 8; }
  else if (c >= 48 && c <= 57) { var ch = String.fromCharCode(c); has = "013678".indexOf(ch) >= 0; rieul = "178".indexOf(ch) >= 0; }
  if (p[0] === "으로") return w + (has && !rieul ? "으로" : "로");
  return w + (has ? p[0] : p[1]);
}

// ───────────── 세트(Mon) ─────────────
function Mon() {
  this.format = "S"; this.tags = new Set(); this.keyMoves = {}; this.infos = [];
  this.abilityPct = -1; this.itemPct = -1; this.naturePct = -1; this.spPct = -1; this.formStats = null; this.natUp = -1; this.natDown = -1;
}
Mon.prototype.final = function (i) {
  if (!this.formStats || !this.sp) return 0;
  var v = this.formStats[i] + this.sp[i];
  if (i === 0) return v;
  if (i === this.natUp) return Math.floor(v * 11 / 10);
  if (i === this.natDown) return Math.floor(v * 9 / 10);
  return v;
};
Mon.prototype.activeAbility = function () { var p = this.ability.split("→"); return p[p.length - 1]; };
Mon.prototype.moveType = function (i) {
  if (i >= this.infos.length) return 0;
  var t = this.infos[i].type;
  if (t === 0 && this.infos[i].cls !== 1) {
    switch (this.activeAbility()) { case "스카이스킨": return 9; case "페어리스킨": return 17; case "프리즈스킨": return 5; case "드래곤스킨": return 14; }
  }
  return t;
};
Mon.prototype.hasMove = function (n) { return this.moves.indexOf(n) >= 0; };
Mon.prototype.isDamaging = function (i) { return i < this.infos.length && this.infos[i].cls !== 1; };
Mon.prototype.setKey = function () { return this.speciesId + "|" + this.name + "|" + this.item + "|" + this.ability + "|" + this.moves.join(","); };
Mon.prototype.typeText = function () { return this.typeIdx.map(function (t) { return TYPE_KO[t]; }).join("·"); };
Mon.prototype.has = function (t) { return this.tags.has(t); };
Mon.prototype.offensive = function () { return this.style !== "D"; };
// 날씨: 메가진화로 바뀐 특성(맹화→가뭄, 저주받은바디→눈퍼뜨리기 등)을 기준으로. 태그는 원래 특성·날씨 기술에서 온 것
var WEATHER_AB = { "가뭄": "sun", "잔비": "rain", "모래날림": "sand", "눈퍼뜨리기": "snow", "진홍빛고동": "sun" };
var ABUSER_AB = { "엽록소": "sun", "선파워": "sun", "플라워기프트": "sun", "고대활성": "sun", "쓱쓱": "rain", "젖은접시": "rain", "촉촉바디": "rain",
  "모래헤치기": "sand", "모래의힘": "sand", "모래숨기": "sand", "눈치우기": "snow", "아이스바디": "snow", "눈숨기": "snow" };
Mon.prototype.weather = function () {
  var a = WEATHER_AB[this.activeAbility()]; if (a) return a;
  var r = null; this.tags.forEach(function (t) { if (r === null && t[0] === "W") r = t.slice(1); });
  return r !== null && WEATHER_AB[this.ability.split("→")[0]] && this.ability.indexOf("→") >= 0 ? null : r;  // 메가진화로 날씨 특성을 잃으면 제외
};
Mon.prototype.abuses = function () {
  var a = ABUSER_AB[this.activeAbility()]; if (a) return a;
  if (this.ability.indexOf("→") >= 0) return null;  // 수혜 태그는 원래 특성에서 온 것 → 메가진화 후엔 없음
  var r = null; this.tags.forEach(function (t) { if (r === null && t[0] === "A") r = t.slice(1); }); return r;
};
Mon.prototype.spText = function () { var p = []; for (var i = 0; i < 6; i++) if (this.sp[i] !== 0) p.push(STAT[i] + " " + this.sp[i]); return p.join(" · "); };

// ───────────── 로스터 ─────────────
var Data = (function () {
  function types(s) { return s.split("/").filter(function (x) { return x.length > 0; }).map(tIdx); }
  function ints(s) { return s.split(",").map(function (x) { return parseInt(x.trim(), 10); }); }
  function parseSets(text, sp, fmt, target) {
    if (!text.length) return;
    text.split("#").forEach(function (setText) {
      var g = setText.split("^"), m = new Mon();
      m.speciesId = sp.id; m.dex = sp.dex; m.baseName = sp.name; m.format = fmt;
      m.name = g[0]; m.typeIdx = types(g[1]); m.ability = g[2]; m.item = g[3]; m.nature = g[4];
      m.sp = ints(g[5]); m.moves = g[6].split("/").filter(function (x) { return x.length > 0; });
      m.style = g[8]; m.isMega = g[9] === "1";
      g[7].split(",").forEach(function (t) { if (t.length) m.tags.add(t); });
      g[10].split(";").forEach(function (kv) { var eq = kv.indexOf("="); if (eq > 0) m.keyMoves[kv.slice(0, eq)] = kv.slice(eq + 1); });
      if (g.length > 14) {
        m.infos = g[11].split("~").map(function (x) {
          var q = x.split(",");
          return { type: tIdx(q[0]), power: +q[1], acc: +q[2], prio: +q[3], cls: +q[4], pct: parseFloat(q[5]) };
        });
        var pc = g[12].split(",").map(parseFloat);
        m.abilityPct = pc[0]; m.itemPct = pc[1]; m.naturePct = pc[2]; m.spPct = pc[3];
        m.formStats = ints(g[13]);
        var nat = ints(g[14]); m.natUp = nat[0]; m.natDown = nat[1];
      }
      m.weak = defense(m.typeIdx, m.activeAbility() === "부유" || m.activeAbility() === "천정부지");
      target.push(m);
    });
  }
  var roster = DATA.roster.map(function (line) {
    var f = line.split("|");
    var s = {
      id: f[0], dex: f[1], name: f[2], typeIdx: types(f[3]), position: +f[4], source: f[5], stats: ints(f[6]),
      mates: f[7].length ? f[7].split(",") : [], sets: [], mateRank: {}, pop: 1,
      dPosition: 0, dSource: "-", dMates: [], dSets: [], dMateRank: {}, dPop: 1
    };
    parseSets(f[8], s, "S", s.sets);
    if (f.length > 12) { s.dPosition = +f[9]; s.dSource = f[10]; s.dMates = f[11].length ? f[11].split(",") : []; parseSets(f[12], s, "D", s.dSets); }
    return s;
  });
  var byId = {};
  roster.forEach(function (s) { byId[s.id] = s; });
  roster.forEach(function (s) {
    s.mates = s.mates.filter(function (id) { return byId[id] && id !== s.id; });
    s.mates.forEach(function (id, i) { if (!(id in s.mateRank)) s.mateRank[id] = i; });
    s.dMates = s.dMates.filter(function (id) { return byId[id] && id !== s.id; });
    s.dMates.forEach(function (id, i) { if (!(id in s.dMateRank)) s.dMateRank[id] = i; });
  });
  ["S", "D"].forEach(function (fmt) {
    var deg = {}; roster.forEach(function (s) { deg[s.id] = 0; });
    roster.forEach(function (s) { (fmt === "D" ? s.dMates : s.mates).forEach(function (id) { deg[id]++; }); });
    var vals = Object.keys(deg).map(function (k) { return deg[k]; });
    var mean = Math.max(1, sum(vals) / vals.length);
    roster.forEach(function (s) { var pf = 1 / Math.sqrt(Math.max(1, deg[s.id] / mean)); if (fmt === "D") s.dPop = pf; else s.pop = pf; });
  });
  var dexKeys = uniq(roster.map(function (s) { return s.dex; }));
  var setsByDex = {};
  roster.forEach(function (s) {
    var list = setsByDex[s.dex] || (setsByDex[s.dex] = []);
    s.sets.forEach(function (m) { if (!list.some(function (x) { return x.setKey() === m.setKey(); })) list.push(m); });
  });
  return {
    roster: roster, byId: byId, dexKeys: dexKeys, setsByDex: setsByDex, parseSets: parseSets,
    setsFor: function (s, fmt) { return fmt === "D" ? s.dSets : s.sets; },
    mateRankFor: function (s, fmt) { return fmt === "D" ? s.dMateRank : s.mateRank; },
    popFor: function (s, fmt) { return fmt === "D" ? s.dPop : s.pop; },
    matesFor: function (s, fmt) { return fmt === "D" ? s.dMates : s.mates; },
    rankText: function (s) {
      var single = s.source === "S" && s.position > 0 ? s.position + "위" : s.source.indexOf("S-") === 0 ? "순위 밖(" + s.source.slice(2) + " 데이터)" : "순위 밖";
      var dbl = s.dSource === "D" && s.dPosition > 0 ? s.dPosition + "위" : s.dSource.indexOf("D-") === 0 ? "순위 밖(" + s.dSource.slice(2) + " 데이터)" : "순위 밖";
      return "싱글 " + single + " · 더블 " + dbl;
    },
    rankShort: function (s) {
      return "싱글 " + (s.source === "S" && s.position > 0 ? s.position + "위" : "순위 밖") + " · 더블 " + (s.dSource === "D" && s.dPosition > 0 ? s.dPosition + "위" : "순위 밖");
    },
    sourceNote: function (s, fmt) {
      if (fmt === "D") {
        if (s.dSource === "D") return s.dPosition > 0 ? "더블 사용 순위 " + s.dPosition + "위" : "더블 사용 데이터";
        if (s.dSource.indexOf("D-") === 0) return "현재 시즌 더블 데이터 부족 → " + s.dSource.slice(2) + " 더블 기준";
        if (s.dSource === "S") return "더블 데이터 없음 → 싱글 기준";
        return "사용 데이터 없음";
      }
      if (s.source === "S") return s.position > 0 ? "싱글 사용 순위 " + s.position + "위" : "싱글 사용 데이터";
      if (s.source.indexOf("S-") === 0) return "현재 시즌 싱글 데이터 부족 → " + s.source.slice(2) + " 싱글 기준";
      if (s.source === "D") return "싱글 데이터 부족 → 더블 기준";
      return "사용 데이터 없음";
    }
  };
})();

// ───────────── 역할 ─────────────
var Roles = {
  weatherKo: function (w) { return { sun: "쾌청", rain: "비", sand: "모래바람", snow: "설경" }[w] || w; },
  // ctx: 파티를 설치기 담당 우선순위 순(에이스 아닌 선출 → 에이스 → 나머지)으로 놓은 배열, ctx.ace = 에이스.
  // 같은 설치기를 앞 순서 동료가 이미 맡으면 이 포켓몬은 다음 역할로 설명. 에이스는 늦게 나와 마무리하는 역할이라 설치기는 '겸용'으로만 표시
  ONCE: new Set(["스텔스록", "끈적끈적네트"]),  // 한 번만 깔리는 설치기 (압정뿌리기 3겹·독압정 2겹은 겹쳐 깔 수 있어 제외)
  hazardBy: function (m, ctx) {
    var v = m.keyMoves.H;
    if (v === undefined || !ctx || !Roles.ONCE.has(v)) return null;
    for (var i = 0; i < ctx.length && ctx[i] !== m; i++) if (ctx[i].keyMoves.H === v) return ctx[i];
    return null;
  },
  order: function (d) {
    var o = [];
    d.picks.forEach(function (n) { d.team.forEach(function (m) { if (m.name === n && m !== d.ace && o.indexOf(m) < 0) o.push(m); }); });
    o.push(d.ace); o.n = o.length;  // 앞 n마리 = 선출
    d.team.forEach(function (m) { if (o.indexOf(m) < 0) o.push(m); });
    o.ace = d.ace;
    return o;
  },
  aceHazard: function (m, ctx) { return !!ctx && ctx.ace === m && m.has("H") && !Roles.hazardBy(m, ctx); },
  // 처음부터 나가는 포켓몬인지 (싱글 선봉 · 더블 선발 2마리 = 첫 선출 + 에이스)
  isLead: function (m, ctx) { return !!ctx && (ctx[0] === m || (m.format === "D" && ctx.ace === m)); },
  // 트릭룸은 켠 상태에서 또 쓰면 풀림 → 앞 순서 동료가 이미 맡으면 예비 요원
  roomBy: function (m, ctx) {
    if (!ctx || !m.has("T")) return null;
    for (var i = 0; i < ctx.length && ctx[i] !== m; i++) if (ctx[i].has("T") && ctx[i] !== ctx.ace) return ctx[i];
    return null;
  },
  // 트릭룸 파티에서 상대를 느리게 하거나(얼어붙은바람 등) 순풍을 켜면 트릭룸과 반대로 작용
  speedClash: function (m, ctx) { return !!ctx && !m.has("T") && (m.has("Q") || m.hasMove("순풍")) && ctx.slice(0, ctx.n || ctx.length).some(function (o) { return o !== m && o.has("T"); }); },
  // 파티의 주 날씨: 에이스가 까는 날씨, 없으면 수혜 동료가 있는 날씨
  mainWeather: function (team, ace) {
    if (ace && ace.weather() !== null) return ace.weather();
    for (var i = 0; i < team.length; i++) { var w = team[i].weather(); if (w !== null && team.some(function (o) { return o !== team[i] && o.abuses() === w; })) return w; }
    return null;
  },
  // 이 포켓몬의 날씨가 파티의 주 날씨와 반대인지(같이 내면 서로 덮어씀)
  weatherClash: function (m, ctx) {
    if (!ctx || m.weather() === null) return null;
    var w = Roles.mainWeather(ctx, ctx.ace);
    return w !== null && w !== m.weather() ? w : null;
  },
  // mode: 없음 = 보통, "core" = 공격·받이 역할만(날씨·더블 보조·설치·트릭룸 제외), "plain" = 에이스 처리 없이
  // 에이스는 파티의 화력·마무리 담당이라 보조 일(날씨·속이기·스피드 조절·설치 등)은 '겸용'으로 덧붙임
  describe: function (m, ctx, mode) {
    function key(tag, fb) { return m.keyMoves[tag] !== undefined ? m.keyMoves[tag] : fb; }
    if (!mode && ctx && ctx.ace === m) {
      var core = Roles.describe(m, ctx, "core"), plain = Roles.describe(m, ctx, "plain");
      return core === plain || plain.indexOf("기합의띠") === 0 ? core : core + "(" + plain + " 겸용)";
    }
    var full = mode !== "core";
    if (full && m.weather() !== null && !Roles.weatherClash(m, ctx)) return Roles.weatherKo(m.weather()) + " 깔기";
    if (full && m.format === "D") {
      if (m.has("T")) return key("T", "트릭룸") + (Roles.roomBy(m, ctx) ? " 예비" : " 시동");
      if (m.has("Y")) return jo(key("Y", "공격 유도"), "으로/로") + " 아군 보호";
      if (m.hasMove("순풍") && !Roles.speedClash(m, ctx)) return "순풍 스피드 조절";
      if (m.has("F")) return "속이기 견제" + (m.has("I") ? "·위협" : "");
      if (m.has("I")) return "위협 물리 견제";
      if (m.has("Q") && !Roles.speedClash(m, ctx)) return key("Q", "스피드 조절") + " 스피드 조절";
      if (m.has("G") && m.offensive()) return "범위기 화력";
    }
    if (full && m.has("H") && !Roles.hazardBy(m, ctx)) return key("H", "설치기") + " 설치";
    if (full && m.has("T")) return key("T", "트릭룸") + (Roles.roomBy(m, ctx) ? " 예비" : " 시동");
    if (m.has("S") && (m.offensive() || !full)) return key("S", "랭크업") + (m.offensive() ? " 후 스위핑" : " 굳히기");  // 에이스는 랭크업이 승리 수단
    if (m.item === "구애스카프") return "구애스카프 선공";
    if (m.item === "구애머리띠" || m.item === "구애안경") return m.item + " 화력";
    if (full && m.has("P")) return key("P", "교체기") + " 교체 연결";
    if (m.has("R") && !m.offensive()) return key("R", "회복") + (key("R", "회복").indexOf("회복") >= 0 ? " 받이" : " 회복 받이");
    if (m.has("S")) return key("S", "랭크업") + " 굳히기";
    if (full && m.has("V")) return key("V", "변화기") + " 견제";
    if (full && m.item === "기합의띠") return "기합의띠 " + (ctx && !Roles.isLead(m, ctx) ? "한 방 버티기" : m.format === "D" ? "선발" : "선봉");
    if (m.isMega) return ctx && ctx.ace && ctx.ace !== m ? "메가진화 " + (m.offensive() ? "화력" : "받이") : "메가진화 에이스";
    return m.offensive() ? "화력 압박" : "내구 받이";
  }
};

// ───────────── 검증 ─────────────
function dupes(vals) { var c = {}, o = []; vals.forEach(function (v) { c[v] = (c[v] || 0) + 1; }); Object.keys(c).forEach(function (k) { if (c[k] > 1) o.push(k); }); return o; }
var Validator = {
  validateSet: function (m) {
    var e = [];
    if (!m) { e.push("카드 없음"); return e; }
    if (!m.name) e.push("이름 없음");
    if (!m.typeIdx || m.typeIdx.length < 1 || m.typeIdx.length > 2 || m.typeIdx.some(function (t) { return t < 0; })) e.push(m.name + " 타입 오류");
    if (!m.moves || m.moves.length < 1 || m.moves.length > 4) e.push(m.name + " 기술 수가 1~4개가 아님");
    else if (dupes(m.moves).length) e.push(m.name + " 기술 중복");
    if (!m.sp || m.sp.length !== 6) e.push(m.name + " SP 칸 수가 6이 아님");
    else {
      if (m.sp.some(function (v) { return v < 0 || v > SP_PER_STAT; })) e.push(m.name + " SP 능력치당 0~" + SP_PER_STAT + " 범위 초과");
      if (sum(m.sp) > SP_TOTAL) e.push(m.name + " SP 합계 " + sum(m.sp) + " > " + SP_TOTAL);
    }
    if (NATURES.indexOf(m.nature) < 0) e.push(m.name + " 알 수 없는 성격: " + m.nature);
    if (m.isMega !== (m.item.indexOf("나이트") >= 0 && m.name.indexOf("메가") === 0)) e.push(m.name + " 메가 표시와 메가스톤 불일치");
    return e;
  },
  validate: function (d) {
    var e = [];
    if (!d) { e.push("덱이 없음"); return e; }
    if (!d.title) e.push("덱명 없음");
    if (!d.type) e.push("유형 없음");
    if (!d.plan) e.push("운영 설명 없음");
    if (!d.team || d.team.length !== 6) { e.push("등록 수가 6마리가 아님(" + (d.team ? d.team.length : 0) + ")"); if (!d.team) return e; }
    d.team.forEach(function (m) { e.push.apply(e, Validator.validateSet(m)); });
    var dd = dupes(d.team.map(function (m) { return m.dex; }));
    if (dd.length) e.push("종 중복: " + d.team.filter(function (m) { return dd.indexOf(m.dex) >= 0; }).map(function (m) { return m.name; }).join(", "));
    var id = dupes(d.team.map(function (m) { return m.item; }).filter(function (i) { return i.length > 0; }));
    if (id.length) e.push("도구 중복: " + id.join(", "));
    if (d.team.filter(function (m) { return m.isMega; }).length > 1) e.push("메가진화 포켓몬 2마리 이상");
    var names = d.team.map(function (m) { return m.name; });
    var pc = d.format === "D" ? 4 : 3;
    if (!d.picks || d.picks.length !== pc) e.push("추천 선출이 " + pc + "마리가 아님");
    else {
      if (dupes(d.picks).length) e.push("추천 선출 중복");
      d.picks.forEach(function (p) { if (names.indexOf(p) < 0) e.push("추천 " + p + "이(가) 팀에 없음"); });
    }
    return e;
  }
};

// ───────────── 랜덤 덱 ─────────────
function rnd(n) { return Math.floor(Math.random() * n); }
function DeckBuilder(fmt) { this.fmt = fmt === "D" ? "D" : "S"; this.last = null; }
DeckBuilder.prototype.next = function () {
  for (var attempt = 0; attempt < 50; attempt++) {
    var d = this.build();
    if (!d) continue;
    var key = d.team.map(function (m) { return m.dex; }).sort().join("+");
    if (key === this.last) continue;
    if (Validator.validate(d).length) continue;
    this.last = key; d.key = key;
    return d;
  }
  throw new Error("덱을 만들지 못했습니다.");
};
DeckBuilder.prototype.build = function () {
  var fmt = this.fmt, dbl = fmt === "D";
  var seed = Data.roster[rnd(Data.roster.length)];
  var seedSets = Data.setsFor(seed, fmt);
  if (!seedSets.length) return null;
  var ace = seedSets[rnd(seedSets.length)];
  var team = [ace];
  while (team.length < 6) {
    var weakCount = []; for (var a0 = 0; a0 < 18; a0++) weakCount.push(0);
    team.forEach(function (t) { for (var a = 0; a < 18; a++) if (t.weak[a] > 1) weakCount[a]++; });
    var any = function (f) { return team.some(f); };
    var hMoves = new Set(team.filter(function (t) { return t.has("H"); }).map(function (t) { return t.keyMoves.H; }));
    var hasH = hMoves.size > 0, hasP = any(function (t) { return t.has("P"); }), hasX = any(function (t) { return t.has("X"); });
    var hasMega = any(function (t) { return t.isMega; });
    var hasF = any(function (t) { return t.has("F"); }), hasSpeed = any(function (t) { return t.has("Q") || t.has("T"); }), hasI = any(function (t) { return t.has("I"); }), hasY = any(function (t) { return t.has("Y"); });
    var spread = team.filter(function (t) { return t.has("G"); }).length;
    var offense = team.filter(function (t) { return t.offensive(); }).length;
    var usedItems = new Set(team.map(function (t) { return t.item; }).filter(function (i) { return i.length > 0; }));
    var usedDex = new Set(team.map(function (t) { return t.dex; }));
    var weathers = team.map(function (t) { return t.weather(); }).filter(function (w) { return w !== null; });
    var abusers = team.map(function (t) { return t.abuses(); }).filter(function (w) { return w !== null; });
    var bestByDex = new Map();
    Data.roster.forEach(function (sp) {
      if (usedDex.has(sp.dex)) return;
      var best = null, bestScore = -Infinity;
      Data.setsFor(sp, fmt).forEach(function (set) {
        if (set.item.length > 0 && usedItems.has(set.item)) return;
        if (set.isMega && hasMega) return;
        var s = 1;
        team.forEach(function (t) {
          var r1 = Data.mateRankFor(Data.byId[t.speciesId], fmt)[sp.id];
          if (r1 !== undefined) s += (10 - r1) * 0.6 * Data.popFor(sp, fmt);
          var r2 = Data.mateRankFor(sp, fmt)[t.speciesId];
          if (r2 !== undefined) s += (10 - r2) * 0.3;
        });
        if (dbl) {
          if (!hasF && set.has("F")) s += 3;
          if (!hasSpeed && (set.has("Q") || set.has("T"))) s += 4;
          if (!hasI && set.has("I")) s += 2;
          if (!hasY && set.has("Y")) s += 2;
          if (spread < 2 && set.has("G") && set.offensive()) s += 1.5;
        } else {
          if (!hasH && set.has("H")) s += 5;
          if (hasH && set.has("H")) s -= hMoves.has(set.keyMoves.H) && Roles.ONCE.has(set.keyMoves.H) ? 8 : 2;  // 한 번만 깔리는 같은 설치기(스텔스록 2마리 등)는 크게 감점
          if (!hasP && set.has("P")) s += 3;
          if (!hasX && set.has("X")) s += 1.5;
        }
        if (offense >= 4 && !set.offensive()) s += 3;
        if (offense <= 1 && set.offensive()) s += 3;
        var ab = set.abuses(), we = set.weather();
        if (ab !== null && weathers.indexOf(ab) >= 0) s += 6;
        if (we !== null && abusers.indexOf(we) >= 0) s += 6;
        if (we !== null && weathers.some(function (w) { return w !== we; })) s -= 8;
        for (var a = 0; a < 18; a++) {
          if (weakCount[a] >= 2) { if (set.weak[a] < 1) s += 2.5; else if (set.weak[a] > 1) s -= 3; }
          else if (weakCount[a] === 1 && set.weak[a] > 1) s -= 0.5;
        }
        if (s > bestScore) { bestScore = s; best = set; }
      });
      if (!best) return;
      var prev = bestByDex.get(sp.dex);
      if (!prev || bestScore > prev[1]) bestByDex.set(sp.dex, [best, bestScore]);
    });
    var scored = Array.from(bestByDex.values());
    if (!scored.length) return null;
    var top = orderBy(scored, [[function (x) { return x[1]; }, true]]).slice(0, 14);
    var total = sum(top.map(function (x) { return Math.max(0.5, x[1]); }));
    var roll = Math.random() * total, pick = top[top.length - 1][0];
    for (var i = 0; i < top.length; i++) { roll -= Math.max(0.5, top[i][1]); if (roll <= 0) { pick = top[i][0]; break; } }
    team.push(pick);
  }
  return dbl ? describeDoubles(team, ace) : describeSingles(team, ace);
};
function partyType(team, ace) {
  var w = Roles.mainWeather(team, ace);
  return w !== null && team.some(function (o) { return o.abuses() === w && o.weather() !== w; }) ? Roles.weatherKo(w) + " 파티" : null;
}
function coverCount(ace, m) { return R18().filter(function (a) { return ace.weak[a] > 1 && m.weak[a] < 1; }).length; }
function describeDoubles(team, ace) {
  var type = partyType(team, ace);
  if (type === null && team.some(function (m) { return m.has("T"); })) type = "트릭룸";
  if (type === null && team.some(function (m) { return m.hasMove("순풍"); })) type = "순풍";
  if (type === null) type = team.filter(function (m) { return m.offensive(); }).length >= 5 ? "공격형" : "밸런스";
  var others = team.filter(function (m) { return m !== ace; });
  var find = function (f) { for (var i = 0; i < others.length; i++) if (f(others[i])) return others[i]; return null; };
  var partner = null;
  if (type === "트릭룸") partner = find(function (m) { return m.has("T"); });
  if (!partner && type === "순풍") partner = find(function (m) { return m.hasMove("순풍"); });
  if (!partner && type.endsWith("파티")) { var pw = Roles.mainWeather(team, ace); partner = find(function (m) { return m.weather() === pw; }); }
  if (!partner) partner = find(function (m) { return m.has("F"); }) || find(function (m) { return m.has("Y"); }) || find(function (m) { return m.has("Q") || m.has("T"); }) || find(function (m) { return m.has("I"); }) ||
    orderBy(others, [[function (m) { return Data.byId[m.speciesId].stats[5]; }, true]])[0];
  var rest = others.filter(function (m) { return m !== partner; });
  var aceRank = Data.byId[ace.speciesId].dMateRank;
  var back = orderBy(rest, [
    [function (m) { return coverCount(ace, m) + (m.has("I") ? 1 : 0) + (m.has("Q") || m.has("T") ? 1 : 0); }, true],
    [function (m) { return m.speciesId in aceRank ? 10 - aceRank[m.speciesId] : 0; }, true]
  ]);
  // 반대 날씨 담당(비 + 쾌청 등)은 같이 내면 서로 덮어씀 → 한 마리만 선출 (대회 파티는 상대에 따라 바꿔 내는 구성이 있음)
  var clashW = function (m, sel) { var w = m.weather(); return w !== null && sel.some(function (o) { return o.weather() !== null && o.weather() !== w; }); };
  var ordered = back; back = [];
  ordered.forEach(function (m) { if (back.length < 2 && !clashW(m, [partner, ace].concat(back))) back.push(m); });
  ordered.forEach(function (m) { if (back.length < 2 && back.indexOf(m) < 0) back.push(m); });
  var dc = [partner, back[0], back[1], ace]; dc.ace = ace;
  return {
    format: "D", team: team, ace: ace, type: type, title: ace.name + " 중심 더블 " + type,
    picks: [partner.name, ace.name, back[0].name, back[1].name],
    plan: "선발 " + partner.name + "(" + Roles.describe(partner, dc) + ") + " + ace.name + "(" + Roles.describe(ace, dc) + ")" +
      " · 후발 " + back[0].name + "(" + Roles.describe(back[0], dc) + "), " + back[1].name + "(" + Roles.describe(back[1], dc) + ")"
  };
}
function describeSingles(team, ace) {
  var type = partyType(team, ace);
  if (type === null && team.some(function (m) { return m.has("T"); })) type = "트릭룸";
  if (type === null) { var off = team.filter(function (m) { return m.offensive(); }).length; type = off >= 5 ? "공격형" : off <= 2 ? "내구형" : "밸런스"; }
  var others = team.filter(function (m) { return m !== ace; });
  var find = function (f) { for (var i = 0; i < others.length; i++) if (f(others[i])) return others[i]; return null; };
  var lead = find(function (m) { return m.has("L") && m.has("H"); }) || find(function (m) { return m.has("H"); }) || find(function (m) { return m.has("L"); }) ||
    orderBy(others.filter(function (m) { return m.offensive(); }), [[function (m) { return Data.byId[m.speciesId].stats[5]; }, true]])[0] || others[0];
  var rest = others.filter(function (m) { return m !== lead; });
  var mr = Data.byId[ace.speciesId].mateRank;
  var support = orderBy(rest, [
    [function (m) { return coverCount(ace, m); }, true],
    [function (m) { return m.speciesId in mr ? 10 - mr[m.speciesId] : 0; }, true],
    [function (m) { return m.offensive() ? 1 : 0; }, false]
  ])[0];
  var sc = [lead, support, ace]; sc.ace = ace;
  return {
    format: "S", team: team, ace: ace, type: type, title: ace.name + " 중심 " + type,
    picks: [lead.name, ace.name, support.name],
    plan: "선봉 " + lead.name + ": " + Roles.describe(lead, sc) + " · 에이스 " + ace.name + ": " + Roles.describe(ace, sc) + " · 보조 " + support.name + ": " + Roles.describe(support, sc)
  };
}

// 랜덤 샘플: 직전 종을 제외하고 종(도감 번호) 균등 → 그 종의 고유 세트 균등
function SamplePicker() { this.lastDex = null; }
SamplePicker.prototype.next = function () {
  var self = this, pool = Data.dexKeys.filter(function (d) { return d !== self.lastDex; });
  if (!pool.length) pool = Data.dexKeys;
  var dex = pool[rnd(pool.length)], sets = Data.setsByDex[dex], m = sets[rnd(sets.length)];
  this.lastDex = dex;
  return { mon: m, species: Data.byId[m.speciesId] };
};

// ───────────── 설명 ─────────────
var Notes = DATA.notes;   // ab 특성, st 변화기, at 공격기, it 도구 (데스크톱판 Notes 와 같은 문장)
function note(table, key) { return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null; }

var Explain = (function () {
  var metaCache = {};
  function metaTop(fmt) {
    if (!metaCache[fmt]) {
      var list = fmt === "D"
        ? orderBy(Data.roster.filter(function (s) { return s.dSource === "D" && s.dPosition > 0 && s.dSets.length > 0; }), [[function (s) { return s.dPosition; }, false]]).slice(0, 30).map(function (s) { return s.dSets[0]; })
        : orderBy(Data.roster.filter(function (s) { return s.source === "S" && s.position > 0 && s.sets.length > 0; }), [[function (s) { return s.position; }, false]]).slice(0, 30).map(function (s) { return s.sets[0]; });
      metaCache[fmt] = list;
    }
    return metaCache[fmt];
  }
  function fmtKo(f) { return f === "D" ? "더블" : "싱글"; }
  function stab(m, type) { return m.typeIdx.indexOf(type) >= 0 || m.activeAbility() === "변환자재" || m.activeAbility() === "리베로"; }
  function dmgIdx(m) { var r = []; for (var i = 0; i < m.moves.length; i++) if (m.isDamaging(i)) r.push(i); return r; }
  function sourceText(m) {
    var s = Data.byId[m.speciesId]; if (!s) return "";
    var src = m.format === "D" ? s.dSource : s.source;
    if (src === "S" && m.format === "D") return " · 더블 데이터가 없어 싱글 기준";
    if (src === "S" || src === "D") return "";
    if (src.indexOf("S-") === 0) return " · " + src.slice(2) + " 싱글 기준";
    if (src.indexOf("D-") === 0) return " · " + src.slice(2) + " 더블 기준";
    return "";
  }
  function moveLine(m, i) {
    var name = m.moves[i];
    if (i >= m.infos.length) return "• " + name + " — 기술 데이터 없음";
    var info = m.infos[i], type = m.moveType(i);
    var head = "• " + name + " [" + TYPE_KO[type] + "·" + classKo(info.cls);
    if (info.cls !== 1) head += "·" + (info.power > 0 ? "위력 " + info.power : "위력 변동");
    if (info.acc > 0 && info.acc < 100) head += "·명중 " + info.acc;
    if (info.prio !== 0) head += "·우선도 " + (info.prio > 0 ? "+" : "") + info.prio;
    head += "]";
    var why = [];
    if (info.cls === 1) why.push(note(Notes.st, name) || "변화기");
    else {
      if (type !== info.type) why.push(jo(m.activeAbility(), "으로/로") + " " + TYPE_KO[type] + " 타입이 되어 위력 1.2배");
      var stabMoves = uniq(dmgIdx(m).filter(function (j) { return stab(m, m.moveType(j)) && m.typeIdx.indexOf(m.moveType(j)) >= 0; }).map(function (j) { return m.moveType(j); }));
      var se = R18().filter(function (t) { return eff(type, t) >= 2; });
      if (m.typeIdx.indexOf(type) >= 0) {
        why.push("자속(타입 일치 " + (m.activeAbility() === "적응력" ? "2배, 적응력" : "1.5배") + ") 주력기" + (se.length ? " — 효과 굉장: " + typesKo(se) : ""));
      } else {
        if (stab(m, type)) why.push(jo(m.activeAbility(), "으로/로") + " 사용 직전 " + TYPE_KO[type] + " 타입이 되어 자속");
        var walls = !stabMoves.length ? [] : R18().filter(function (t) { return stabMoves.every(function (st) { return eff(st, t) <= 0.5; }) && eff(type, t) >= 1; });
        if (walls.length) why.push("견제기: 자속기가 막히는 " + typesKo(walls) + " 타입에 들어감");
        if (se.length) why.push("효과 굉장: " + typesKo(se));
        if (!walls.length && !se.length) why.push("보조 공격 수단");
      }
      if ((info.cls === 2 && m.style === "X") || (info.cls === 3 && m.style === "P"))
        if (name !== "바디프레스" && name !== "속임수") why.push("주력과 다른 분류(" + classKo(info.cls) + ")라 화력보다 견제용");
      if (info.prio > 0) why.push("선공기: 스피드가 밀리는 상대나 체력이 조금 남은 상대를 먼저 마무리");
      else if (info.prio < 0) why.push("거의 항상 상대보다 나중에 행동");
      var n = note(Notes.at, name); if (n) why.push(n);
    }
    return head + "  " + why.join(" · ") + "  (채용률 " + pct(info.pct) + ")";
  }
  function abilityText(m) {
    var parts = m.ability.split("→"), text;
    if (parts.length === 2)
      text = "메가진화 전 「" + parts[0] + "」: " + (note(Notes.ab, parts[0]) || "설명 미등록") +
        "\n  메가진화 후 「" + parts[1] + "」: " + (note(Notes.ab, parts[1]) || "설명 미등록") +
        "\n  → 등장한 턴에 메가진화하므로 실제로는 메가 특성이 핵심입니다.";
    else text = "「" + m.ability + "」: " + (note(Notes.ab, m.ability) || "설명 미등록");
    text += "\n  채택 근거: 같은 종 특성 채용률 " + pct(m.abilityPct) + (m.abilityPct >= 90 ? " (사실상 표준)" : m.abilityPct >= 0 && m.abilityPct < 50 ? " (다른 특성과 갈림 — 사용률 1위 선택)" : "");
    return text;
  }
  function itemText(m) {
    if (!m.item.length) return "도구 없음";
    var text;
    if (m.isMega) {
      var diffs = [], s = Data.byId[m.speciesId];
      if (s && m.formStats) {
        for (var i = 0; i < 6; i++) if (s.stats[i] !== m.formStats[i]) diffs.push(STAT[i] + " " + s.stats[i] + "→" + m.formStats[i]);
        if (s.typeIdx.join() !== m.typeIdx.join()) diffs.push("타입 " + typesKo(s.typeIdx) + "→" + m.typeText());
      }
      var ab = m.ability.split("→");
      text = "메가스톤: 메가진화하면 " + (diffs.length ? diffs.join(", ") : "능력치 상승") + (ab.length === 2 ? ", 특성 " + ab[1] : "") + " (Lv.50 무투자 수치). 한 배틀에 1마리만 메가진화하므로 덱의 메가는 1마리";
    } else text = note(Notes.it, m.item) || "설명 미등록";
    return "「" + m.item + "」: " + text + "\n  채택 근거: 같은 종 도구 채용률 " + pct(m.itemPct);
  }
  function spText(m) {
    var lines = [];
    lines.push("배분: " + m.spText() + " (합계 " + sum(m.sp) + "/" + SP_TOTAL + ", 능력치당 최대 " + SP_PER_STAT + ") · 이 배분 채용률 " + pct(m.spPct));
    if (!m.formStats) return lines.join("\n  ");
    lines.push("Lv.50 실수치: " + [0, 1, 2, 3, 4, 5].map(function (i) { return STAT[i] + " " + m.final(i); }).join(" · ") + "  (1 SP = +1, 성격 ±10%)");
    var reasons = [], main = m.formStats[1] >= m.formStats[3] ? 1 : 3;
    for (var i = 0; i < 6; i++) {
      var v = m.sp[i]; if (v === 0) continue;
      var label = STAT[i] + " " + v;
      if (v <= 4) reasons.push(label + ": 남은 자투리를 " + STAT[i] + "에");
      else if (i === 5) reasons.push(label + ": " + (v >= 30 ? "스피드 최대치 확보" : "특정 상대를 앞지르는 선까지만 투자"));
      else if (i === 1 || i === 3) reasons.push(label + ": " + (v >= 30 ? (i === 1 ? "물리" : "특수") + " 화력 최대" : "보조 화력") + (i !== main && v >= 16 ? " (종족값은 " + STAT[main] + "이 더 높지만 이 세트는 " + (i === 1 ? "물리" : "특수") + " 기술 중심)" : ""));
      else reasons.push(label + ": " + (i === 0 ? "전체 내구" : i === 2 ? "물리 내구" : "특수 내구") + " 보강");
    }
    if (reasons.length) lines.push("투자 이유: " + reasons.join(" / "));
    var spe = m.final(5);
    var others = metaTop(m.format).filter(function (x) { return x.dex !== m.dex && x.formStats; });
    if (others.length) {
      var slower = others.filter(function (x) { return x.final(5) < spe; }).length, tie = others.filter(function (x) { return x.final(5) === spe; }).length, faster = others.filter(function (x) { return x.final(5) > spe; }).length;
      var below = orderBy(others.filter(function (x) { return x.final(5) < spe; }), [[function (x) { return x.final(5); }, true]]).slice(0, 2).map(function (x) { return x.name + " " + x.final(5); });
      var above = orderBy(others.filter(function (x) { return x.final(5) > spe; }), [[function (x) { return x.final(5); }, false]]).slice(0, 2).map(function (x) { return x.name + " " + x.final(5); });
      lines.push("스피드 " + spe + ": " + fmtKo(m.format) + " 상위 " + others.length + "종 대표 세트 중 " + slower + "종보다 빠름, " + faster + "종보다 느림" + (tie > 0 ? ", 동속 " + tie + "종" : "") +
        (below.length ? " · 바로 아래: " + below.join(", ") : "") + (above.length ? " · 바로 위: " + above.join(", ") : "") + " (스카프·랭크 변화 제외)");
      var phys = sum(others.map(function (x) { return x.final(0) * x.final(2); })) / others.length, spec = sum(others.map(function (x) { return x.final(0) * x.final(4); })) / others.length;
      lines.push("내구: 물리(HP×방어) 상위 평균의 " + ratio(m.final(0) * m.final(2) / phys) + ", 특수(HP×특방) 상위 평균의 " + ratio(m.final(0) * m.final(4) / spec));
    }
    var nat = "성격 " + m.nature;
    if (m.natUp < 0) nat += ": 무보정";
    else {
      nat += "(" + STAT[m.natUp] + "↑ " + STAT[m.natDown] + "↓): ";
      if (m.natUp === 5) nat += "같은 스피드 투자 상대를 앞지르기 위한 선택";
      else if (m.natUp === 1 || m.natUp === 3) nat += "스피드 경쟁보다 한 방 화력을 중시";
      else nat += "받는 역할에서 버티는 횟수를 늘리는 선택";
      if (m.natUp === 2 && m.hasMove("바디프레스")) nat += "(바디프레스 화력도 상승)";
      var down = m.natDown;
      if (down === 1 || down === 3) {
        var cls = down === 1 ? 2 : 3;
        var users = dmgIdx(m).filter(function (j) { return m.infos[j].cls === cls && m.moves[j] !== "바디프레스" && m.moves[j] !== "속임수"; }).map(function (j) { return m.moves[j]; });
        nat += !users.length ? ". " + STAT[down] + PARTICLE[down] + " 쓰는 기술이 없어 깎아도 손해 없음" : ". " + users.join("·") + "의 위력이 조금 줄지만 " + STAT[m.natUp] + PARTICLE[m.natUp] + " 우선";
      } else if (down === 5) nat += ". 스피드를 낮춰 트릭룸이나 늦게 행동할수록 유리한 효과를 노리거나, 어차피 느려 다른 능력치에 몰아줌";
      else nat += ". " + STAT[down] + " 내구를 일부 포기";
    }
    lines.push(nat + " · 성격 채용률 " + pct(m.naturePct));
    return lines.join("\n  ");
  }
  function bestAttack(m) {
    var best = null, bv = 0;
    dmgIdx(m).forEach(function (j) {
      if (m.infos[j].power === 0) return;
      var p = m.infos[j].power * (m.typeIdx.indexOf(m.moveType(j)) >= 0 || stab(m, m.moveType(j)) ? 1.5 : 1) * (m.infos[j].prio > 0 ? 0.6 : 1);
      if (p > bv) { bv = p; best = m.moves[j]; }
    });
    return best;
  }
  function usage(m, ctx) {
    var u = [];
    var immune = R18().filter(function (a) { return m.weak[a] === 0; });
    var quarter = R18().filter(function (a) { return m.weak[a] > 0 && m.weak[a] <= 0.25; });
    var half = R18().filter(function (a) { return m.weak[a] === 0.5; });
    var abImmune = { "저수": 2, "건조피부": 2, "마중물": 2, "축전": 3, "피뢰침": 3, "타오르는불꽃": 1, "초식": 4, "흙먹기": 8 };
    var ai = abImmune[m.activeAbility()];
    if (ai !== undefined && immune.indexOf(ai) < 0) immune.push(ai);
    var sash = m.item === "기합의띠";
    if (sash && Roles.isLead(m, ctx)) u.push("투입 타이밍: " + (m.format === "D" ? "선발" : "선봉") + "으로 처음부터 내기 — 교체로 맞으며 들어오면 기합의띠가 깨지므로 " + (immune.length ? "교체 투입은 상대의 " + typesKo(immune) + " 기술(무효)을 읽었을 때만" : "교체 투입은 피하기"));
    else if (sash) u.push("투입 타이밍: 교체로 맞으며 들어오면 기합의띠가 깨지므로 " + (immune.length ? "상대의 " + typesKo(immune) + " 기술(무효)을 읽었을 때만 교체 투입하고, 그 외엔 " : "") + "동료가 쓰러진 뒤에 내기");
    else if (immune.length + quarter.length > 0)
      u.push("투입 타이밍: 상대의 " + typesKo(immune.concat(quarter)) + " 기술을 " + (immune.length ? "무효" : "") + (immune.length && quarter.length ? "·" : "") + (quarter.length ? "1/4" : "") + "로 받으므로, 그 기술을 읽고 교체로 넣기");
    else if (half.length) u.push("투입 타이밍: " + typesKo(half) + " 기술을 반감으로 받으며 교체 투입");
    var it = m.item;
    var megas = ctx ? ctx.filter(function (o) { return o.isMega; }) : [m];
    if (m.isMega && megas.length > 1) u.push("메가진화: 팀에 메가스톤이 " + megas.length + "개(" + names(megas) + ")지만 배틀 중 메가진화는 1마리만 — " +
      (ctx.ace === m ? "기본은 이 포켓몬을 메가진화" : ctx.ace && ctx.ace.isMega ? "기본은 에이스 " + jo(ctx.ace.name, "을/를") + " 메가진화하므로, 에이스를 선출하지 않았거나 이미 쓰러졌을 때 메가진화" : "선출한 메가 중 한 마리만 메가진화") + "(등장한 턴에 바로 메가진화)");
    else if (m.isMega) u.push("메가진화: 등장한 턴에 바로 메가진화(그 턴부터 메가 능력치·특성). 팀에서 메가는 이 포켓몬 하나");
    else if (it === "기합의띠" && ctx && ctx[0] !== m && !(m.format === "D" && ctx.ace === m)) u.push("기합의띠: HP가 가득할 때만 한 방 버팀 → 선봉이 아니므로 동료가 쓰러진 뒤 내서 빠른 상대의 공격을 한 번 버티고 반격. 스텔스록·연속기·날씨 피해를 받으면 띠가 무력해지니 주의".replace("선봉이 아니므로", m.format === "D" ? "후발이므로" : "선봉이 아니므로"));
    else if (it === "기합의띠") u.push("기합의띠: HP가 가득하면 한 방은 버팀 → " + (m.format === "D" ? "선발" : "선봉") + "으로 내서 할 일을 확실히. 스텔스록·연속기·날씨 피해를 받으면 띠가 무력해지니 주의");
    else if (it.indexOf("구애") === 0) u.push(it + ": 처음 고른 기술로 고정 → 대면 상대를 확실히 치는 기술이나 상대 교체를 읽은 기술을 고르고, 불리해지면 교체로 고정을 풂");
    else if (it === "돌격조끼") u.push("돌격조끼: 특수 공격을 받아내며 공격기로 반격(변화기 불가). 특수 공격수 앞에 교체로 넣기 좋음");
    else if (it === "생명의구슬" && !m.offensive()) u.push("생명의구슬: 공격 위력 1.3배 대신 공격마다 HP가 줄어 받는 역할과는 맞지 않음 — " + (m.has("R") ? jo(m.keyMoves.R, "으로/로") + " HP를 관리하며 " : "") + "꼭 필요한 공격에만 쓰기");
    else if (it === "생명의구슬") u.push("생명의구슬: 공격마다 HP가 줄어 오래 버티기보다 빠르게 치고 빠지는 운용");
    else if (it === "풍선") u.push("풍선: 땅 기술을 노리는 상대 앞에 내서 헛치게 만들기. 어떤 공격이든 맞으면 터짐");
    else if (it === "약점보험") u.push("약점보험: 약점 공격을 한 번 버틸 수 있는 대면에서 일부러 맞고 공격·특공 2랭크 상승 후 역습");
    else if (it === "화염구슬" || it === "맹독구슬") u.push(it + ": 첫 턴 끝에 상태이상이 되어 " + m.activeAbility() + " 효과 발동 → 다른 상태이상 견제도 막힘");
    else if (it === "먹다남은음식") u.push("먹다남은음식: 교체로 자주 드나들며 조금씩 회복, " + (m.hasMove("방어") ? "방어로 회복 턴 벌기" : "장기전 받이"));
    else if (it === "울퉁불퉁멧") u.push("울퉁불퉁멧: 접촉 물리 공격수 앞에 넣어 공격할 때마다 반동을 줌");
    else if (it.length) { var nn = note(Notes.it, it); if (nn) u.push(it + ": " + nn); }
    var k = m.keyMoves, v;
    var clash = Roles.weatherClash(m, ctx);
    var mode = clash && ctx ? ctx.filter(function (o) { return o !== m && o.abuses() === m.weather(); }) : [];
    if (mode.length) u.push("날씨: 등장 즉시 " + Roles.weatherKo(m.weather()) + " — " + jo(names(mode), "과/와") + " 함께 쓰는 두 번째 날씨 플랜(" + Roles.weatherKo(m.weather()) + " 모드). 파티의 " + jo(Roles.weatherKo(clash), "과/와") + " 반대라 같이 내면 나중에 발동한 날씨만 남으므로, 상대에 맞춰 한쪽 모드로 선출");
    else if (clash) u.push("날씨: 등장 즉시 " + Roles.weatherKo(m.weather()) + " — 파티의 " + jo(Roles.weatherKo(clash), "과/와") + " 반대라 같이 내면 나중에 발동한 날씨만 남음. " + Roles.weatherKo(clash) + "이 필요한 동안 교체로 들어오면 날씨를 지우니 주의하고, 상대 날씨를 덮어쓸 때 활용");
    else if (m.weather() !== null && ctx && !ctx.some(function (o) { return o.abuses() === m.weather(); }))
      u.push("날씨: 등장 즉시 " + Roles.weatherKo(m.weather()) + " — " + (selfWeather(m) ? selfWeather(m) + ". 다른 " + Roles.weatherKo(m.weather()) + " 수혜 동료는 없어 상대 날씨 덮어쓰기 겸용" : "이 파티엔 " + Roles.weatherKo(m.weather()) + " 수혜 동료가 없어 주로 상대 날씨를 덮어쓰는 용도") + (m.weather() === "sand" ? "(모래바람은 바위·땅·강철이 아닌 상대에게 매 턴 피해)" : ""));
    else if (m.weather() !== null) u.push("날씨: 등장 즉시 " + Roles.weatherKo(m.weather()) + " — 수혜 동료가 날씨 안에서 활약하도록 먼저 내고, 날씨가 끝나기 전에 교체로 다시 깔 수 있게 남겨두기");
    if (m.abuses() !== null && ctx && !ctx.some(function (o) { return o.weather() === m.abuses(); }))
      u.push("날씨 수혜: " + Roles.weatherKo(m.abuses()) + " 아래에서 " + m.activeAbility() + " 발동 — 이 파티엔 " + jo(Roles.weatherKo(m.abuses()), "을/를") + " 까는 동료가 없어 상대가 깔았을 때만 덤으로 활용");
    else if (m.abuses() !== null) u.push("날씨 수혜: " + Roles.weatherKo(m.abuses()) + " 아래에서 " + m.activeAbility() + " 발동 — 날씨를 까는 동료 뒤에 내기");
    var hz = Roles.hazardBy(m, ctx);
    if ((v = k.H) !== undefined && hz) u.push("설치: " + jo(v, "은/는") + " " + jo(hz.name, "이/가") + " 먼저 깖 — 한 번만 깔리므로 평소엔 공격·교체에 턴을 쓰고, 상대가 치웠거나 " + jo(hz.name, "이/가") + " 못 깔았을 때만 사용");
    else if ((v = k.H) !== undefined && Roles.aceHazard(m, ctx) && !m.offensive()) u.push("설치: 에이스라 " + jo(v, "은/는") + " 덤 — 받으며 오래 버티는 역할이라, 상대가 교체할 것이 뻔한 안전한 턴에 깔아 두면 버티는 동안 피해가 쌓임");
    else if ((v = k.H) !== undefined && Roles.aceHazard(m, ctx)) u.push("설치: 에이스라 " + jo(v, "은/는") + " 덤 — 늦게 나와 마무리하는 역할이므로 설치에 턴을 쓰기보다 공격 우선. 상대가 교체할 것이 뻔한 안전한 턴에만 깔기");
    else if ((v = k.H) !== undefined) u.push("설치: " + (m.format === "D" ? "선발로 나온 턴" : "선봉") + "이나 상대가 교체하는 턴에 " + v + " → 이후 상대가 교체로 들어올 때마다 " + (v === "끈적끈적네트" ? "스피드 1랭크 하락" : v === "독압정" ? "독 상태" : "피해가 쌓임"));
    var rb = Roles.roomBy(m, ctx);
    if ((v = k.T) !== undefined && rb) u.push("트릭룸: " + jo(rb.name, "이/가") + " 먼저 켬 — 트릭룸 중에 다시 쓰면 풀리므로, " + jo(rb.name, "이/가") + " 못 켰거나 5턴이 끝났을 때만 다시 켜는 예비 요원");
    else if ((v = k.T) !== undefined) u.push("트릭룸: " + v + " 후 5턴 동안 느린 동료가 먼저 행동 — 남은 턴을 세며 느린 공격수로 마무리");
    if ((v = k.S) !== undefined) u.push("랭크업: 상대가 교체하거나 약한 공격만 할 수 있을 때 " + v + " → 이후 " + jo(bestAttack(m) || "공격기", "으로/로") + " 연속 처치");
    if ((v = k.P) !== undefined) u.push("교체 연결: 불리한 대면이면 " + jo(v, "으로/로") + " 빠지며 유리한 동료에게 넘김(" + (note(Notes.st, v) === null ? "빠지면서 피해도 줌)" : "빠지면서 효과를 남김)"));
    if ((v = k.R) !== undefined) u.push("회복: HP가 절반 근처면 " + jo(v, "으로/로") + " 회복하며 " + (m.offensive() ? "오래 싸우기" : "받이 역할 유지"));
    if ((v = k.V) !== undefined) u.push("견제: 교체로 받으러 오는 상대나 위협적인 에이스에게 " + v);
    if ((v = k.X) !== undefined) u.push("설치기 제거: 상대 설치기가 깔리면 " + jo(v, "으로/로") + " 치우기");
    if (m.format === "D") {
      if ((v = k.F) !== undefined) u.push("속이기: " + jo(v, "은/는") + " 등장한 첫 턴에만 통함 → " + (!ctx || Roles.isLead(m, ctx) ? "선발로 내서 위험한 상대 하나를 풀죽이고, 그 사이 옆 아군이 순풍·트릭룸·랭크업 또는 집중 공격" : "후발로 나와 처음 행동하는 턴에도 통하므로, 교체나 동료가 쓰러진 뒤 나오자마자 위험한 상대 하나를 풀죽이고 옆 아군이 그 틈에 집중 공격"));
      if ((v = k.Y) !== undefined) u.push("공격 유도: " + jo(v, "으로/로") + " 상대 공격을 자신에게 모아 옆 아군이 안전하게 준비하게 함(같은 턴 상대 범위기는 끌어오지 못함)");
      if ((v = k.Q) !== undefined && Roles.speedClash(m, ctx)) u.push((v === "순풍" ? "순풍" : "스피드 조절") + ": 이 파티는 트릭룸을 쓰므로 트릭룸 중엔 " + jo(v, "을/를") + " 쓰지 않기(" + (v === "순풍" ? "아군이 빨라지면" : "상대가 느려지면") + " 오히려 상대가 먼저 행동). 트릭룸이 끝났거나 못 켰을 때 대신 쓰는 스피드 조절");
      else if ((v = k.Q) !== undefined) u.push(v === "순풍" ? "순풍: 4턴 동안 아군 스피드 2배 — 선발 첫 턴에 쓰고, 남은 턴 수를 세며 공격수를 교대" : "스피드 조절: " + jo(v, "으로/로") + " 상대 스피드를 떨어뜨려 다음 턴부터 아군이 먼저 행동");
      if ((v = k.K) !== undefined) u.push("방어: " + jo(v, "으로/로") + " 상대 두 마리의 집중 공격·속이기를 한 턴 피하고, 옆 아군이 그 틈에 처치하거나 순풍·트릭룸 턴을 흘려보냄");
      var spreadMoves = dmgIdx(m).map(function (j) { return m.moves[j]; }).filter(function (n) { return CalcData.spreadKo.has(n); });
      var allyHit = spreadMoves.filter(function (n) { return CalcData.allyKo.has(n); });
      if (spreadMoves.length) u.push("범위기: " + spreadMoves.join("·") + " — 상대 둘을 함께 공격(대상이 2마리면 위력 0.75배)" +
        (allyHit.length ? ". " + jo(allyHit.join("·"), "은/는") + " 옆 아군도 맞으므로 옆 아군이 무효·반감이거나 방어할 때 사용" + (allyHit.indexOf("지진") >= 0 ? "(지진은 비행·부유 동료와 함께)" : "") : ""));
      if (m.has("I")) u.push("위협: 선발이나 교체로 다시 나올 때마다 상대 두 마리 공격을 함께 1랭크 낮춤");
    }
    var prio = dmgIdx(m).filter(function (j) { return m.infos[j].prio > 0 && m.moves[j] !== "속이기" && m.moves[j] !== "만나자마자"; }).map(function (j) { return m.moves[j]; });  // 첫 턴 전용 기술은 마무리로 못 씀
    if (prio.length) u.push("마무리: 체력이 남은 빠른 상대는 " + jo(prio.join("·"), "으로/로") + " 먼저 처리");
    var main = bestAttack(m);
    var cover = dmgIdx(m).filter(function (j) { return m.typeIdx.indexOf(m.moveType(j)) < 0 && m.infos[j].prio <= 0 && m.moves[j] !== main; }).map(function (j) { return m.moves[j]; });
    if (main !== null) u.push("기본 공격: " + main + (cover.length ? ", 그것이 막히는 상대에게는 " + cover.join("·") : ""));
    var x4 = R18().filter(function (a) { return m.weak[a] >= 4; }), x2 = R18().filter(function (a) { return m.weak[a] === 2; });
    if (x4.length + x2.length > 0)
      u.push("주의: " + (x4.length ? "4배 약점 " + typesKo(x4) + (x2.length ? ", " : "") : "") + (x2.length ? "약점 " + typesKo(x2) : "") + " — 이 타입 기술을 가진 상대 앞에서는 무리하지 말고 교체");
    return u;
  }
  function detail(m) {
    var out = m.name + "  (" + m.typeText() + ")  — " + Roles.describe(m) + "\n";
    var s = Data.byId[m.speciesId];
    if (s) {
      out += fmtKo(m.format) + " 세트 · " + Data.rankText(s) + " · " + Data.sourceNote(s, m.format);
      var mates = Data.matesFor(s, m.format).slice(0, 3).map(function (id) { return Data.byId[id].name; });
      if (mates.length) out += " · 자주 함께: " + mates.join(", ");
      out += "\n";
    }
    out += "세트는 " + fmtKo(m.format) + " 사용률 상위 항목을 묶은 대표 예시입니다. 채용률은 이 종을 쓴 플레이어 중 그 항목을 고른 비율" + sourceText(m) + ".\n\n";
    out += "[도구]\n  " + itemText(m) + "\n\n";
    out += "[특성]\n  " + abilityText(m) + "\n\n";
    out += "[기술 채용 이유]\n";
    for (var i = 0; i < m.moves.length; i++) out += "  " + moveLine(m, i) + "\n";
    out += "\n[SP·성격 설정 이유]\n  " + spText(m) + "\n\n";
    out += "[사용법]\n";
    usage(m).forEach(function (l, n) { out += "  " + (n + 1) + ". " + l + "\n"; });
    return out;
  }
  // ── 덱 운영 가이드 ──
  function rate(x, t) {
    var tTypes = uniq(dmgIdx(t).map(function (j) { return t.moveType(j); }));
    if (!tTypes.length) tTypes = t.typeIdx.slice();
    var def = 0, good = [], bad = [];
    tTypes.forEach(function (ty) {
      var e = x.weak[ty], w = t.typeIdx.indexOf(ty) >= 0 ? 1.5 : 1;
      if (e === 0) { def += 2 * w; good.push(ty); }
      else if (e <= 0.5) { def += (e <= 0.25 ? 1.5 : 1) * w; good.push(ty); }
      else if (e >= 4) { def -= 3 * w; bad.push(ty); }
      else if (e >= 2) { def -= 1.5 * w; bad.push(ty); }
    });
    var off = 0, offMove = null, bestEff = 0;
    dmgIdx(x).forEach(function (j) {
      if (x.infos[j].power === 0) return;
      var e = t.weak[x.moveType(j)];
      if (e > bestEff || (e === bestEff && offMove === null)) { bestEff = e; offMove = x.moves[j]; }
    });
    if (bestEff >= 4) off = 3; else if (bestEff >= 2) off = 2; else if (bestEff >= 1) off = 0.3;
    var xs = x.final(5), ts = t.final(5), spd = xs > ts ? 1 : 0, why = [];
    if (good.length) why.push("받기: " + typesKo(good) + " 반감 이하");
    if (bad.length) why.push("약점 " + typesKo(bad) + " 주의");
    if (bestEff >= 2) why.push("공격: " + offMove + " " + (bestEff >= 4 ? "4배" : "2배"));
    if (xs > ts) why.push("스피드 " + xs + ">" + ts);
    return { m: x, score: def + off + spd, why: why.join(", ") };
  }
  function weaks(m) { var w = R18().filter(function (a) { return m.weak[a] > 1; }); return w.length ? typesKo(w) : "없음"; }
  function names(ms) { return ms.map(function (m) { return m.name; }).join(", "); }
  // 날씨를 까는 포켓몬 자신이 그 날씨로 얻는 것(가진 기술 기준)
  function selfWeather(m) {
    var tbl = { snow: [["눈보라", "눈보라가 반드시 맞음"], ["오로라베일", "오로라베일 사용 가능"]], rain: [["번개", "번개가 반드시 맞음"], ["폭풍", "폭풍이 반드시 맞음"]],
      sun: [["솔라빔", "솔라빔을 모으지 않고 바로 씀"], ["솔라블레이드", "솔라블레이드를 모으지 않고 바로 씀"]] };
    var out = [];
    (tbl[m.weather()] || []).forEach(function (x) { if (m.hasMove(x[0])) out.push(x[1]); });
    if (m.hasMove("웨더볼")) out.push("웨더볼이 날씨 타입·위력 2배");
    return out.length ? "자신의 " + out.join(" · ") : "";
  }
  function byName(d, n) { return d.team.filter(function (m) { return m.name === n; })[0]; }
  function threatLines(d, count) {
    var lines = [], pc = d.format === "D" ? 4 : 3;
    var picks = d.picks.map(function (p) { return byName(d, p); });
    var teamDex = new Set(d.team.map(function (m) { return m.dex; }));
    metaTop(d.format).filter(function (x) { return !teamDex.has(x.dex); }).slice(0, count).forEach(function (t) {
      var rated = orderBy(d.team.map(function (x) { return rate(x, t); }), [[function (a) { return a.score; }, true]]);
      var top = rated.filter(function (a) { return a.score >= 2; }).slice(0, 2);
      var sb = "◇ 상대에 " + jo(t.name + "(" + t.typeText() + ", " + Roles.describe(t) + ")", "이/가") + " 보이면\n";
      if (!top.length) sb += "    확실한 대책 없음 — 그나마 " + jo(rated[0].m.name + "(" + (rated[0].why.length ? rated[0].why : "상성 무난") + ")", "으로/로") + " 상대하되 무리한 맞교환은 피하기";
      else {
        sb += "    대응: " + top.map(function (a) { return a.m.name + "(" + a.why + ")"; }).join(" / ");
        var pickAns = orderBy(picks.map(function (p) { return rated.filter(function (a) { return a.m === p; })[0]; }), [[function (a) { return a.score; }, true]])[0];
        if (pickAns.score >= 2) sb += "\n    선출: 기본 선출 그대로 — " + (top.some(function (a) { return a.m === pickAns.m; }) ? jo(pickAns.m.name, "이/가") : jo(pickAns.m.name + "(" + pickAns.why + ")", "이/가")) + " 담당";
        else {
          var swapIn = top[0].m;
          sb += "\n    선출 변경: " + d.picks.slice(0, pc - 1).concat([swapIn.name]).join(" · ") + "  (" + d.picks[pc - 1] + " 대신 " + swapIn.name + ")";
        }
      }
      lines.push(sb);
    });
    return lines;
  }
  function archetypeLines(d) {
    var t = d.team, lines = [], none = [];
    var phys = function (m) { return m.final(0) * m.final(2); }, spec = function (m) { return m.final(0) * m.final(4); };
    var why = function (m, moves, abilities, items) {
      return moves.filter(function (x) { return m.hasMove(x); }).concat(abilities.filter(function (a) { return m.activeAbility() === a; })).concat(items.filter(function (i) { return m.item === i; })).join("·");
    };
    var tagged = function (f) { return t.filter(function (m) { return f(m).length > 0; }).map(function (m) { return m.name + "(" + f(m) + ")"; }).join(", "); };
    var first = function (arr, f, desc) { return orderBy(arr, [[f, desc]])[0]; };
    var bulkP = first(t, phys, true);
    // 견제 목록과 내구 1위가 같은 포켓몬이면 한 번만 적음
    var tagNot = function (f, ex) { return t.filter(function (m) { return m !== ex && f(m).length > 0; }).map(function (m) { return m.name + "(" + f(m) + ")"; }).join(", "); };
    var pf = function (m) { return why(m, ["도깨비불", "힘흡수", "애교부리기", "깃털댄스", "리플렉터"], ["위협", "퍼코트", "파동의방호"], ["울퉁불퉁멧"]); };
    var physTag = tagNot(pf, bulkP), pOwn = pf(bulkP);
    lines.push("◇ 물리 공격수가 많은 상대: " + (physTag.length ? "견제 " + physTag + " + " : "") + "물리 내구 1위 " + bulkP.name + "(" + (pOwn ? pOwn + " · " : "") + "HP " + bulkP.final(0) + "·방어 " + bulkP.final(2) + ") 선출");
    var bulkS = first(t, spec, true);
    var sf = function (m) { return why(m, ["명상", "바크아웃", "빛의장막", "망각술"], none, ["돌격조끼"]); };
    var specTag = tagNot(sf, bulkS), sOwn = sf(bulkS);
    lines.push("◇ 특수 공격수가 많은 상대: " + (specTag.length ? "견제 " + specTag + " + " : "") + "특수 내구 1위 " + bulkS.name + "(" + (sOwn ? sOwn + " · " : "") + "HP " + bulkS.final(0) + "·특방 " + bulkS.final(4) + ") 선출");
    var setupTag = tagged(function (m) { return why(m, ["흑안개", "앙코르", "울부짖기", "드래곤테일", "도발", "하품"], ["천진"], ["레드카드"]); });
    var prioTag = tagged(function (m) { return dmgIdx(m).filter(function (j) { return m.infos[j].prio > 0 && m.moves[j] !== "속이기" && m.moves[j] !== "만나자마자"; }).map(function (j) { return m.moves[j]; }).join("·"); });  // 첫 턴 전용 기술 제외
    var setupParts = [];
    if (setupTag.length) setupParts.push("저지·강제 교체 " + setupTag);
    if (prioTag.length) setupParts.push("선공기로 마무리 " + prioTag);
    if (!setupParts.length) setupParts.push("전용 저지 수단 없음 — 랭크업하기 전에 먼저 큰 피해를 주고, 팀 최속 " + jo(first(t, function (m) { return m.final(5); }, true).name, "으로/로") + " 견제");
    lines.push("◇ 칼춤·용의춤·나쁜음모 같은 랭크업 에이스: " + setupParts.join(" / "));
    var trParts = [];
    var tauntTag = tagged(function (m) { return why(m, ["도발"], none, none); });
    var ownTrTag = tagged(function (m) { return why(m, ["트릭룸"], none, none); });
    if (tauntTag.length) trParts.push("시동 저지 " + tauntTag);
    if (ownTrTag.length) trParts.push("다시 써서 해제 " + ownTrTag);
    if (!trParts.length) trParts.push("시동 저지 수단 없음");
    var offs = t.filter(function (m) { return m.offensive(); });
    var slowHit = offs.length ? first(offs, function (m) { return m.final(5); }, false) : first(t, function (m) { return m.final(5); }, false);
    if (slowHit.final(5) <= 90) trParts.push("트릭룸 중엔 팀에서 가장 느린 공격수 " + jo(slowHit.name + "(" + slowHit.final(5) + ")", "이/가") + " 유리, 5턴을 교체·방어로 흘려보내기");
    else trParts.push("느린 공격수가 없어(가장 느린 " + slowHit.name + " " + slowHit.final(5) + ") 트릭룸 5턴은 교체·방어로 흘려보내기");
    lines.push("◇ 트릭룸 파티: " + trParts.join(" / "));
    var setters = t.filter(function (m) { return m.weather() !== null; });
    var fireR = t.filter(function (m) { return m.weak[1] < 1; }), waterR = t.filter(function (m) { return m.weak[2] < 1; });
    lines.push("◇ 날씨 파티(쾌청·비·모래·설경): " + (setters.length ? jo(names(setters), "으로/로") + " 날씨 덮어쓰기(나중에 깐 날씨가 적용)" : "날씨를 덮어쓸 포켓몬 없음 — 날씨 턴(보통 5턴)을 교체로 흘려보내기") +
      " / 쾌청 상대엔 불꽃 반감 " + (fireR.length ? names(fireR) : "없음") + " / 비 상대엔 물 반감 " + (waterR.length ? names(waterR) : "없음"));
    var hazTag = tagged(function (m) { return why(m, ["고속스핀", "안개제거", "정리정돈", "도발", "코트체인지"], ["매직미러"], none); });
    var breakTag = tagged(function (m) { return why(m, ["맹독", "소금절이", "칼춤", "용의춤", "나쁜음모", "명상", "벌크업", "나비춤", "껍질깨기"], none, ["구애머리띠", "구애안경"]); });
    lines.push("◇ 설치기·회복으로 버티는 장기전: " + (hazTag.length ? "설치기 대처 " + hazTag : "설치기 대처 수단 없음" + (t.some(function (m) { return m.item === "기합의띠"; }) ? "(기합의띠는 설치기에 깨지기 쉬움)" : "")) +
      " / " + (breakTag.length ? "받이 공략 " + breakTag : "받이를 뚫을 수단이 부족 — 화력 높은 포켓몬 위주 선출"));
    var fastTag = tagged(function (m) { return why(m, none, ["멀티스케일", "탈", "옹골참"], ["구애스카프", "기합의띠"]); });
    var fastest = first(t, function (m) { return m.final(5); }, true);
    var fastParts = [];
    if (fastTag.length) fastParts.push("첫 공격 버티기·선공 " + fastTag);
    if (prioTag.length) fastParts.push("선공기 " + prioTag);
    fastParts.push("팀 최속 " + fastest.name + "(" + fastest.final(5) + ")");
    lines.push("◇ 빠른 공격형: " + fastParts.join(" / "));
    return lines;
  }
  function deckGuide(d) {
    var t = d.team, lead = byName(d, d.picks[0]), ace = d.ace, sup = byName(d, d.picks[2]), ctx = Roles.order(d);
    var sb = d.title + "  ·  유형: " + d.type + "\n";
    sb += d.format === "D"
      ? "더블 배틀: 등록 6마리 중 4마리를 선출해 2마리씩 동시에 싸웁니다. 아래 [기본 선출]은 상대를 모를 때의 기준이고, 상대 팀을 본 뒤에는 「상대별 선출」로 고르세요.\n\n"
      : "싱글 배틀: 등록 6마리 중 3마리를 선출해 1마리씩 싸웁니다. 아래 [기본 선출]은 상대를 모를 때의 기준이고, 상대 팀을 본 뒤에는 「상대별 선출」로 고르세요.\n\n";
    sb += "[덱 컨셉]\n  ";
    var setters = t.filter(function (m) { return m.weather() !== null; });
    if (d.type.endsWith("파티") && setters.length) {
      var w = Roles.mainWeather(t, ace);
      setters = setters.filter(function (m) { return m.weather() === w; });
      var wab = t.filter(function (m) { return m.abuses() === w; }), wabOut = wab.filter(function (m) { return ctx.indexOf(m) >= ctx.n; });
      sb += jo(names(setters), "으로/로") + " " + jo(Roles.weatherKo(w), "을/를") + " 깔고 " + (wab.length
        ? jo(names(wab), "이/가") + " 날씨 안에서 스위핑. 날씨는 보통 5턴(전용 바위 8턴)이라 날씨 시동 → 수혜 포켓몬 순서가 중요합니다." +
          (wabOut.length === wab.length ? " 기본 선출은 상대를 모를 때의 균형 위주라 " + jo(names(wab), "이/가") + " 빠져 있으니, 날씨로 밀어붙일 땐 선출을 바꿔 함께 내세요." : "")
        : "날씨 아래에서 싸웁니다(날씨 수혜 특성 동료는 없음). 날씨는 보통 5턴(전용 바위 8턴).");
    } else if (d.type === "트릭룸") {
      var slowAtk = orderBy(t.filter(function (m) { return m.offensive() && m.final(5) <= 90; }), [[function (m) { return m.final(5); }, false]]).slice(0, 2);
      sb += jo(names(t.filter(function (m) { return m.has("T"); })), "으로/로") + " 트릭룸을 켜고, " + (slowAtk.length
        ? "느린 공격수 " + jo(names(slowAtk), "이/가") + " 5턴 안에 먼저 때립니다."
        : "상대의 빠른 파티·순풍을 뒤집습니다. 다만 팀에 아주 느린 공격수(스피드 90 이하)가 없어, 트릭룸 중엔 아군도 느린 쪽부터 행동한다는 점을 계산해 쓰세요.");
    } else if (d.type === "순풍")
      sb += jo(names(t.filter(function (m) { return m.hasMove("순풍"); })), "으로/로") + " 순풍을 켜고 4턴 동안 아군 스피드 2배 상태에서 공격수가 먼저 두 마리를 압박합니다. 순풍이 끝나는 턴을 세며 다시 켜거나 마무리합니다.";
    else if (d.format === "D")
      sb += "선발 두 마리가 속이기·위협·스피드 조절로 판을 만들고, 에이스가 범위기·집중 공격으로 수를 줄입니다. 상대 두 마리 중 더 위험한 쪽을 함께 때려 먼저 쓰러뜨리는 것이 기본입니다.";
    else if (d.type === "공격형")
      sb += "교체로 받기보다 매 턴 압박합니다. 선봉이 길을 열고 에이스가 마무리, 내구가 낮은 만큼 상대보다 먼저 치는 것이 핵심입니다.";
    else if (d.type === "내구형")
      sb += "받이 위주로 교체하며 상대 공격을 흡수하고, 설치기·상태이상·회복으로 천천히 이깁니다. 상대 에이스를 받을 포켓몬을 남겨두는 것이 핵심입니다.";
    else sb += "공격수와 받이가 섞인 구성. 불리한 대면은 교체로 받고, 유리한 대면에서 에이스가 압박합니다.";
    sb += "\n  에이스 " + ace.name + ": " + Roles.describe(ace, ctx) + " · 약점 " + weaks(ace) + "\n\n";
    sb += "[기본 선출] " + d.picks.join(" · ") + "\n";
    if (d.format === "D") {
      var b2 = byName(d, d.picks[3]);
      sb += "  선발 " + lead.name + ": " + Roles.describe(lead, ctx) + " — 첫 턴에 에이스가 안전하게 움직이도록 판을 만듦\n";
      sb += "  선발 " + ace.name + ": " + Roles.describe(ace, ctx) + (ace.offensive() || dmgIdx(ace).length >= 3 ? " — 옆 포켓몬이 만든 턴에 화력을 쏟음" : " — 옆 포켓몬과 함께 판을 만드는 파티의 중심") + "\n";
      var cov2 = R18().filter(function (a) { return ace.weak[a] > 1 && sup.weak[a] < 1; });
      sb += "  후발 " + sup.name + ": " + Roles.describe(sup, ctx) + (cov2.length ? " — 에이스의 약점 " + typesKo(cov2) + " 공격을 받아줌" : " — 선발 한 자리가 비면 바로 이어서 투입") + "\n";
      sb += "  후발 " + b2.name + ": " + Roles.describe(b2, ctx) + " — 선발이 쓰러지거나 교체가 필요할 때 투입\n\n";
    } else {
      sb += "  선봉 " + lead.name + ": " + Roles.describe(lead, ctx) + " — 첫 턴부터 할 일이 분명해 먼저 냄\n";
      sb += "  에이스 " + ace.name + ": " + Roles.describe(ace, ctx) + (ace.offensive() || dmgIdx(ace).length >= 3 ? " — 상대 받이를 먼저 소모시킨 뒤 꺼내 마무리" : " — 상대 공격을 받아내며 오래 버티는 파티의 축") + "\n";
      var cover = R18().filter(function (a) { return ace.weak[a] > 1 && sup.weak[a] < 1; });
      sb += "  보조 " + sup.name + ": " + Roles.describe(sup, ctx) + (cover.length ? " — 에이스의 약점 " + typesKo(cover) + " 공격을 대신 받음" : " — 에이스와 함께 쓰인 데이터가 많은 동료") + "\n\n";
    }
    var common = R18().filter(function (a) { return t.filter(function (m) { return m.weak[a] > 1; }).length >= 3 && t.filter(function (m) { return m.weak[a] < 1; }).length <= 1; });
    if (common.length) {
      sb += "[팀 공통 약점] " + typesKo(common) + " — " + common.map(function (a) {
        var r = t.filter(function (m) { return m.weak[a] < 1; });
        return TYPE_KO[a] + ": " + (r.length ? names(r) + "만 반감 이하라 이 타입 공격수가 보이면 꼭 선출" : "반감 포켓몬 없음, 먼저 쓰러뜨려야 함");
      }).join(" / ") + "\n\n";
    }
    sb += "[상대별 선출 — " + fmtKo(d.format) + " 사용 상위 포켓몬 기준]\n";
    threatLines(d, 12).forEach(function (l) { sb += "  " + l + "\n"; });
    sb += "\n[상대 유형별 선출]\n";
    archetypeLines(d).forEach(function (l) { sb += "  " + l + "\n"; });
    sb += "\n[포켓몬별 역할과 사용법]\n";
    var threats = metaTop(d.format).filter(function (x) { return !t.some(function (m) { return m.dex === x.dex; }); }).slice(0, 20);
    t.forEach(function (m) {
      var pos = d.format === "D"
        ? (m === lead ? "선발 · 기본 선출" : m === ace ? "선발 에이스 · 기본 선출" : d.picks.indexOf(m.name) >= 0 ? "후발 · 기본 선출" : "교체 후보")
        : (m === lead ? "선봉 · 기본 선출" : m === ace ? "에이스 · 기본 선출" : m === sup ? "보조 · 기본 선출" : "교체 후보");
      sb += "■ " + m.name + " [" + pos + "]  " + m.typeText() + " / " + (m.item.length ? m.item : "도구 없음") + "\n";
      sb += "  역할: " + Roles.describe(m, ctx) + "\n";
      var helps = [];
      t.forEach(function (o) {
        if (o === m) return;
        var c = R18().filter(function (a) { return o.weak[a] > 1 && m.weak[a] < 1; });
        if (c.length) helps.push(o.name + "의 " + typesKo(c));
      });
      if (helps.length) sb += "  동료 보완: " + helps.slice(0, 3).join(" / ") + " 약점 공격을 대신 받음\n";
      var goodVs = threats.filter(function (x) { var r = orderBy(t.map(function (o) { return rate(o, x); }), [[function (a) { return a.score; }, true]])[0]; return r.m === m && r.score >= 2; }).map(function (x) { return x.name; });
      if (goodVs.length) sb += "  이럴 때 선출: 상대에 " + jo(goodVs.slice(0, 5).join(", "), "이/가") + " 있을 때 팀 내 최선의 대응\n";
      else if (pos === "교체 후보") sb += "  이럴 때 선출: 기본 선출 중 하나가 상대와 상성이 나쁠 때 같은 역할(" + Roles.describe(m, ctx) + ")로 교체\n";
      usage(m, ctx).forEach(function (l, n) { sb += "    " + (n + 1) + ". " + l + "\n"; });
      sb += "\n";
    });
    sb += "※ 상대 대표 세트·대응 점수는 사용률 데이터와 타입 상성으로 계산한 참고값입니다. 실제 상대의 도구·기술은 다를 수 있습니다.\n";
    return sb;
  }
  return { metaTop: metaTop, detail: detail, usage: usage, deckGuide: deckGuide, threatLines: threatLines, pct: pct };
})();

// ───────────── 데미지 계산기 데이터 ─────────────
var CalcData = (function () {
  var moves = [], moveById = {}, moveByKo = {}, abilityKo = {}, abilityByKo = {}, items = [], itemByKo = {}, itemKo = {}, forms = [], formByKey = {}, spreadKo = new Set(), allyKo = new Set();
  var abilityText = {}, itemText = {}, stones = {};
  var sprites = new Set(DATA.sprites), icons = new Set(DATA.icons);
  var sec = "";
  DATA.calc.forEach(function (line) {
    if (line[0] === "#") { sec = line; return; }
    var f = line.split("|");
    switch (sec) {
      case "#MOVES":
        var mv = { id: f[0], ko: f[1], type: tIdx(f[2]), power: +f[3], cls: +f[4], acc: +f[5], prio: +f[6], target: +f[7], flags: f[8], minHits: +f[9], maxHits: +f[10], secondary: f[11] === "1" };
        mv.spread = mv.target === 9 || mv.target === 11;
        mv.label = mv.ko + " [" + TYPE_KO[mv.type] + "·" + (mv.cls === 2 ? "물리" : "특수") + "·" + (mv.power > 0 ? mv.power : "변동") + "]";
        mv.idx = moves.length;
        moves.push(mv); moveById[mv.id] = mv; moveByKo[mv.ko] = mv;
        if (mv.spread) spreadKo.add(mv.ko);
        if (mv.target === 9) allyKo.add(mv.ko);  // 옆 아군까지 맞는 범위기(지진·파도타기 등)
        break;
      case "#ABILITIES": abilityKo[f[0]] = f[1]; abilityByKo[f[1]] = f[0]; break;
      case "#ITEMS": items.push([f[0], f[1]]); itemByKo[f[1]] = f[0]; itemKo[f[0]] = f[1]; break;
      case "#FORMS":
        var fm = {
          key: f[0], dex: f[1], name: f[2], types: f[3].split("/").map(tIdx), stats: f[4].split(",").map(Number),
          abilities: f[5].split(",").filter(function (x) { return x.length > 0; }), weightKg: parseFloat(f[6]) / 10,
          moveIdx: f[7].length ? f[7].split(",").map(Number) : [], spriteId: f[8], baseKey: f[9], isMega: f[10] === "1"
        };
        fm.label = fm.name + " (" + fm.types.map(function (x) { return TYPE_KO[x]; }).join("·") + ")";
        forms.push(fm); formByKey[fm.key] = fm;
        break;
      case "#ABILITYTEXT": abilityText[f[0]] = f[1]; break;
      case "#ITEMTEXT": itemText[f[0]] = f[1]; break;
      case "#STONES": stones[f[0]] = [f[1], f[2]]; break;
    }
  });
  function megaSuffix(f) { var m = /mega([xyz])$/.exec(f.key); return m ? m[1].toUpperCase() : ""; }
  function stoneFor(mega) {
    if (!mega || !mega.isMega) return null;
    var suf = megaSuffix(mega);
    for (var k in stones) if (stones[k][0] === mega.dex && stones[k][1] === suf) return k;
    return null;
  }
  function megaFor(form, itemId) {
    var st = stones[itemId];
    if (!form || form.isMega || !itemId || !st || st[0] !== form.dex) return null;
    var c = forms.filter(function (x) { return x.isMega && x.dex === form.dex && megaSuffix(x) === st[1]; });
    var a = c.filter(function (x) { return x.baseKey === form.key; })[0];
    if (a) return a;
    if (form.name.indexOf("의 모습") >= 0) return null;
    return c.filter(function (x) { return formByKey[x.baseKey] && formByKey[x.baseKey].name.indexOf("의 모습") < 0; })[0] || c[0] || null;
  }
  function abilityName(id) { return !id ? "(없음)" : abilityKo[id] || id; }
  function itemName(id) { return !id ? "(없음)" : itemKo[id] || id; }
  function abilityInfo(id) {
    var name = abilityName(id), t = abilityText[id], n = note(Notes.ab, name);
    var s = "특성: " + name + "\n\n";
    if (t) s += "[게임 내 설명]\n" + t + "\n\n";
    if (n) s += "[해설]\n" + n + "\n\n";
    if (!t && !n) s += "설명 데이터가 없습니다.\n\n";
    return s + "※ 게임 내 설명은 본가 게임 문구(PokeAPI)이며, 챔피언스 신규 특성은 해설만 표시합니다.";
  }
  function itemInfo(id) {
    if (!id) return "도구 없음";
    var name = itemName(id), t = itemText[id], parts = [name];
    if (t) parts.push(t);
    var n = note(Notes.it, name);
    if (n && n !== t) parts.push("해설: " + n);
    return parts.join("\n");
  }
  function formFor(m) {
    var b = formByKey[m.speciesId] || null;
    if (!m.isMega) return b;
    var c = forms.filter(function (x) { return x.isMega && x.baseKey === m.speciesId; });
    if (!c.length) c = forms.filter(function (x) { return x.isMega && x.dex === m.dex; });
    return c.filter(function (x) { return x.name === m.name; })[0] || c.filter(function (x) { return x.name.indexOf(m.name) === 0; })[0] || c[0] || b;
  }
  return {
    moves: moves, moveById: moveById, moveByKo: moveByKo, abilityKo: abilityKo, abilityByKo: abilityByKo, items: items, itemByKo: itemByKo, itemKo: itemKo,
    forms: forms, formByKey: formByKey, spreadKo: spreadKo, allyKo: allyKo, stones: stones, abilityText: abilityText, itemText: itemText,
    stoneFor: stoneFor, megaFor: megaFor, abilityName: abilityName, itemName: itemName, abilityInfo: abilityInfo, itemInfo: itemInfo, formFor: formFor,
    hasSprite: function (id) { return !!id && sprites.has(id); }, hasIcon: function (id) { return !!id && icons.has(id); },
    spriteFor: function (m) { var f = formFor(m); return f && sprites.has(f.spriteId) ? f.spriteId : null; }
  };
})();

// ───────────── 데미지 계산 (9세대 공식, Showdown 계산기와 같은 반올림) ─────────────
function CalcSide() { this.form = null; this.ability = ""; this.item = ""; this.status = ""; this.nature = 12; this.hpPct = 100; this.sp = [0, 0, 0, 0, 0, 0]; this.boost = [0, 0, 0, 0, 0, 0]; }
CalcSide.prototype.stat = function (i) {
  var v = this.form.stats[i] + this.sp[i];
  if (i === 0) return v;
  if (i === NAT_UP[this.nature]) return Math.floor(v * 11 / 10);
  if (i === NAT_DOWN[this.nature]) return Math.floor(v * 9 / 10);
  return v;
};
CalcSide.prototype.maxHp = function () { return this.stat(0); };
CalcSide.prototype.curHp = function () { return Math.max(1, Math.floor(this.stat(0) * this.hpPct / 100)); };
CalcSide.prototype.hasType = function (t) { return this.form.types.indexOf(t) >= 0; };
CalcSide.prototype.grounded = function () { return !this.hasType(9) && this.ability !== "levitate" && this.ability !== "eelevate" && this.item !== "airballoon"; };
CalcSide.prototype.speed = function (f) {
  var s = DamageCalc.applyBoost(this.stat(5), this.boost[5]), ab = this.ability;
  if (this.item === "choicescarf") s *= 1.5;
  if (this.status === "par" && ab !== "quickfeet") s *= 0.5;
  if (ab === "quickfeet" && this.status !== "") s *= 1.5;
  if ((ab === "chlorophyll" && f.weather === "sun") || (ab === "swiftswim" && f.weather === "rain") || (ab === "sandrush" && f.weather === "sand") ||
    (ab === "slushrush" && f.weather === "snow") || (ab === "surgesurfer" && f.terrain === "electric")) s *= 2;
  return Math.floor(s);
};
function CalcField(o) {
  this.doubles = false; this.spreadTwo = true; this.crit = false; this.movesLast = false; this.cond2x = false; this.helpingHand = false;
  this.reflect = false; this.lightScreen = false; this.auroraVeil = false; this.weather = ""; this.terrain = ""; this.hits = 0; this.count = 0;
  if (o) for (var k in o) this[k] = o[k];
}

var DamageCalc = (function () {
  var typeItems = { silkscarf: 0, charcoal: 1, mysticwater: 2, magnet: 3, miracleseed: 4, nevermeltice: 5, blackbelt: 6, poisonbarb: 7, softsand: 8, sharpbeak: 9, twistedspoon: 10, silverpowder: 11, hardstone: 12, spelltag: 13, dragonfang: 14, blackglasses: 15, metalcoat: 16, fairyfeather: 17 };
  var resistBerries = { chilanberry: 0, occaberry: 1, passhoberry: 2, wacanberry: 3, rindoberry: 4, yacheberry: 5, chopleberry: 6, kebiaberry: 7, shucaberry: 8, cobaberry: 9, payapaberry: 10, tangaberry: 11, chartiberry: 12, kasibberry: 13, habanberry: 14, colburberry: 15, babiriberry: 16, roseliberry: 17 };
  var recoil = new Set(["bravebird", "doubleedge", "flareblitz", "headsmash", "wildcharge", "woodhammer", "wavecrash", "headlongrush", "highjumpkick", "jumpkick", "takedown", "volttackle", "submission", "headcharge", "lightofruin"]);
  var cond2x = new Set(["assurance", "stompingtantrum", "temperflare", "avalanche", "revenge", "boltbeak", "fishiousrend", "lashout", "retaliate", "payback", "wakeupslap", "smellingsalts"]);
  function pokeRound(x) { var fl = Math.floor(x); return x - fl > 0.5 ? fl + 1 : fl; }
  function chain(mods) { var m = 4096; mods.forEach(function (x) { m = Math.floor((m * x + 2048) / 4096); }); return m; }
  function mod(v, md) { return pokeRound(v * md / 4096); }
  function applyBoost(stat, st) { return st >= 0 ? Math.floor(stat * (2 + st) / 2) : Math.floor(stat * 2 / (2 - st)); }
  function X(md) { return "×" + String(Math.round(md / 4096 * 100) / 100); }
  var Ab = function (id) { return CalcData.abilityName(id); }, It = function (id) { return CalcData.itemName(id); };
  function isMegaStone(id) { return /나이트[XYZ]?$/.test(CalcData.itemName(id)); }
  function has(mv, c) { return mv.flags.indexOf(c) >= 0; }

  function run(a, d, mv, f) {
    var r = { error: null, hitRolls: [], maxHp: 0, curHp: 0, type: 0, minTotal: 0, maxTotal: 0, eff: 1, notes: [], ko: "" }, n = r.notes;
    if (!a.form || !d.form) { r.error = "포켓몬을 선택하세요"; return r; }
    r.maxHp = d.maxHp(); r.curHp = d.curHp();
    if (!mv) { r.error = "기술을 선택하세요"; return r; }
    var id = mv.id, physical = mv.cls === 2, weather = f.weather;
    if (weather !== "" && (a.ability === "cloudnine" || a.ability === "airlock" || d.ability === "cloudnine" || d.ability === "airlock")) { n.push("날씨부정: 날씨 효과 없음"); weather = ""; }
    var mold = a.ability === "moldbreaker" || a.ability === "teravolt" || a.ability === "turboblaze";
    var dAb = d.ability;
    if (mold && dAb !== "" && dAb !== "prismarmor" && dAb !== "shadowshield") { n.push(Ab(a.ability) + ": 상대 특성(" + Ab(dAb) + ") 무시"); dAb = ""; }
    var bpMods = [], atkMods = [], defMods = [], finalMods = [];
    // 기술 타입
    var type = mv.type, bp = mv.power;
    if (id === "weatherball") {
      var w = weather === "" && a.ability === "megasol" ? "sun" : weather;
      if (w !== "") { type = w === "sun" ? 1 : w === "rain" ? 2 : w === "sand" ? 12 : 5; bp = 100; n.push("웨더볼: " + TYPE_KO[type] + " 타입·위력 100"); }
    }
    if (id === "terrainpulse" && f.terrain !== "" && a.grounded()) {
      type = f.terrain === "electric" ? 3 : f.terrain === "grassy" ? 4 : f.terrain === "psychic" ? 10 : 17; bp = 100;
      n.push("대지의파동: " + TYPE_KO[type] + " 타입·위력 100");
    }
    if (type === 0 && id !== "weatherball" && id !== "terrainpulse") {
      var to = a.ability === "aerilate" ? 9 : a.ability === "pixilate" ? 17 : a.ability === "refrigerate" ? 5 : a.ability === "dragonize" ? 14 : -1;
      if (to >= 0) { type = to; bpMods.push(4915); n.push(Ab(a.ability) + ": 노말 → " + TYPE_KO[to] + ", 위력 ×1.2"); }
    }
    if (a.ability === "normalize") { type = 0; bpMods.push(4915); n.push("노말스킨: 노말 타입, 위력 ×1.2"); }
    if (a.ability === "liquidvoice" && has(mv, "s")) { type = 2; n.push("촉촉보이스: 물 타입"); }
    r.type = type;
    // 상성·무효
    var e = 1;
    d.form.types.forEach(function (dt) {
      var x = eff(type, dt);
      if (x === 0 && dt === 13 && (type === 0 || type === 6) && (a.ability === "scrappy" || a.ability === "mindseye")) { x = 1; n.push(Ab(a.ability) + ": 고스트에게 명중"); }
      if (id === "freezedry" && dt === 2) x = 2;
      e *= x;
    });
    var immune = null;
    if (type === 8 && (dAb === "levitate" || dAb === "eelevate")) immune = Ab(dAb);
    else if (type === 8 && d.item === "airballoon") immune = "풍선";
    else if (type === 1 && (dAb === "flashfire" || dAb === "wellbakedbody")) immune = Ab(dAb);
    else if (type === 2 && (dAb === "waterabsorb" || dAb === "stormdrain" || dAb === "dryskin")) immune = Ab(dAb);
    else if (type === 3 && (dAb === "voltabsorb" || dAb === "lightningrod" || dAb === "motordrive")) immune = Ab(dAb);
    else if (type === 4 && dAb === "sapsipper") immune = Ab(dAb);
    else if (type === 8 && dAb === "eartheater") immune = Ab(dAb);
    else if (has(mv, "l") && dAb === "bulletproof") immune = Ab(dAb);
    else if (has(mv, "s") && dAb === "soundproof") immune = Ab(dAb);
    if (immune !== null) { r.eff = 0; r.error = "효과 없음 — 상대의 " + jo(immune, "으로/로") + " 무효"; return r; }
    if (e === 0) { r.eff = 0; r.error = "효과 없음 — " + TYPE_KO[type] + " 기술은 " + d.form.types.map(function (x) { return TYPE_KO[x]; }).join("·") + " 타입에 맞지 않음"; return r; }
    r.eff = e;
    if (e !== 1) n.push((e > 1 ? "효과 굉장 ×" : "효과 별로 ×") + e);
    // 계산할 수 없는 기술·고정 피해
    if (["counter", "mirrorcoat", "metalburst", "comeuppance", "bide"].indexOf(id) >= 0) { r.error = "받은 피해에 비례하는 기술이라 미리 계산할 수 없음"; return r; }
    if (["fissure", "horndrill", "guillotine", "sheercold"].indexOf(id) >= 0) { r.error = "일격필살 기술: 명중하면 바로 기절 (명중 30%)" + (dAb === "sturdy" ? " — 상대 옹골참이면 무효" : ""); return r; }
    var fixed = -1;
    if (id === "seismictoss" || id === "nightshade") fixed = 50;
    else if (id === "superfang" || id === "ruination") fixed = Math.max(1, Math.floor(d.curHp() / 2));
    else if (id === "finalgambit") fixed = a.curHp();
    else if (id === "endeavor") {
      fixed = d.curHp() - a.curHp();
      if (fixed <= 0) { r.error = "실패 — 죽기살기는 자신의 남은 HP(" + a.curHp() + ")가 상대(" + d.curHp() + ")보다 적어야 피해를 줌 (공격 측 현재 HP %를 낮춰 보세요)"; return r; }
      n.push("상대 HP를 자신의 남은 HP(" + a.curHp() + ")까지 깎음");
    }
    if (fixed >= 0) {
      n.push("고정 피해 기술 (능력치·도구 영향 없음)");
      var fr = []; for (var q = 0; q < 16; q++) fr.push(fixed);
      r.hitRolls.push(fr); finish(r, d, dAb, 1); return r;
    }
    // 위력
    switch (id) {
      case "eruption": case "waterspout": case "dragonenergy":
        bp = Math.max(1, Math.floor(150 * a.curHp() / a.maxHp())); n.push("자신의 HP " + a.hpPct + "% → 위력 " + bp); break;
      case "grassknot": case "lowkick":
        var wt = d.form.weightKg; bp = wt < 10 ? 20 : wt < 25 ? 40 : wt < 50 ? 60 : wt < 100 ? 80 : wt < 200 ? 100 : 120; n.push("상대 무게 " + wt + "kg → 위력 " + bp); break;
      case "heavyslam": case "heatcrash":
        var ratio2 = a.form.weightKg / Math.max(0.1, d.form.weightKg); bp = ratio2 >= 5 ? 120 : ratio2 >= 4 ? 100 : ratio2 >= 3 ? 80 : ratio2 >= 2 ? 60 : 40; n.push("무게 비 " + ratio2.toFixed(1) + "배 → 위력 " + bp); break;
      case "storedpower": case "powertrip":
        bp = 20 + 20 * sum(a.boost.slice(1).filter(function (x) { return x > 0; })); n.push("랭크 상승 합계로 위력 " + bp); break;
      case "ragefist": bp = 50 + 50 * Math.min(6, f.count); n.push("맞은 횟수 " + Math.min(6, f.count) + " → 위력 " + bp); break;
      case "lastrespects": bp = 50 + 50 * Math.min(5, f.count); n.push("쓰러진 아군 " + Math.min(5, f.count) + " → 위력 " + bp); break;
      case "facade": if (a.status !== "" && a.status !== "slp") { bp *= 2; n.push("객기: 상태이상이라 위력 2배"); } break;
      case "hex": case "infernalparade": if (d.status !== "") { bp *= 2; n.push("상대 상태이상: 위력 2배"); } break;
      case "venoshock": case "barbbarrage": if (d.status === "psn" || d.status === "tox") { bp *= 2; n.push("상대 독: 위력 2배"); } break;
      case "brine": if (d.hpPct <= 50) { bp *= 2; n.push("상대 HP 절반 이하: 위력 2배"); } break;
      case "acrobatics": if (a.item === "") { bp *= 2; n.push("도구 없음: 위력 2배"); } break;
      case "knockoff": if (d.item !== "" && !isMegaStone(d.item)) { bpMods.push(6144); n.push("상대가 도구를 가짐: 위력 ×1.5"); } break;
      case "solarbeam": case "solarblade": if (weather === "rain" || weather === "sand" || weather === "snow") { bpMods.push(2048); n.push("날씨 때문에 위력 절반"); } break;
      case "risingvoltage": if (f.terrain === "electric" && d.grounded()) { bp *= 2; n.push("일렉트릭필드: 위력 2배"); } break;
      case "expandingforce": if (f.terrain === "psychic" && a.grounded()) { bpMods.push(6144); n.push("사이코필드: 위력 ×1.5"); } break;
      case "mistyexplosion": if (f.terrain === "misty" && a.grounded()) { bpMods.push(6144); n.push("미스트필드: 위력 ×1.5"); } break;
    }
    if (id === "payback" && f.movesLast) { bp *= 2; n.push("나중에 행동: 위력 2배"); }
    else if (f.cond2x && cond2x.has(id)) { bp *= 2; n.push("조건 충족: 위력 2배"); }
    if (bp <= 0) { r.error = "위력이 상황마다 달라 이 계산기에서 지원하지 않는 기술"; return r; }
    var A = a.ability;
    if (A === "ironfist" && has(mv, "p")) { bpMods.push(4915); n.push("철주먹 ×1.2"); }
    if (A === "strongjaw" && has(mv, "b")) { bpMods.push(6144); n.push("옹골찬턱 ×1.5"); }
    if (A === "megalauncher" && has(mv, "u")) { bpMods.push(6144); n.push("메가런처 ×1.5"); }
    if (A === "toxicboost" && (a.status === "psn" || a.status === "tox") && physical) { bpMods.push(8192); n.push("독폭주: 위력 ×2"); }  // 챔피언스 12/2 패치 (본가는 1.5배)
    if (A === "sharpness" && has(mv, "k")) { bpMods.push(6144); n.push("예리함 ×1.5"); }
    if (A === "toughclaws" && has(mv, "c")) { bpMods.push(5325); n.push("단단한발톱 ×1.3"); }
    if (A === "sheerforce" && mv.secondary) { bpMods.push(5325); n.push("우격다짐 ×1.3 (추가 효과 없어짐)"); }
    if (A === "punkrock" && has(mv, "s")) { bpMods.push(5325); n.push("펑크록 ×1.3"); }
    if (A === "reckless" && recoil.has(id)) { bpMods.push(4915); n.push("이판사판 ×1.2"); }
    if (A === "sandforce" && weather === "sand" && (type === 8 || type === 12 || type === 16)) { bpMods.push(5325); n.push("모래의힘 ×1.3"); }
    if (A === "analytic" && f.movesLast) { bpMods.push(5325); n.push("애널라이즈 ×1.3"); }
    if (A === "steelyspirit" && type === 16) { bpMods.push(6144); n.push("강철정신 ×1.5"); }
    if (A === "firemane" && type === 1) { bpMods.push(6144); n.push("불꽃의갈기 ×1.5"); }
    if (A === "supremeoverlord" && f.count > 0) { var so = [4096, 4506, 4915, 5325, 5734, 6144]; bpMods.push(so[Math.min(5, f.count)]); n.push("총대장 " + X(so[Math.min(5, f.count)])); }
    if (type === 17 && (A === "fairyaura" || dAb === "fairyaura")) { bpMods.push(5448); n.push("페어리오라 ×1.33"); }
    if (f.helpingHand) { bpMods.push(6144); n.push("도우미 ×1.5"); }
    if (a.item === "muscleband" && physical) { bpMods.push(4505); n.push("힘의머리띠 ×1.1"); }
    if (a.item === "wiseglasses" && !physical) { bpMods.push(4505); n.push("박식안경 ×1.1"); }
    if (a.item in typeItems && typeItems[a.item] === type) { bpMods.push(4915); n.push(It(a.item) + " ×1.2"); }
    if (a.grounded() && ((f.terrain === "electric" && type === 3) || (f.terrain === "grassy" && type === 4) || (f.terrain === "psychic" && type === 10))) { bpMods.push(5325); n.push("필드 강화 ×1.3"); }
    if (f.terrain === "misty" && type === 14 && d.grounded()) { bpMods.push(2048); n.push("미스트필드: 드래곤 위력 절반"); }
    if (f.terrain === "grassy" && (id === "earthquake" || id === "bulldoze") && d.grounded()) { bpMods.push(2048); n.push("그래스필드: 위력 절반"); }
    if (dAb === "dryskin" && type === 1) { bpMods.push(5120); n.push("상대 건조피부: 불꽃 ×1.25"); }
    // 공격 능력치
    var atkIdx = physical ? 1 : 3, defIdx = physical ? 2 : 4;
    if (id === "psyshock" || id === "psystrike" || id === "secretsword") { defIdx = 2; n.push("상대 방어로 계산하는 특수기"); }
    var src = a;
    if (id === "foulplay") { src = d; n.push("속임수: 상대 공격으로 계산"); }
    if (id === "bodypress") { atkIdx = 2; n.push("바디프레스: 자신의 방어로 계산"); }
    var aStage = src.boost[atkIdx];
    if (dAb === "unaware" && aStage !== 0) { aStage = 0; n.push("상대 천진: 공격 측 랭크 무시"); }
    if (f.crit && aStage < 0) { aStage = 0; n.push("급소: 떨어진 공격 랭크 무시"); }
    var atk = applyBoost(src.stat(atkIdx), aStage);
    if ((A === "hugepower" || A === "purepower") && atkIdx === 1) { atkMods.push(8192); n.push(Ab(A) + ": 공격 ×2"); }
    if (A === "guts" && a.status !== "" && physical) { atkMods.push(6144); n.push("근성: 공격 ×1.5"); }
    if (a.flash && type === 1) { atkMods.push(6144); n.push("타오르는불꽃 발동 ×1.5"); }
    if (A === "hustle" && physical) { atkMods.push(6144); n.push("의욕: 공격 ×1.5"); }
    if (A === "solarpower" && !physical && weather === "sun") { atkMods.push(6144); n.push("선파워: 특공 ×1.5"); }
    if (a.curHp() * 3 <= a.maxHp() && ((A === "blaze" && type === 1) || (A === "torrent" && type === 2) || (A === "overgrow" && type === 4) || (A === "swarm" && type === 11))) { atkMods.push(6144); n.push(Ab(A) + ": HP 1/3 이하 ×1.5"); }
    if (A === "dragonsmaw" && type === 14) { atkMods.push(6144); n.push("용의턱 ×1.5"); }
    if (A === "transistor" && type === 3) { atkMods.push(5325); n.push("트랜지스터 ×1.3"); }
    if (A === "waterbubble" && type === 2) { atkMods.push(8192); n.push("수포: 물 ×2"); }
    if (A === "steelworker" && type === 16) { atkMods.push(6144); n.push("강철술사 ×1.5"); }
    if (A === "rockypayload" && type === 12) { atkMods.push(6144); n.push("바위나르기 ×1.5"); }
    if (a.item === "choiceband" && physical) { atkMods.push(6144); n.push("구애머리띠: 공격 ×1.5"); }
    if (a.item === "choicespecs" && !physical) { atkMods.push(6144); n.push("구애안경: 특공 ×1.5"); }
    if (a.item === "lightball" && a.form.baseKey.indexOf("pikachu") === 0) { atkMods.push(8192); n.push("전기구슬 ×2"); }
    if (dAb === "thickfat" && (type === 1 || type === 5)) { atkMods.push(2048); n.push("상대 두꺼운지방 ×0.5"); }
    if (dAb === "heatproof" && type === 1) { atkMods.push(2048); n.push("상대 내열 ×0.5"); }
    if (dAb === "waterbubble" && type === 1) { atkMods.push(2048); n.push("상대 수포 ×0.5"); }
    if (dAb === "purifyingsalt" && type === 13) { atkMods.push(2048); n.push("상대 정화의소금 ×0.5"); }
    atk = Math.max(1, mod(atk, chain(atkMods)));
    // 방어 능력치
    var dStage = d.boost[defIdx];
    if (A === "unaware" && dStage !== 0) { dStage = 0; n.push("천진: 상대 방어 랭크 무시"); }
    if (f.crit && dStage > 0) { dStage = 0; n.push("급소: 오른 방어 랭크 무시"); }
    var def = applyBoost(d.stat(defIdx), dStage);
    if (weather === "sand" && d.hasType(12) && defIdx === 4) { defMods.push(6144); n.push("모래바람: 바위 타입 특방 ×1.5"); }
    if (weather === "snow" && d.hasType(5) && defIdx === 2) { defMods.push(6144); n.push("설경: 얼음 타입 방어 ×1.5"); }
    if (dAb === "furcoat" && defIdx === 2) { defMods.push(8192); n.push("상대 퍼코트: 방어 ×2"); }
    if (dAb === "marvelscale" && d.status !== "" && defIdx === 2) { defMods.push(6144); n.push("상대 이상한비늘 ×1.5"); }
    if (dAb === "grasspelt" && f.terrain === "grassy" && defIdx === 2) { defMods.push(6144); n.push("상대 풀모피 ×1.5"); }
    if (d.item === "assaultvest" && defIdx === 4) { defMods.push(6144); n.push("상대 돌격조끼: 특방 ×1.5"); }
    def = Math.max(1, mod(def, chain(defMods)));
    // 최종 보정
    var spread = f.doubles && mv.spread && f.spreadTwo;
    if (spread) n.push("범위기 대상 2마리 ×0.75");
    var weatherMod = 4096;
    var sunMoves = weather === "sun" || (A === "megasol" && weather !== "rain");
    if (A === "megasol" && weather !== "sun") n.push("메가솔라: 쾌청처럼 계산");
    if (sunMoves) { if (type === 1) weatherMod = 6144; else if (type === 2) weatherMod = 2048; }
    else if (weather === "rain") { if (type === 2) weatherMod = 6144; else if (type === 1) weatherMod = 2048; }
    if (weatherMod !== 4096) n.push("날씨 " + X(weatherMod));
    var protean = A === "protean" || A === "libero";
    var stab = a.hasType(type) || protean;
    var stabMod = A === "adaptability" && a.hasType(type) ? 8192 : 6144;
    if (stab) n.push((protean && !a.hasType(type) ? Ab(A) + ": " : "") + "자속 " + X(stabMod));
    var burn = a.status === "brn" && physical && A !== "guts" && id !== "facade";
    if (burn) n.push("화상: 물리 피해 절반");
    if (f.crit) n.push("급소 ×1.5");
    if (!f.crit && A !== "infiltrator" && ((physical && (f.reflect || f.auroraVeil)) || (!physical && (f.lightScreen || f.auroraVeil)))) { var sm = f.doubles ? 2732 : 2048; finalMods.push(sm); n.push("벽 " + X(sm)); }
    if ((dAb === "filter" || dAb === "solidrock" || dAb === "prismarmor") && e > 1) { finalMods.push(3072); n.push("상대 " + Ab(dAb) + " ×0.75"); }
    if (dAb === "auraguard" && has(mv, "c")) { finalMods.push(2048); n.push("상대 파동의방호: 접촉 ×0.5"); }
    if (dAb === "punkrock" && has(mv, "s")) { finalMods.push(2048); n.push("상대 펑크록: 소리 ×0.5"); }
    if (dAb === "fluffy" && has(mv, "c")) { finalMods.push(2048); n.push("상대 복슬복슬: 접촉 ×0.5"); }
    if (dAb === "fluffy" && type === 1) { finalMods.push(8192); n.push("상대 복슬복슬: 불꽃 ×2"); }
    if (dAb === "icescales" && !physical) { finalMods.push(2048); n.push("상대 얼음인분: 특수 ×0.5"); }
    if (A === "sniper" && f.crit) { finalMods.push(6144); n.push("스나이퍼 ×1.5"); }
    if (A === "tintedlens" && e < 1) { finalMods.push(8192); n.push("색안경 ×2"); }
    if (a.item === "expertbelt" && e > 1) { finalMods.push(4915); n.push("달인의띠 ×1.2"); }
    if (a.item === "lifeorb") { finalMods.push(5324); n.push("생명의구슬 ×1.3"); }
    if (d.item in resistBerries && resistBerries[d.item] === type && (e > 1 || type === 0)) { finalMods.push(2048); n.push("상대 " + It(d.item) + " ×0.5 (1회)"); }
    var multiscale = (dAb === "multiscale" || dAb === "shadowshield") && d.hpPct >= 100;
    if (multiscale) n.push("상대 " + Ab(dAb) + ": HP 가득일 때 첫 타 ×0.5");
    // 타수
    var hits = 1, tripleAxel = id === "tripleaxel" || id === "triplekick";
    if (mv.maxHits > 1) {
      if (A === "skilllink") hits = mv.maxHits;
      else if (f.hits > 0) hits = Math.max(mv.minHits, Math.min(mv.maxHits, f.hits));
      else hits = mv.minHits === 2 && mv.maxHits === 5 ? 3 : mv.maxHits;
      n.push("연속기 " + hits + "회" + (mv.minHits !== mv.maxHits ? " (" + mv.minHits + "~" + mv.maxHits + "회 중 가정, 옵션에서 변경)" : ""));
    }
    var parental = A === "parentalbond" && hits === 1 && !spread;
    if (parental) { hits = 2; n.push("부자유친: 2번째 타격 위력 1/4"); }
    for (var h = 0; h < hits; h++) {
      var raw = tripleAxel ? bp * (h + 1) : bp;
      var mods = bpMods.slice();
      if (A === "technician" && raw <= 60) { mods.push(6144); if (h === 0) n.push("테크니션 ×1.5"); }
      if (parental && h === 1) mods.push(1024);
      var power = Math.max(1, mod(raw, chain(mods)));
      var b = Math.floor(Math.floor(Math.floor(22 * power * atk / def)) / 50) + 2;
      if (spread) b = mod(b, 3072);
      if (weatherMod !== 4096) b = mod(b, weatherMod);
      if (f.crit) b = Math.floor(b * 3 / 2);
      var fm = finalMods.slice();
      if (multiscale && h === 0) fm.push(2048);
      var fmod = chain(fm), rolls = [];
      for (var i = 0; i < 16; i++) {
        var x = Math.floor(b * (85 + i) / 100);
        if (stab) x = mod(x, stabMod);
        x = Math.floor(x * e);
        if (burn) x = Math.floor(x / 2);
        x = mod(x, fmod);
        rolls.push(Math.max(1, x));
      }
      r.hitRolls.push(rolls);
    }
    finish(r, d, dAb, hits);
    return r;
  }
  // 합계 분포와 확정·난수 n타
  function finish(r, d, dAb, hits) {
    r.minTotal = sum(r.hitRolls.map(function (x) { return Math.min.apply(null, x); }));
    r.maxTotal = sum(r.hitRolls.map(function (x) { return Math.max.apply(null, x); }));
    var hp = r.curHp, use = new Float64Array(hp + 1), v, x;
    use[0] = 1;
    r.hitRolls.forEach(function (rolls) {
      var next = new Float64Array(hp + 1);
      for (v = 0; v <= hp; v++) { if (use[v] === 0) continue; for (var k = 0; k < rolls.length; k++) next[Math.min(hp, v + rolls[k])] += use[v] / 16; }
      use = next;
    });
    var acc = use.slice();
    for (var k = 1; k <= 4; k++) {
      if (k > 1) {
        var next = new Float64Array(hp + 1);
        for (v = 0; v <= hp; v++) { if (acc[v] === 0) continue; for (x = 0; x <= hp; x++) if (use[x] !== 0) next[Math.min(hp, v + x)] += acc[v] * use[x]; }
        acc = next;
      }
      var p = acc[hp];
      if (p > 0) {
        r.ko = p > 0.99999 ? "확정 " + k + "타" : "난수 " + k + "타 (" + fmt1(p * 100) + "%)";
        if (k === 1 && d.hpPct >= 100 && hits === 1 && (dAb === "sturdy" || d.item === "focussash")) r.ko += " — 단, 상대 " + (dAb === "sturdy" ? "옹골참" : "기합의띠") + "로 HP 1 남기고 버팀";
        break;
      }
    }
    if (r.ko === "") r.ko = "5타 이상";
    if (dAb === "disguise") r.notes.push("상대 탈: 첫 공격은 막히고 HP 1/8만 줄어듦");
  }
  return { run: run, applyBoost: applyBoost };
})();

// 세트 → 계산기 측 (방어 측 기본값·자체 시험용)
function sideOf(m) {
  var s = new CalcSide(); s.form = CalcData.formFor(m);
  var nat = NATURES.indexOf(m.nature); if (nat >= 0) s.nature = nat;
  s.sp = m.sp.slice();
  if (CalcData.abilityByKo[m.activeAbility()]) s.ability = CalcData.abilityByKo[m.activeAbility()];
  if (CalcData.itemByKo[m.item]) s.item = CalcData.itemByKo[m.item];
  return s;
}
