// ───────────── 화면 ─────────────
var BASE = (function () {
  var s = document.currentScript, src = s && s.src || "";
  if (!src) { var ss = document.getElementsByTagName("script"); for (var i = ss.length - 1; i >= 0; i--) if (/cdl\.js/.test(ss[i].src)) { src = ss[i].src; break; } }
  return src.replace(/[^\/]*$/, "");
})();
function spriteUrl(id) { return BASE + "img/p/" + id + ".png"; }
function iconUrl(id) { return BASE + "img/i/" + id + ".png"; }
var uidN = 0;
function uid(p) { return "cdl-" + p + "-" + (++uidN); }

function h(tag, attrs, kids) {
  var e = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    var v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), v);
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  if (kids !== undefined && kids !== null) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
    if (c === null || c === undefined || c === false) return;
    e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  });
  return e;
}
function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
function img(src, cls, alt) { var i = h("img", { class: cls, alt: alt || "", loading: "lazy", referrerpolicy: "no-referrer" }); if (src) i.src = src; else i.style.visibility = "hidden"; return i; }
function typeChip(t) { return h("span", { class: "cdl-type", style: "background:" + (TYPE_COLOR[t] || "#888") }, TYPE_KO[t] || "?"); }
function typeChips(ts) { return h("span", null, ts.map(typeChip)); }
// ── 펼침 목록: body에 고정 위치로 띄움 (.cdl의 overflow에 잘리지 않게) · 검색 · 묶음 제목 ──
var popNow = null;
function popPicker(anchor, title, groups, onPick, o) {
  o = o || {};
  if (popNow) { var same = popNow.anchor === anchor; popNow.close(); if (same) return null; }
  var total = 0; groups.forEach(function (g) { total += g.items.length; });
  var search = total > 10 ? h("input", { class: "cdl-search", type: "search", placeholder: o.placeholder || "검색" }) : null;
  var list = h("div", { class: "cdl-dd-list", role: "listbox" });
  var panel = h("div", { class: "cdl-dd", role: "dialog", "aria-label": title }, [
    h("div", { class: "hd" }, [h("b", null, title), h("button", { type: "button", class: "x", "aria-label": "닫기", onclick: function () { close(); try { anchor.focus(); } catch (e) { } } }, "✕")]),
    search, list]);
  function fill() {
    clear(list);
    var q = search ? search.value.trim() : "", n = 0;
    groups.forEach(function (g) {
      var items = g.items.filter(function (it) { return !q || (it.keys != null && it.keys.indexOf(q) >= 0); });
      if (!items.length) return;
      if (g.title) list.appendChild(h("div", { class: "gh" }, g.title + " · " + items.length));
      items.forEach(function (it) {
        var b = h("button", { type: "button", class: "cdl-dd-opt" + (it.cls ? " " + it.cls : "") + (it.on ? " on" : ""), role: "option", "aria-selected": it.on ? "true" : "false",
          style: it.style || "", title: it.title || "", onclick: function () { close(); onPick(it.v); } }, it.node);
        b.disabled = !!it.dis; list.appendChild(b); n++;
      });
    });
    if (!n) list.appendChild(h("p", { class: "cdl-muted cdl-small", style: "padding:6px" }, "'" + q + "'에 맞는 항목이 없습니다."));
  }
  if (search) {
    search.addEventListener("input", fill);
    search.addEventListener("keydown", function (e) { if (e.key === "Enter") { var f = list.querySelector(".cdl-dd-opt:not(.clear):not(:disabled)"); if (f) { e.preventDefault(); f.click(); } } });
  }
  fill();
  document.body.appendChild(panel);
  function place() {
    var r = anchor.getBoundingClientRect(), vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
    var w = Math.min(vw - 16, Math.max(r.width, o.width || 300)), left = Math.max(8, Math.min(r.left, vw - w - 8));
    var below = vh - r.bottom - 10, above = r.top - 10, up = below < 280 && above > below;
    panel.style.width = w + "px"; panel.style.left = left + "px";
    panel.style.maxHeight = Math.max(160, Math.min(480, up ? above : below)) + "px";
    if (up) { panel.style.top = "auto"; panel.style.bottom = (vh - r.top + 4) + "px"; } else { panel.style.bottom = "auto"; panel.style.top = (r.bottom + 4) + "px"; }
  }
  function outside(e) { if (!panel.contains(e.target) && !anchor.contains(e.target)) close(); }
  function key(e) { if (e.key === "Escape") { close(); try { anchor.focus(); } catch (x) { } } }
  function close() {
    if (popNow !== api) return;
    popNow = null;
    document.removeEventListener("pointerdown", outside, true); document.removeEventListener("keydown", key);
    window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place);
    if (panel.parentNode) panel.parentNode.removeChild(panel);
    anchor.setAttribute("aria-expanded", "false"); anchor.classList.remove("open");
  }
  var api = { anchor: anchor, close: close, panel: panel };
  popNow = api;
  document.addEventListener("pointerdown", outside, true); document.addEventListener("keydown", key);
  window.addEventListener("scroll", place, true); window.addEventListener("resize", place);
  anchor.setAttribute("aria-expanded", "true"); anchor.classList.add("open");
  var ar = anchor.getBoundingClientRect();
  if (ar.top < 0 || ar.bottom > window.innerHeight) try { anchor.scrollIntoView({ block: "center" }); } catch (e) { }
  place();
  var on = list.querySelector(".cdl-dd-opt.on");
  if (on) list.scrollTop = Math.max(0, on.offsetTop - list.offsetTop - 50);
  if (search && !(window.matchMedia && matchMedia("(pointer:coarse)").matches)) try { search.focus({ preventScroll: true }); } catch (e) { }
  return api;
}
// 기본 선택 상자를 그림·색깔 목록으로: 선택 상자는 숨겨 두고 값·이벤트는 그대로 씀
function richSelect(sel, render, o) {
  o = o || {};
  var face = h("button", { type: "button", class: "cdl-rs" + (o.cls ? " " + o.cls : ""), "aria-haspopup": "listbox", "aria-expanded": "false" });
  sel.classList.add("cdl-rs-native"); sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true");
  var wrap = h("span", { class: "cdl-rsw" + (o.wrap ? " " + o.wrap : "") }, [sel, face]), queued = false;
  function refresh() {
    queued = false; clear(face);
    var op = sel.options[sel.selectedIndex];
    [].concat(op ? render(op, true) : [h("span", { class: "tx cdl-muted" }, "-")]).forEach(function (x) { if (x) face.appendChild(x); });
    face.appendChild(h("span", { class: "chev" }, "▾"));
    face.disabled = sel.disabled; face.title = sel.title || (op ? op.textContent : "");
    face.setAttribute("style", o.style && op ? o.style(op) : "");
    if (o.label) face.setAttribute("aria-label", o.label + ": " + (op ? op.textContent : ""));
  }
  function later() { if (!queued) { queued = true; Promise.resolve().then(refresh); } }
  [["value", HTMLSelectElement.prototype], ["selectedIndex", HTMLSelectElement.prototype], ["disabled", HTMLSelectElement.prototype], ["title", HTMLElement.prototype]].forEach(function (x) {
    var d = Object.getOwnPropertyDescriptor(x[1], x[0]);
    if (d && d.set) Object.defineProperty(sel, x[0], { configurable: true, get: function () { return d.get.call(sel); }, set: function (v) { d.set.call(sel, v); later(); } });
  });
  if (window.MutationObserver) new MutationObserver(later).observe(sel, { childList: true, subtree: true });
  sel.addEventListener("change", later);
  face.addEventListener("click", function () {
    var groups = [], g = null;
    function add(op, title) {
      if (o.skipEmpty && op.value === "") return;
      if (!g || g.title !== title) { g = { title: title, items: [] }; groups.push(g); }
      g.items.push({ v: op.value, node: [].concat(render(op, false)), keys: o.keys ? o.keys(op) : op.textContent, dis: op.disabled, on: op.selected,
        style: o.style ? o.style(op) : "", cls: (o.row ? o.row + " " : "") + (op.value === "" ? "none" : ""), title: o.tip ? o.tip(op) : "" });
    }
    [].forEach.call(sel.children, function (c) {
      if (c.tagName === "OPTGROUP") [].forEach.call(c.children, function (op) { add(op, c.label); });
      else add(c, o.groupOf ? o.groupOf(c) : null);
    });
    popPicker(face, o.title || "고르기", groups, function (v) { if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })); } },
      { placeholder: o.placeholder, width: o.width });
  });
  refresh();
  wrap.refresh = refresh;
  return wrap;
}
// 도구: 그림 + 이름 (+ 목록에서는 효과 한 줄)
function itemRowNode(id, text, face) {
  var pic = id && CalcData.hasIcon(id) ? img(iconUrl(id), "ic", "") : h("span", { class: "ic none" });
  var pm = / · 채용 ([\d.]+)%/.exec(text), pt = pm ? pctTag(+pm[1]) : null, extra = "";
  if (pm) text = text.replace(pm[0], "");
  var um = / \((.+) 사용 중\)$/.exec(text); if (um) { text = text.replace(um[0], ""); extra = um[1] + " 사용 중"; }
  var tail = [pt, extra ? h("span", { class: "cdl-used" }, extra) : null];
  if (face) return [pic, h("span", { class: "tx" }, text)].concat(tail);
  var ds = id ? CalcData.itemInfo(id).split("\n")[1] || "" : "";
  return [pic, h("span", { class: "tx2" }, [h("span", { class: "l1" }, [h("b", null, text)].concat(tail)), ds ? h("small", null, ds) : null])];
}
function richItemSelect(sel, idOf, title) {
  return richSelect(sel, function (op, face) { return itemRowNode(idOf(op.value), op.textContent, face); }, {
    cls: "it", row: "cdl-dd-it", title: title || "도구 고르기", placeholder: "도구 이름 검색 (예: 구애, 나이트)", label: "도구",
    width: 340, tip: function (op) { var id = idOf(op.value); return id ? CalcData.itemInfo(id) : ""; } });
}
// 기술: 타입 칩 + 이름 + 물리/특수/변화 + 위력 (목록), 타입 색 띠 (선택한 칸)
function mvClsKo(c) { return c === 1 ? "변화" : c === 2 ? "물리" : "특수"; }
function moveRowNode(i, name, right, face) {
  if (face) return [typeChip(i.type), h("span", { class: "tx" }, name)];
  return [typeChip(i.type), h("b", null, name), h("span", { class: "cls c" + i.cls }, mvClsKo(i.cls)),
    h("span", { class: "pw" }, i.cls === 1 ? "" : i.power > 0 ? String(i.power) : "변동"), h("span", { class: "pc" }, right || "")];
}
function richMoveSelect(sel, infoOf, title) {
  function info(op) { return op.value ? infoOf(op.value) : null; }
  function nameOf(op) { var i = info(op); return i ? i.ko : op.textContent.replace(/^★\s*/, ""); }
  return richSelect(sel, function (op, face) {
    var i = info(op);
    if (!i) return [h("span", { class: "tx cdl-muted" }, op.value ? nameOf(op) : face ? "(없음)" : "✕ 비우기 (없음)")];
    return moveRowNode(i, nameOf(op), /^★/.test(op.textContent) ? "★" : "", face);
  }, {
    cls: "mv", row: "cdl-tb-mvopt", width: 340, title: title || "기술 고르기", placeholder: "기술 이름이나 타입 (예: 지진, 불꽃)", label: "기술",
    style: function (op) { var i = info(op); return i ? "--t:" + TYPE_COLOR[i.type] : ""; },
    keys: function (op) { var i = info(op); return i ? nameOf(op) + " " + TYPE_KO[i.type] + " " + mvClsKo(i.cls) : null; },
    groupOf: function (op) { return !op.value ? null : /^★/.test(op.textContent) ? "★ 세트 기술" : "배울 수 있는 기술"; },
    tip: function (op) { var i = info(op); return i && i.cls === 1 ? describeStatusMove(i.ko) : ""; } });
}
function calcMoveInfo(v) {
  var s = String(v);
  if (s.slice(0, 2) === "s:") { var ko = s.slice(2), i = TeamKit.moveInfo(ko); return i ? { ko: ko, type: i.type, cls: 1, power: 0 } : { ko: ko, type: 0, cls: 1, power: 0 }; }
  var mv = CalcData.moves[+(s.slice(0, 2) === "m:" ? s.slice(2) : s)];
  return mv ? { ko: mv.ko, type: mv.type, cls: mv.cls, power: mv.power } : null;
}
function itemIdSelf(v) { return v; }
function itemIdByKo(v) { return v ? CalcData.itemByKo[v] || "" : ""; }
// 성격: 이름 + ▲오르는 능력치 ▼내리는 능력치
function natChips(i) {
  if (i < 0) return [];
  if (NAT_UP[i] < 0 || NAT_UP[i] === NAT_DOWN[i]) return [h("span", { class: "cdl-nat no" }, "무보정")];
  return [h("span", { class: "cdl-nat up" }, "▲" + STAT[NAT_UP[i]]), h("span", { class: "cdl-nat dn" }, "▼" + STAT[NAT_DOWN[i]])];
}
function natKeys(i) { return i < 0 ? "" : NATURES[i] + " " + (NAT_UP[i] >= 0 && NAT_UP[i] !== NAT_DOWN[i] ? STAT[NAT_UP[i]] + "↑ " + STAT[NAT_DOWN[i]] + "↓" : "무보정"); }
function pctTag(p) { return p != null && p >= 0 ? h("span", { class: "cdl-pct" }, fmt1(p) + "%") : null; }
function richNatureSelect(sel, idxOf, pctOf) {
  return richSelect(sel, function (op) {
    var i = idxOf(op.value);
    return [h("b", { class: "nm" }, i >= 0 ? NATURES[i] : op.textContent), h("span", { class: "chips" }, natChips(i)), pctTag(pctOf ? pctOf(op.value) : -1)];
  }, { cls: "nat", row: "cdl-dd-nat", title: "성격 고르기", placeholder: "성격·능력치 검색 (예: 조심, 스피드)", label: "성격", width: 300,
    keys: function (op) { return natKeys(idxOf(op.value)); } });
}
// 특성: 이름 + 채용률 (+ 목록에서는 효과 한 줄)
function abilityParts(id) {
  var t = id ? CalcData.abilityInfo(id) : "", g = /\[게임 내 설명\]\n([^\n]+)/.exec(t), n = /\[해설\]\n([^\n]+)/.exec(t);
  return { text: g ? g[1] : "", note: n ? n[1] : "" };
}
function abilityTipNode(id, name) {
  var a = abilityParts(id);
  return [h("div", { class: "hd" }, h("b", null, name || CalcData.abilityName(id))), a.text ? h("div", null, a.text) : null, a.note ? h("div", { class: "note" }, "해설: " + a.note) : null,
    !a.text && !a.note ? h("div", { class: "cdl-muted" }, "설명 없음") : null];
}
function richAbilitySelect(sel, idOf, pctOf) {
  return richSelect(sel, function (op, face) {
    var id = idOf(op.value), nm = id ? CalcData.abilityName(id) : op.textContent, p = pctOf ? pctOf(op.value) : -1;
    if (face) return [h("b", { class: "nm" }, nm), pctTag(p)];
    var a = abilityParts(id);
    return [h("span", { class: "tx2" }, [h("span", { class: "l1" }, [h("b", null, nm), pctTag(p)]), id ? h("small", null, a.note || a.text || "설명 없음") : null])];
  }, { cls: "ab", row: "cdl-dd-ab", title: "특성 고르기", label: "특성", width: 320,
    tip: function (op) { var id = idOf(op.value), a = abilityParts(id); return [a.text, a.note ? "해설: " + a.note : ""].filter(Boolean).join("\n"); } });
}
// SP 배분: 6칸 (능력치 색 · 많이 줄수록 진하게)
var SP_SHORT = ["HP", "공격", "방어", "특공", "특방", "스피드"];
function spChips(sp) {
  return h("span", { class: "cdl-spc" }, SP_SHORT.map(function (l, i) {
    var v = sp[i] || 0;
    return h("span", { class: "c" + (v ? "" : " z"), style: "--c:" + SP_COLOR[i] + ";--a:" + Math.round(14 + Math.min(32, v) / 32 * 56) + "%" }, [h("small", null, l), h("b", null, String(v))]);
  }));
}
// 세트: 싱글/더블 · 도구 그림 · 성격 / 기술 4개 (타입 색)
function setNode(m, face) {
  var id = m.item ? CalcData.itemByKo[m.item] : "", ni = NATURES.indexOf(m.nature);
  var top = [h("span", { class: "fmt" + (m.format === "D" ? " d" : "") }, m.format === "D" ? "더블" : "싱글"),
    id && CalcData.hasIcon(id) ? img(iconUrl(id), "ic", "") : null, h("b", null, m.item || "도구 없음"), h("span", { class: "nt" }, m.nature)];
  if (face) return [h("span", { class: "tx" }, top.concat([h("span", { class: "mvs" }, m.moves.join(" · "))]))];
  return [h("span", { class: "tx2" }, [h("span", { class: "l1" }, top.concat(natChips(ni))),
    h("span", { class: "mvl" }, m.moves.map(function (ko) { var i = TeamKit.moveInfo(ko); return h("span", { class: "mvp", style: "--t:" + (i ? TYPE_COLOR[i.type] : "#aab") }, ko); }))])];
}
function richSetSelect(sel, setOf, empty, skip) {
  return richSelect(sel, function (op, face) {
    var m = op.value === "" ? null : setOf(op.value);
    return m ? setNode(m, face) : [h("span", { class: "tx cdl-muted" }, empty)];
  }, { cls: "set", skipEmpty: skip, row: "cdl-dd-set", title: "추천 세트 고르기", label: "세트", width: 380, placeholder: "도구·성격·기술 검색",
    keys: function (op) { var m = op.value === "" ? null : setOf(op.value); return m ? [m.format === "D" ? "더블" : "싱글", m.item, m.nature].concat(m.moves).join(" ") : null; } });
}
function opt(sel, text, value) { var o = document.createElement("option"); o.textContent = text; o.value = value; sel.appendChild(o); return o; }
function monSprite(m) { var id = CalcData.spriteFor(m); return id ? spriteUrl(id) : null; }
function speciesSprite(s) { var f = CalcData.formByKey[s.id]; return f && CalcData.hasSprite(f.spriteId) ? spriteUrl(f.spriteId) : null; }

// 설명 글: 데스크톱판과 같은 문장을 줄 단위로 보여 줌 ([제목]·■ 줄 강조)
function doc(text) {
  var d = h("div", { class: "cdl-doc" });
  text.split("\n").forEach(function (line, i) {
    if (i) d.appendChild(document.createTextNode("\n"));
    if (/^\[.+\]/.test(line) || /^■ /.test(line)) d.appendChild(h("b", { class: "h" }, line));
    else if (/^\s*◇ /.test(line)) d.appendChild(h("b", null, line));
    else d.appendChild(document.createTextNode(line));
  });
  return d;
}

// ── 팝업 ──
var openModals = [];
function modal(title, body, head) {
  var box = h("div", { class: "cdl-modal-box", role: "dialog", "aria-modal": "true" });
  var wrap = h("div", { class: "cdl-modal" }, box);
  function close() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); openModals.splice(openModals.indexOf(close), 1); }
  box.appendChild(h("button", { class: "cdl-x", title: "닫기", "aria-label": "닫기", onclick: close }, "×"));
  box.appendChild(h("h2", null, title));
  if (head) box.appendChild(head);
  box.appendChild(body);
  wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
  document.body.appendChild(wrap);
  openModals.push(close);
  return close;
}
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openModals.length) openModals[openModals.length - 1](); });

var App = { tabs: {}, show: null, calc: null };

// ── 세트 카드 ──
function buildCard(m, isPick, extra, ctx) {
  var s = Data.byId[m.speciesId];
  var itemId = m.item.length ? CalcData.itemByKo[m.item] : null;
  var card = h("div", { class: "cdl-card" + (isPick ? " pick" : ""), tabindex: "0", title: "누르면 기술·특성·SP 이유와 사용법" }, [
    h("div", { class: "cdl-card-head" }, [
      img(monSprite(m), "", m.name),
      h("div", null, [
        h("div", { class: "cdl-card-title" }, [m.name + " ", typeChips(m.typeIdx)]),
        h("div", { class: "cdl-rank" }, [s ? Data.rankShort(s) : "", isPick ? h("b", { style: "color:var(--pickInk)" }, " · ★ 추천 선출") : null])
      ])
    ]),
    h("div", { class: "cdl-card-item" }, [itemId && CalcData.hasIcon(itemId) ? img(iconUrl(itemId), "", m.item) : null, Roles.describe(m, ctx) + " · " + (m.item.length ? m.item : "도구 없음")]),
    h("div", { class: "cdl-card-line" }, "특성: " + m.ability),
    h("div", { class: "cdl-card-line" }, "기술: " + m.moves.join(", ")),
    h("div", { class: "cdl-card-line" }, "SP: " + m.spText() + "  (성격 " + m.nature + ")"),
    extra ? h("div", { class: "cdl-card-line cdl-muted" }, extra) : null
  ]);
  var open = function () { openDetail(m); };
  card.addEventListener("click", open);
  card.addEventListener("keydown", function (e) { if (e.key === "Enter") open(); });
  return card;
}
function openDetail(m) {
  var close;
  var head = h("div", { class: "cdl-row", style: "margin-bottom:8px" }, [
    img(monSprite(m), "", m.name),
    h("button", { class: "cdl-btn green small", onclick: function () { close(); App.openCalc(m, null, m.format); } }, "이 세트로 데미지 계산 (공격)"),
    h("button", { class: "cdl-btn ghost small", onclick: function () { close(); App.openCalc(null, m, m.format); } }, "이 세트가 받는 데미지 (방어)"),
    h("button", { class: "cdl-btn small", onclick: function () { close(); App.openBattle(m, null, m.format); } }, "이 세트로 배틀 시뮬레이터")
  ]);
  head.firstChild.style.cssText = "width:48px;height:48px";
  close = modal(m.name + " — 세트 설명", doc(Explain.detail(m)), head);
}

// ───────────── 파티 메이커 ─────────────
// 현시점 최강 파티
//  더블: 현재 레귤레이션 실제 대회(Limitless)에서 승률 좋은 파티 (build-web.js 가 승률 하한 순으로 골라 넣음)
//  싱글: 공개된 싱글 대회 승률 자료가 없어(대회는 전부 더블) 싱글 랭크배틀 사용 순위 상위권만으로 실제 동료 데이터에 따라 조합
// 운영 가이드 상식 검사 (자체 시험 + 대회 파티 거르기에 같이 씀): 걸린 이유 목록, 정상이면 빈 배열
function guideProblemsD(d) {
  var ctx = Roles.order(d), g = Explain.deckGuide(d), picks = ctx.filter(function (m) { return d.picks.indexOf(m.name) >= 0; }), why = [];
  var roles = picks.map(function (m) { return Roles.describe(m, ctx); });
  if (roles.filter(function (r) { return / 시동$/.test(r) && r.indexOf("트릭룸") >= 0; }).length > 1) why.push("트릭룸 시동 2마리");
  var ws = roles.map(function (r) { return (/^(쾌청|비|모래바람|설경) 깔기/.exec(r) || [])[1]; }).filter(Boolean);
  if (new Set(ws).size > 1) why.push("반대 날씨 깔기 " + ws.join("·"));
  if (picks.some(function (m) { return m.has("T"); }) && roles.some(function (r) { return / 스피드 조절$/.test(r); })) why.push("트릭룸 파티에 스피드 조절 역할");
  if (d.team.filter(function (m) { return m.isMega; }).length > 1 && g.indexOf("팀에서 메가는 이 포켓몬 하나") >= 0) why.push("메가 여러 개인데 '메가는 하나'");
  if (/마무리: [^\n]*(속이기|만나자마자)/.test(g)) why.push("속이기를 마무리로");
  if (g.indexOf("선봉") >= 0) why.push("더블에 '선봉'");
  if (/ 설치$|^(쾌청|비|모래바람|설경) 깔기$|견제$|조절$/.test(Roles.describe(d.ace, ctx)) && Roles.describe(d.ace, ctx).indexOf("겸용") < 0 && Roles.describe(d.ace, ctx, "core") !== Roles.describe(d.ace, ctx, "plain")) why.push("에이스를 보조 역할로");
  return why;
}
// 견제 목록에 내구 1위가 또 적혔는지. 이름은 통째로 비교 ("장침바루(" 안에 "침바루("가 들어 있어 일부만 보면 다른 포켓몬을 같다고 착각함)
function sameBulkTwice(g, team) {
  var bp = /물리 공격수가 많은 상대: 견제 ([^\n]*?) \+ 물리 내구 1위 ([^\n]*)/.exec(g);
  return !!bp && team.some(function (m) { return bp[2].indexOf(m.name + "(") === 0 && (", " + bp[1]).indexOf(", " + m.name + "(") >= 0; });
}
function guideProblemsS(d) {
  var ctx = Roles.order(d), g = Explain.deckGuide(d), why = [], ar = Roles.describe(d.ace, ctx);
  if (/^(기합의띠|\S+ 교체 연결|\S+ 견제)/.test(ar)) why.push("에이스 역할 " + ar);
  d.team.forEach(function (m) { if (m.item === "기합의띠" && Explain.usage(m, ctx)[0].indexOf("기합의띠가 깨지므로") < 0) why.push(m.name + " 기합의띠인데 교체 투입 안내"); });
  if (/(마무리|선공기)[^\n]*(속이기|만나자마자)/.test(g)) why.push("속이기를 마무리로");
  if (g.indexOf("회복 회복") >= 0) why.push("'회복 회복'");
  if (g.indexOf("날씨를 까는 동료 뒤에 내기") >= 0 && !d.team.some(function (m) { return m.weather() !== null && d.team.some(function (o) { return o.abuses() === m.weather(); }); })) why.push("날씨 동료 없는데 '동료 뒤에'");
  var sl = /가장 느린 공격수 \S+(?: \([^)]*\))?\((\d+)\)/.exec(g); if (sl && +sl[1] > 90) why.push("느리지 않은 트릭룸 요원 " + sl[1]);
  if (sameBulkTwice(g, d.team)) why.push("견제·내구 1위 중복");
  return why;
}
var TopTeams = (function () {
  var T = DATA.tourn || { teams: [], events: [] }, cache = null, last = -1, POOL = 30, TOP_S = 30, sb = null;
  function all() {
    if (cache) return cache;
    cache = [];
    T.teams.forEach(function (t) {
      var team = [];
      t.ids.forEach(function (sid, k) { var sp = Data.byId[sid]; if (sp) Data.parseSets(t.sets[k], sp, "D", team); });
      if (team.length !== 6) return;
      var rank = function (m) { var s = Data.byId[m.speciesId]; return s.dSource === "D" && s.dPosition > 0 ? s.dPosition : 999; };
      var ace = team.filter(function (m) { return m.isMega; })[0] || orderBy(team, [[rank, false]])[0];
      var d = describeDoubles(team, ace), ev = T.events[t.e];
      d.title = ace.name + " 중심 대회 파티 · " + d.type;
      d.real = { event: ev.name, date: ev.date, players: ev.players, placing: t.rk, player: t.who, w: t.w, l: t.l, t: t.t };
      // 대회에는 메가스톤을 2개 이상 등록할 수 있음(배틀 중 메가진화는 1마리) → 그 항목은 오류가 아님
      if (TopTeams.errors(d).length) return;
      // 선수가 직접 입력한 팀이라 매일 새로운 경우가 들어옴 → 가이드가 말이 안 되거나 계산 못 하는 팀은 그 팀만 숨김 (업데이트 전체를 멈추지 않게)
      var why; try { why = teamProblems(d); } catch (ex) { why = ["오류 " + ex.message]; }
      if (why.length) { hidden.push(d.title + " — " + why.join(", ")); return; }
      d.key = d.team.map(function (m) { return m.dex; }).sort().join("+");
      cache.push(d);
    });
    return cache;
  }
  // 대회 팀 1개 검사: 운영 가이드 상식 + 기술은 계산기에 있음 + 메가스톤 주인 + 빈 값 없음
  function teamProblems(d) {
    var why = guideProblemsD(d);
    d.team.forEach(function (m) {
      if (m.moves.length !== m.infos.length || !m.moves.length || m.infos.some(function (x, j) { return x.cls !== 1 && !CalcData.moveByKo[m.moves[j]]; })) why.push(m.name + " 계산 못 하는 기술");
      var b = CalcData.formByKey[m.speciesId], id = m.item ? CalcData.itemByKo[m.item] || "" : "", mg = b ? CalcData.megaFor(b, id) : null;
      if (m.isMega ? !mg || CalcData.formFor(m) !== mg : CalcData.stones[id]) why.push(m.name + " 메가스톤 주인 불일치");
    });
    if (/undefined|NaN/.test(JSON.stringify(d.real)) || /undefined|NaN|null/.test(d.team.map(function (m) { return m.name + m.item + m.ability + m.moves.join(""); }).join(""))) why.push("빈 값");
    return why;
  }
  var hidden = [];
  function singles() {
    if (sb) return sb;
    var top = orderBy(Data.roster.filter(function (s) { return s.source === "S" && s.position > 0 && s.position <= TOP_S && s.sets.length; }), [[function (s) { return s.position; }, false]]);
    sb = new DeckBuilder("S");
    sb.top = top;
    // 랜덤 파티와 같은 조합 규칙(에이스 + 실제 동료 데이터·역할·상성)을 쓰되, 후보를 상위권으로 한정
    sb.build = function () { var saved = Data.roster; Data.roster = top; try { return DeckBuilder.prototype.build.call(this); } finally { Data.roster = saved; } };
    return sb;
  }
  return {
    meta: T.meta || null, all: all, TOP_S: TOP_S, hidden: function () { all(); return hidden; },
    errors: function (d) { return Validator.validate(d).filter(function (e) { return !((d.real || d.custom) && e.indexOf("메가진화 포켓몬 2마리") >= 0); }); },
    count: function (fmt) { return fmt === "S" ? (singles().top.length >= 12 ? 1 : 0) : all().length; },
    next: function (fmt) {
      if (fmt === "S") {
        var d = singles().next(), ranks = d.team.map(function (m) { return Data.byId[m.speciesId].position; });
        d.title = d.ace.name + " 중심 싱글 상위권 파티 · " + d.type;
        d.meta = { avg: Math.round(sum(ranks) / ranks.length * 10) / 10, worst: Math.max.apply(null, ranks), best: Math.min.apply(null, ranks) };
        return d;
      }
      var list = all(); if (!list.length) return null;
      var n = Math.min(POOL, list.length), i;
      do { i = rnd(n); } while (n > 1 && i === last);
      last = i; return list[i];
    }
  };
})();
function realBox(d) {
  var r = d.real, games = r.w + r.l + r.t, pct = games ? Math.round(r.w * 1000 / games) / 10 : 0, M = TopTeams.meta;
  var megas = d.team.filter(function (m) { return m.isMega; }).map(function (m) { return m.name; });
  return h("div", { class: "cdl-real" }, [
    h("div", { class: "cdl-real-h" }, [h("span", { class: "tr" }, "🏆"), h("div", null, [
      h("b", null, "실제 대회 " + (r.placing ? r.placing + "위 · " : "") + r.w + "승 " + r.l + "패" + (r.t ? " " + r.t + "무" : "") + " (승률 " + pct + "%)"),
      h("div", { class: "ev" }, r.event + " · " + r.date + " · " + r.players + "명 참가 · 플레이어 " + r.player)])]),
    megas.length > 1 ? h("div", { class: "cdl-real-mega" }, "💎 메가스톤 " + megas.length + "개 등록 (" + megas.join(", ") + ") — 대회에서는 여러 개 등록할 수 있고, 배틀 중 메가진화는 1마리만 합니다. 상대를 보고 고르세요.") : null,
    h("div", { class: "cdl-real-n" }, "레귤레이션 " + (M ? M.reg : "") + " 실제 대회(더블)에 등록된 파티 그대로 — 기술·도구·특성·성격은 대회 등록, SP는 대회 자료에 없어 배틀 데이터 채용 배분으로 채움 · 추천 선출과 운영 가이드는 앱이 분석한 것" +
      (M ? " · 출처 " + M.source + " (" + M.fetched + " 기준)" : ""))
  ]);
}
function metaBox(d) {
  var g = d.meta;
  return h("div", { class: "cdl-real s" }, [
    h("div", { class: "cdl-real-h" }, [h("span", { class: "tr" }, "🏆"), h("div", null, [
      h("b", null, "싱글 랭크배틀 상위권 조합 — 6마리 모두 사용 순위 " + TopTeams.TOP_S + "위 이내"),
      h("div", { class: "ev" }, "평균 " + g.avg + "위 · 가장 높은 " + g.best + "위 · 가장 낮은 " + g.worst + "위 · 시즌 " + META.season + " (" + META.dataDate + " 집계)")])]),
    h("div", { class: "cdl-real-n" }, "싱글은 승률이 공개된 대회 자료가 없어서(공개 대회는 모두 더블) 승률 대신 싱글 랭크배틀 사용 순위 상위권 포켓몬만으로, 실제로 같이 쓰인 동료 데이터·역할·상성에 따라 조합했습니다. 세트는 사용률 상위 항목.")
  ]);
}
// ── 파티 저장: 이 브라우저(localStorage)에 세트를 그대로 적어 둠 → 데이터가 갱신돼도 저장한 그대로 다시 열림 ──
function monStr(m) {
  var tags = []; m.tags.forEach(function (t) { tags.push(t); });
  return [m.name, m.typeIdx.map(function (t) { return TYPE_EN[t]; }).join("/"), m.ability, m.item, m.nature, m.sp.join(","), m.moves.join("/"), tags.join(","), m.style, m.isMega ? 1 : 0,
    Object.keys(m.keyMoves).map(function (k) { return k + "=" + m.keyMoves[k]; }).join(";"),
    m.infos.map(function (x) { return [TYPE_EN[x.type], x.power, x.acc, x.prio, x.cls, x.pct].join(","); }).join("~"),
    [m.abilityPct, m.itemPct, m.naturePct, m.spPct].join(","), (m.formStats || [0, 0, 0, 0, 0, 0]).join(","), m.natUp + "," + m.natDown].join("^");
}
var Saved = {
  KEY: "cdl-saved-parties-v1", MAX: 100, listeners: [],
  now: function () { var t = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()) + " " + p(t.getHours()) + ":" + p(t.getMinutes()); },
  list: function () { try { var a = JSON.parse(localStorage.getItem(this.KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
  write: function (a) {
    try { localStorage.setItem(this.KEY, JSON.stringify(a)); } catch (e) { return false; }
    this.listeners.forEach(function (f) { f(); });
    return true;
  },
  sig: function (d) { return d.format + "|" + d.team.map(function (m) { return m.speciesId + ":" + monStr(m); }).join("#"); },
  find: function (d) { var s = this.sig(d); return this.list().filter(function (e) { return e.sig === s; })[0] || null; },
  add: function (d) {
    var a = this.list();
    if (a.length >= this.MAX) return null;
    var e = { id: Date.now().toString(36) + rnd(1e6).toString(36), at: this.now(), name: "", f: d.format, title: d.title, type: d.type, plan: d.plan,
      ace: d.team.indexOf(d.ace), picks: d.picks.slice(), sets: d.team.map(function (m) { return [m.speciesId, monStr(m)]; }), real: d.real || null, meta: d.meta || null, sig: this.sig(d) };
    a.unshift(e);
    return this.write(a) ? e : null;
  },
  remove: function (id) { this.write(this.list().filter(function (e) { return e.id !== id; })); },
  rename: function (id, name) { var a = this.list(); a.forEach(function (e) { if (e.id === id) e.name = name; }); this.write(a); },
  toDeck: function (e) {
    var team = [];
    for (var i = 0; i < e.sets.length; i++) { var sp = Data.byId[e.sets[i][0]]; if (!sp) return null; Data.parseSets(e.sets[i][1], sp, e.f, team); }
    if (team.length !== 6) return null;
    var d = { format: e.f, team: team, ace: team[e.ace] || team[0], type: e.type, title: e.name || e.title, plan: e.plan, picks: e.picks.slice(), savedId: e.id };
    if (e.real) d.real = e.real; if (e.meta) d.meta = e.meta;
    d.key = team.map(function (m) { return m.dex; }).sort().join("+");
    return d;
  }
};
function saveButton(d) {
  var b = h("button", { class: "cdl-savebtn", type: "button" });
  function paint() { var on = !!Saved.find(d); b.className = "cdl-savebtn" + (on ? " on" : ""); b.textContent = on ? "★ 저장됨" : "☆ 저장"; b.title = on ? "누르면 저장 취소" : "이 파티를 저장해서 나중에 다시 보기"; }
  b.addEventListener("click", function () {
    var e = Saved.find(d);
    if (e) { if (confirm("저장한 파티에서 뺄까요?\n" + (e.name || e.title))) Saved.remove(e.id); }
    else if (!Saved.add(d)) alert(Saved.list().length >= Saved.MAX ? "저장은 " + Saved.MAX + "개까지예요. 저장한 파티에서 몇 개 지워 주세요." : "이 브라우저에서는 저장할 수 없어요(사생활 보호 모드 등).");
    paint();
  });
  paint();
  return b;
}
// ── txt 내보내기: 파티를 사람이 읽는 글로 (세트·실수치·운영 가이드 포함) ──
function partyText(d, at) {
  var D = d.format === "D", L = [], ace = d.ace;
  L.push("■ " + d.title);
  L.push((D ? "더블" : "싱글") + " · " + d.type + (at ? " · 저장 " + at : ""));
  L.push("에이스: " + ace.name);
  L.push(D ? "추천 선출: 선발 " + d.picks.slice(0, 2).join(", ") + " / 후발 " + d.picks.slice(2).join(", ") : "추천 선출: " + d.picks.join(", "));
  if (d.real) { var r = d.real, g = r.w + r.l + r.t; L.push("실제 대회: " + r.event + " (" + r.date + ", " + r.players + "명) " + (r.placing ? r.placing + "위 · " : "") + r.w + "승 " + r.l + "패" + (r.t ? " " + r.t + "무" : "") + (g ? " (승률 " + Math.round(r.w * 1000 / g) / 10 + "%)" : "") + " · 플레이어 " + r.player); }
  if (d.meta) L.push("싱글 랭크배틀 사용 순위 " + TopTeams.TOP_S + "위 이내 조합 · 평균 " + d.meta.avg + "위 (가장 높은 " + d.meta.best + "위 · 가장 낮은 " + d.meta.worst + "위)");
  L.push("");
  d.team.forEach(function (m, i) {
    L.push((i + 1) + ". " + m.name + " @ " + m.item + (d.picks.indexOf(m.name) >= 0 ? "  ★추천 선출" : "") + (m === ace ? " (에이스)" : ""));
    L.push("   타입: " + m.typeIdx.map(function (t) { return TYPE_KO[t]; }).join("/") + " · 특성: " + m.ability);
    L.push("   성격: " + m.nature + (m.natUp >= 0 && m.natDown >= 0 && m.natUp !== m.natDown ? " (" + STAT[m.natUp] + "↑ " + STAT[m.natDown] + "↓)" : " (무보정)"));
    L.push("   SP: " + m.spText());
    L.push("   Lv.50 실수치: " + [0, 1, 2, 3, 4, 5].map(function (k) { return STAT[k] + " " + m.final(k); }).join(" · "));
    L.push("   기술: " + m.moves.join(" / "));
    L.push("");
  });
  return L.join("\n");
}
function partyFileText(ds) {
  var out = ["포켓몬 챔피언스 파티" + (ds.length > 1 ? " " + ds.length + "개" : "") + " — Champions Deck Lab에서 내보냄 (" + Saved.now() + ")", ""];
  ds.forEach(function (x, i) {
    if (ds.length > 1) out.push("==================== " + (i + 1) + " / " + ds.length + " ====================");
    out.push(partyText(x.d, x.at));
    if (ds.length === 1) out.push("────────── 운영 가이드 ──────────", Explain.deckGuide(x.d).replace(/덱/g, "파티").replace(/\s+$/, ""), "");
  });
  out.push("※ 팬이 만든 비공식 도구입니다. 세트는 예시이며 공식 파티가 아닙니다.", "Battle data provided by Pokémon Champions Battle Data" + (TopTeams.meta ? " · 대회 자료 " + TopTeams.meta.source : ""));
  return out.join("\n");
}
function downloadTxt(name, text) {
  var fn = (name || "파티").replace(/[\\\/:*?"<>|\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) + ".txt";
  var url = URL.createObjectURL(new Blob(["﻿" + text.replace(/\r?\n/g, "\r\n")], { type: "text/plain;charset=utf-8" }));
  var a = h("a", { href: url, download: fn, style: "display:none" });
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(url); a.parentNode && a.parentNode.removeChild(a); }, 1000);
  return fn;
}
function txtButton(d, at, cls) {
  return h("button", { class: cls || "cdl-txtbtn", type: "button", title: "이 파티를 txt 파일로 내려받기 (세트·실수치·운영 가이드)", onclick: function () { downloadTxt("포켓몬챔피언스 " + (d.format === "D" ? "더블" : "싱글") + " 파티 - " + d.title, partyFileText([{ d: d, at: at }])); } }, "📄 txt");
}
// 저장한 파티 목록 (파티 메이커·배틀 시뮬레이터 공용). actions(e, d) → 버튼 배열
function savedList(actions, onEmpty) {
  var box = h("div", { class: "cdl-savedlist" }), list = Saved.list();
  if (!list.length) { box.appendChild(h("p", { class: "cdl-muted", style: "margin:8px 0" }, onEmpty || "아직 저장한 파티가 없어요. 파티 위의 '☆ 저장'을 누르면 여기에 모입니다.")); return box; }
  box.appendChild(h("div", { class: "cdl-savedtop" }, [h("span", { class: "cdl-muted cdl-small" }, "저장 " + list.length + "개 · 이 기기의 이 브라우저에만 저장됩니다(브라우저 데이터를 지우면 사라짐)"),
    h("button", { class: "cdl-txtbtn", type: "button", title: "저장한 파티 전부를 txt 파일 하나로 내려받기", onclick: function () {
      var ds = []; Saved.list().forEach(function (e) { var d = Saved.toDeck(e); if (d) ds.push({ d: d, at: e.at }); });
      if (ds.length) downloadTxt("포켓몬챔피언스 저장한 파티 " + ds.length + "개 " + Saved.now().slice(0, 10), partyFileText(ds));
    } }, "📄 전체 txt로 내보내기")]));
  list.forEach(function (e) {
    var d = Saved.toDeck(e);
    var row = h("div", { class: "cdl-saved" + (d ? "" : " bad") }, [
      h("div", { class: "hd" }, [
        h("span", { class: "fmt" + (e.f === "D" ? " d" : "") }, e.f === "D" ? "더블" : "싱글"),
        e.real ? h("span", { class: "tag" }, "🏆 대회 " + e.real.w + "승 " + e.real.l + "패") : e.meta ? h("span", { class: "tag s" }, "🏆 싱글 상위권") : null,
        h("b", null, e.name || e.title), h("small", null, e.at)]),
      h("div", { class: "mons" }, d ? d.team.map(function (m) { return h("span", { class: "mon" + (d.picks.indexOf(m.name) >= 0 ? " pick" : ""), title: m.name }, img(monSprite(m), "", m.name)); }) : "불러올 수 없음(데이터가 바뀜)"),
      h("div", { class: "act" }, d ? actions(e, d).concat([txtButton(d, e.at, "cdl-btn small ghost")]) : [h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { Saved.remove(e.id); } }, "삭제")])
    ]);
    box.appendChild(row);
  });
  return box;
}
// 파티 머리: 에이스·유형, 추천 선출 라인업, 눈에 띄는 운영 가이드 버튼
function deckHero(d) {
  var D = d.format === "D", ace = d.ace, ctx = Roles.order(d);
  var roles = D ? ["선발", "선발", "후발", "후발"] : ["선봉", "에이스", "보조"];
  var picks = d.picks.map(function (n) { return d.team.filter(function (m) { return m.name === n; })[0]; });
  var lineup = h("div", { class: "cdl-lineup", style: "grid-template-columns:repeat(" + picks.length + ",minmax(0,1fr))" }, picks.map(function (m, i) {
    return h("div", { class: "cdl-lu" + (m === ace ? " ace" : "") }, [
      h("span", { class: "cdl-lu-role" }, m === ace && D ? "선발 · 에이스" : roles[i]),
      img(monSprite(m), "", m.name),
      h("b", null, m.name),
      h("span", { class: "cdl-lu-desc" }, Roles.describe(m, ctx))
    ]);
  }));
  var teaser = "", th = Explain.threatLines(d, 1)[0];
  var tm = th ? /상대에 (.+?)\(/.exec(th) : null;
  if (tm) teaser = "상대에 " + jo(tm[1], "이/가") + " 보이면 누구를 낼까?";
  var cta = h("button", { class: "cdl-guide-cta", type: "button", onclick: function () { openGuide(d); } }, [
    h("span", { class: "ic" }, "📖"),
    h("span", { class: "tx" }, [h("b", null, "운영 가이드 보기"), h("span", null, teaser || "상대별로 누구를 낼지, 포켓몬별 사용법"),
      h("small", null, "상대별 선출 12가지 · 상대 유형별 대처 · 6마리 사용법")]),
    h("span", { class: "ar" }, "›")
  ]);
  return h("div", { class: "cdl-hero" + (D ? " d" : "") }, [
    h("div", { class: "cdl-hero-top" }, [
      img(monSprite(ace), "cdl-hero-ace", ace.name),
      h("div", { style: "min-width:0" }, [
        h("div", { class: "cdl-hero-tags" }, [h("span", { class: "fmt" }, D ? "더블" : "싱글"), h("span", { class: "typ" }, d.type), h("span", { class: "cdl-hero-btns" }, [saveButton(d), txtButton(d), h("button", { class: "cdl-txtbtn", type: "button", title: "이 파티를 '내 파티 짜기'에서 고치기", onclick: function () { App.editDeck(d); } }, "✏️ 수정")])]),
        h("div", { class: "cdl-hero-title" }, d.title),
        h("div", { class: "cdl-hero-sub" }, "에이스 " + ace.name + " · " + Roles.describe(ace, ctx))
      ])
    ]),
    d.real ? realBox(d) : d.meta ? metaBox(d) : null,
    h("div", { class: "cdl-hero-label" }, "★ 추천 선출 " + picks.length + "마리" + (D ? " (선발 2 · 후발 2)" : "")),
    lineup,
    cta,
    h("button", { class: "cdl-battle-cta", type: "button", onclick: function () { App.openBattleDeck(d, null); } }, [
      h("span", { class: "ic" }, "⚔️"),
      h("span", { class: "tx" }, [h("b", null, "이 파티로 배틀 시뮬레이터"), h("span", null, "상대는 랜덤 파티 · 6마리 교체하며 데미지 확인")]),
      h("span", { class: "ar" }, "›")
    ])
  ]);
}
function openGuide(d) { modal("운영 가이드 — " + d.title, guideView(d)); }
// 운영 가이드 글(core.js)을 목차·구역·카드로 나눠 보여줌. 내용은 데스크톱과 같음
function guideView(d) {
  var lines = Explain.deckGuide(d).replace(/덱/g, "파티").split("\n"), root = h("div", { class: "cdl-guide" }), nav = h("div", { class: "cdl-gnav" });
  var monByName = {}, meta = {}, sec = null, item = null, n = 0, i = 1, intro = [];
  d.team.forEach(function (m) { monByName[m.name] = m; });
  Explain.metaTop(d.format).forEach(function (m) { if (!(m.name in meta)) meta[m.name] = m; });
  root.appendChild(nav);
  while (i < lines.length && lines[i].trim() !== "") intro.push(lines[i++].trim());
  if (intro.length) root.appendChild(h("p", { class: "cdl-gintro" }, intro.join(" ")));
  function lineEl(t, cls) {
    var num = /^(\d+)\.\s+(.*)$/.exec(t);
    if (num) return h("div", { class: "cdl-gnum" }, [h("span", { class: "n" }, num[1]), h("span", null, num[2])]);
    var k = t.indexOf(": ");
    if (k > 0 && k <= 22 && t.slice(0, k).indexOf(" — ") < 0) {
      var key = t.slice(0, k), val = t.slice(k + 2), parts = val.split(" / ");
      var el = h("div", { class: "cdl-gline" + (key === "선출 변경" ? " sw" : "") + (cls ? " " + cls : "") }, [h("b", null, key)]);
      if (parts.length > 1) parts.forEach(function (p) { el.appendChild(h("div", { class: "sub" }, "· " + p)); });
      else el.appendChild(document.createTextNode(" " + val));
      return el;
    }
    return h("div", { class: "cdl-gline" + (cls ? " " + cls : "") }, t);
  }
  function newSection(title, inline) {
    var body = h("div", { class: "cdl-gbody" });
    var el = h("section", { class: "cdl-gsec" }, [h("h3", null, title), body]);
    if (inline) body.appendChild(h("p", { class: "lead" }, inline));
    nav.appendChild(h("button", { class: "cdl-chip", type: "button", onclick: function () { el.scrollIntoView({ behavior: "smooth", block: "start" }); } }, title.replace(/ —.*$/, "")));
    root.appendChild(el); n++;
    return { el: el, body: body };
  }
  function threatItem(t) {
    var m = /^상대에 (.+?)\((.+)\)(이|가) 보이면$/.exec(t);
    sec.body.className = "cdl-gbody cards";
    if (m) {
      var foe = meta[m[1]];
      return h("div", { class: "cdl-gcard threat" }, [h("div", { class: "hd" }, [foe ? img(monSprite(foe), "", m[1]) : null,
        h("div", null, [h("b", null, "상대에 " + m[1]), h("div", { class: "cdl-muted cdl-small" }, m[2])])])]);
    }
    var k = t.indexOf(": "), card = h("div", { class: "cdl-gcard arch" }, [h("div", { class: "hd" }, h("b", null, k > 0 ? t.slice(0, k) : t))]);
    if (k > 0) t.slice(k + 2).split(" / ").forEach(function (p) { card.appendChild(h("div", { class: "cdl-gline" }, "· " + p)); });
    return card;
  }
  function monItem(t) {
    var mm = /^(.+?) \[(.+?)\]\s+(.+)$/.exec(t), name = mm ? mm[1] : t, mon = monByName[name];
    var det = h("details", { class: "cdl-gmon" + (mm && mm[2].indexOf("기본 선출") >= 0 ? " pick" : "") });
    det.appendChild(h("summary", null, [mon ? img(monSprite(mon), "", name) : null,
      h("span", { class: "nm" }, [h("b", null, name), mm ? h("span", { class: "pos" }, mm[2]) : null, h("span", { class: "role" }, mm ? mm[3] : "")])]));
    det.body = det.appendChild(h("div", { class: "bd" }));
    return det;
  }
  for (; i < lines.length; i++) {
    var L = lines[i], t = L.trim();
    if (!t) { item = null; continue; }
    var mh = L.charAt(0) === "[" ? /^\[(.+?)\]\s*(.*)$/.exec(t) : null;
    if (mh) { sec = newSection(mh[1], mh[2]); item = null; continue; }
    if (t.charAt(0) === "※") { root.appendChild(h("p", { class: "cdl-gfoot" }, t)); continue; }
    if (!sec) sec = newSection("안내", "");
    if (t.charAt(0) === "◇") { item = threatItem(t.slice(1).trim()); sec.body.appendChild(item); continue; }
    if (t.charAt(0) === "■") { item = monItem(t.slice(1).trim()); sec.body.appendChild(item); continue; }
    (item ? (item.body || item) : sec.body).appendChild(lineEl(t));
  }
  root.sections = n;
  return root;
}
// ───────────── 내 파티 짜기: 6칸에 포켓몬·특성·도구·성격·SP·기술을 직접 골라 넣음 ─────────────
// 고른 세트는 대회 파티와 같은 규칙(build-web.js encode)으로 역할 태그·채용률을 붙여 일반 세트와 똑같이 씀
var TeamKit = (function () {
  var B = DATA.build || { stm: [], learn: {}, tags: [], wx: {} }, stByKo = {}, useMv = null;
  B.stm.forEach(function (r) { stByKo[r[0]] = { ko: r[0], type: r[1], power: 0, acc: r[2], prio: r[3], cls: 1 }; });
  function useRow(fmt, sid) { return (DATA.use[fmt] || {})[sid] || (DATA.use[fmt === "D" ? "S" : "D"] || {})[sid] || null; }
  function pctIn(rows, ko) { var r = (rows || []).filter(function (x) { return x[0] === ko; })[0]; return r && r[1] != null ? r[1] : -1; }
  function moveInfo(ko) {
    var mv = CalcData.moveByKo[ko];
    if (mv) return { ko: ko, type: mv.type, power: mv.power, acc: mv.acc, prio: mv.prio, cls: mv.cls, mv: mv };
    if (stByKo[ko]) return stByKo[ko];
    if (!useMv) { useMv = {}; ["S", "D"].forEach(function (f) { var u = DATA.use[f]; for (var id in u) (u[id].mv || []).forEach(function (x) { if (!(x[0] in useMv) && x[3] >= 1) useMv[x[0]] = x; }); }); }
    var x = useMv[ko];
    return x ? { ko: ko, type: x[2] >= 0 ? x[2] : 0, power: 0, acc: 0, prio: 0, cls: x[3] === 1 ? 1 : x[3] } : null;
  }
  // 배울 수 있는 기술: 변화기(배틀 데이터 목록) + 공격기(계산기 데이터) + 실제 세트·채용 기술
  function learnable(sid) {
    var fm = CalcData.formByKey[sid], out = [], seen = {};
    function add(ko) { if (!ko || seen[ko]) return; var i = moveInfo(ko); if (!i) return; seen[ko] = 1; out.push(i); }
    (B.learn[sid] || "").split(",").forEach(function (x) { if (x !== "" && B.stm[+x]) add(B.stm[+x][0]); });
    if (fm) fm.moveIdx.forEach(function (i) { if (CalcData.moves[i]) add(CalcData.moves[i].ko); });
    var sp = Data.byId[sid];
    if (sp) sp.sets.concat(sp.dSets).forEach(function (m) { m.moves.forEach(add); });
    ["S", "D"].forEach(function (f) { var u = (DATA.use[f] || {})[sid]; if (u) u.mv.forEach(function (r) { add(r[0]); }); });
    return out;
  }
  function baseForm(sid) { return CalcData.formByKey[sid] || null; }
  function megaOf(st) { var b = baseForm(st.sid), id = st.item ? CalcData.itemByKo[st.item] || "" : ""; return b ? CalcData.megaFor(b, id) : null; }
  function blank(sid, fmt) {
    var sp = Data.byId[sid], sets = Data.setsFor(sp, fmt).concat(Data.setsFor(sp, fmt === "D" ? "S" : "D"));
    if (sets.length) return fromMon(sets[0]);
    var fm = baseForm(sid), u = useRow(fmt, sid), lm = learnable(sid);
    var moves = (u ? u.mv.map(function (r) { return r[0]; }) : []).filter(function (ko) { return moveInfo(ko); });
    lm.forEach(function (i) { if (i.cls !== 1 && moves.indexOf(i.ko) < 0) moves.push(i.ko); });
    return { sid: sid, ability: u && u.ab.length ? u.ab[0][0] : fm && fm.abilities.length ? CalcData.abilityName(fm.abilities[0]) : "", item: "", nature: u && u.na.length ? u.na[0][0] : "성실",
      sp: u && u.sp.length ? u.sp[0].slice(0, 6) : [32, 0, 17, 0, 17, 0], moves: moves.concat(["", "", "", ""]).slice(0, 4), orig: null, dirty: true };
  }
  function fromMon(m) {
    return { sid: m.speciesId, ability: m.ability.split("→")[0], item: m.item, nature: m.nature, sp: m.sp.slice(), moves: m.moves.concat(["", "", "", ""]).slice(0, 4), orig: m, dirty: false };
  }
  function encode(st, fmt) {
    var sp = Data.byId[st.sid], mega = megaOf(st), moves = st.moves.filter(Boolean), u = useRow(fmt, st.sid) || { mv: [], it: [], ab: [], na: [], sp: [] };
    var ab = st.ability, megaAb = mega && mega.abilities.length ? CalcData.abilityName(mega.abilities[0]) : "";
    if (mega && megaAb && megaAb !== ab) ab = ab + "→" + megaAb;
    var nat = Math.max(0, NATURES.indexOf(st.nature)), nu = NAT_UP[nat], nd = NAT_DOWN[nat];
    var tags = [], key = [];
    B.tags.forEach(function (x) { var k = moves.filter(function (ko) { return x[1].indexOf(ko) >= 0; })[0]; if (k) { tags.push(x[0]); key.push(x[0] + "=" + k); } });
    if (moves.some(function (ko) { var mv = CalcData.moveByKo[ko]; return mv && mv.spread; })) tags.push("G");
    if (st.ability === "위협" || megaAb === "위협") tags.push("I");
    var wx = WEATHER_AB[st.ability] || ""; if (!wx) moves.some(function (ko) { wx = B.wx[ko] || ""; return !!wx; });
    if (wx) tags.push("W" + wx);
    if (ABUSER_AB[st.ability]) tags.push("A" + ABUSER_AB[st.ability]);
    if (/^구애/.test(st.item)) tags.push("C");
    if (st.item === "기합의띠") tags.push("L");
    var s = st.sp, style = s[1] >= 16 && s[1] >= s[3] ? "P" : s[3] >= 16 ? "X" : "D";
    var infos = moves.map(function (ko) { var i = moveInfo(ko) || { type: 0, power: 0, acc: 0, prio: 0, cls: 1 }; return [TYPE_EN[i.type], i.power || 0, i.acc || 0, i.prio || 0, i.cls, pctIn(u.mv, ko)].join(","); });
    var spRow = u.sp.filter(function (r) { for (var i = 0; i < 6; i++) if (r[i] !== s[i]) return false; return true; })[0];
    var mName = mega ? "메가" + sp.name.replace(/ \(.*\)$/, "") + ((/나이트([XYZ]?)$/.exec(st.item) || [])[1] || "") : sp.name;
    var str = [mName, (mega ? mega.types : sp.typeIdx).map(function (t) { return TYPE_EN[t]; }).join("/"), ab, st.item, st.nature, s.join(","), moves.join("/"), tags.join(","), style, mega ? 1 : 0,
      key.join(";"), infos.join("~"), [pctIn(u.ab, st.ability), pctIn(u.it, st.item), pctIn(u.na, st.nature), spRow ? spRow[6] : -1].join(","), (mega ? mega.stats : sp.stats).join(","), nu + "," + nd].join("^");
    var out = []; Data.parseSets(str, sp, fmt, out);
    return out[0];
  }
  function toMon(st, fmt) { return !st.dirty && st.orig && st.orig.format === fmt ? st.orig : encode(st, fmt); }
  function makeDeck(slots, fmt, aceIdx, name) {
    var team = slots.map(function (st) { return toMon(st, fmt); });
    var ace = team[aceIdx] || team[0], d = fmt === "D" ? describeDoubles(team, ace) : describeSingles(team, ace);
    d.custom = true; if (name) d.title = name;
    d.key = team.map(function (m) { return m.dex; }).sort().join("+");
    return d;
  }
  // 이 슬롯만의 문제 (기술 없음·SP 초과 등)
  function slotIssues(st) {
    var e = [];
    if (!st.moves.some(Boolean)) e.push("기술을 1개 이상 고르세요");
    if (sum(st.sp) > SP_TOTAL) e.push("SP 합계 " + sum(st.sp) + " > " + SP_TOTAL);
    if (!st.ability) e.push("특성을 고르세요");
    return e;
  }
  return { useRow: useRow, pctIn: pctIn, moveInfo: moveInfo, learnable: learnable, baseForm: baseForm, megaOf: megaOf, blank: blank, fromMon: fromMon, encode: encode, toMon: toMon, makeDeck: makeDeck, slotIssues: slotIssues };
})();
var SP_COLOR = ["#4cbf6b", "#f08a3c", "#e7bd2f", "#4c8ef0", "#3cb5a4", "#e2629c"];
function TeamBuilder(opts) {
  var fmt = "S", slots = [null, null, null, null, null, null], cur = 0, ace = 0, name = "", mode = "edit", query = "", note = "";
  var root = h("div", { class: "cdl-tb" });
  function filled() { return slots.filter(Boolean).length; }
  function firstFilled() { for (var i = 0; i < 6; i++) if (slots[i]) return i; return 0; }
  function touch(st) { st.dirty = true; note = ""; }
  function load(d, f) {
    fmt = d ? (d.format === "D" ? "D" : "S") : f === "D" ? "D" : "S";
    slots = [null, null, null, null, null, null]; ace = 0; name = ""; cur = 0; note = ""; query = "";
    if (d) { d.team.forEach(function (m, i) { if (i < 6) slots[i] = TeamKit.fromMon(m); }); ace = Math.max(0, d.team.indexOf(d.ace)); if (d.custom) name = d.title; }
    mode = slots[0] ? "edit" : "pick";
    renderAll();
  }
  function deck() { return TeamKit.makeDeck(slots, fmt, ace, name.trim()); }
  function problems() {
    var e = [];
    slots.forEach(function (st, i) { if (st) TeamKit.slotIssues(st).forEach(function (x) { e.push((i + 1) + "번 " + spName(st) + ": " + x); }); });
    if (filled() === 6 && !e.length) TopTeams.errors(deck()).forEach(function (x) { e.push(x); });
    return e;
  }
  function spName(st) { var m = TeamKit.megaOf(st); return m ? m.name : Data.byId[st.sid].name; }
  function spSprite(st) { var m = TeamKit.megaOf(st) || TeamKit.baseForm(st.sid); return m && CalcData.hasSprite(m.spriteId) ? spriteUrl(m.spriteId) : speciesSprite(Data.byId[st.sid]); }
  // ── 위: 형식 · 이름 · 6칸 · 완성 버튼 ──
  function topBar() {
    var seg = h("div", { class: "cdl-seg" }, [["S", "싱글 (3마리 선출)"], ["D", "더블 (4마리 선출)"]].map(function (x) {
      return h("button", { type: "button", class: fmt === x[0] ? "on" : "", onclick: function () { if (fmt !== x[0]) { fmt = x[0]; renderAll(); } } }, x[1]);
    }));
    var nm = h("input", { class: "cdl-tb-name", type: "text", maxlength: "40", placeholder: "파티 이름 (비우면 자동)", value: name });
    nm.addEventListener("input", function () { name = nm.value; });
    return h("div", { class: "cdl-tb-top" }, [h("div", { class: "cdl-tb-title" }, [h("b", null, "🛠 내 파티 짜기"), h("span", null, "6칸을 눌러 포켓몬을 넣고 특성·도구·성격·SP·기술을 고르세요")]), seg, nm]);
  }
  function slotRow() {
    return h("div", { class: "cdl-tb-slots" }, slots.map(function (st, i) {
      if (!st) return h("button", { type: "button", class: "cdl-tb-slot empty" + (i === cur ? " on" : ""), onclick: function () { cur = i; mode = "pick"; renderAll(); } }, [h("span", { class: "plus" }, "+"), h("span", { class: "nm" }, (i + 1) + "번 비어 있음")]);
      var it = st.item ? CalcData.itemByKo[st.item] : "", bad = TeamKit.slotIssues(st).length;
      return h("button", { type: "button", class: "cdl-tb-slot" + (i === cur ? " on" : "") + (bad ? " bad" : ""), title: spName(st), onclick: function () { cur = i; mode = "edit"; renderAll(); } }, [
        i === ace ? h("span", { class: "ace", title: "에이스" }, "👑") : null,
        img(spSprite(st), "pic", ""), h("span", { class: "nm" }, spName(st)),
        h("span", { class: "it" }, [it && CalcData.hasIcon(it) ? img(iconUrl(it), "", "") : null, h("span", null, st.item || "도구 없음")])]);
    }));
  }
  function actionBar() {
    var n = filled(), errs = problems(), ok = n === 6 && !errs.length;
    var megas = slots.filter(function (st) { return st && TeamKit.megaOf(st); }).length;
    var msg = n < 6 ? "등록 " + n + "/6 — 6마리를 채우면 완성할 수 있어요" : errs.length ? "고칠 곳: " + errs.join(" / ") : "✔ 6마리 완성 — 파티 보기·저장·배틀을 할 수 있어요";
    function need(f) { return function () { if (ok) f(deck()); }; }
    var save = h("button", { class: "cdl-btn", type: "button", onclick: need(function (d) {
      var e = Saved.find(d);
      if (e) note = "이미 저장한 파티예요 (" + (e.name || e.title) + ")";
      else note = Saved.add(d) ? "⭐ 저장했어요 — '저장한 파티'에서 다시 열 수 있어요" : Saved.list().length >= Saved.MAX ? "저장은 " + Saved.MAX + "개까지예요" : "이 브라우저에서는 저장할 수 없어요";
      renderAll();
    }) }, "☆ 저장");
    var show = h("button", { class: "cdl-btn green", type: "button", onclick: need(function (d) { opts.onShow(d); }) }, "✔ 완성 — 파티 보기");
    var fight = h("button", { class: "cdl-btn", type: "button", onclick: need(function (d) { App.openBattleDeck(d, null); }) }, "⚔️ 이 파티로 배틀");
    [save, show, fight].forEach(function (b) { b.disabled = !ok; });
    return h("div", { class: "cdl-tb-act" + (ok ? " ok" : n === 6 ? " bad" : "") }, [
      h("div", { class: "msg" }, [msg, megas > 1 ? h("div", { class: "sub" }, "💎 메가스톤 " + megas + "개 — 등록은 되지만 배틀 중 메가진화는 1마리만 합니다.") : null, note ? h("div", { class: "sub ok" }, note) : null]),
      h("div", { class: "btns" }, [show, save, fight, h("button", { class: "cdl-btn ghost small", type: "button", onclick: function () { if (!filled() || confirm("6칸을 모두 비울까요?")) load(null, fmt); } }, "비우기")])
    ]);
  }
  // ── 포켓몬 고르기 ──
  function picker() {
    var used = {}; slots.forEach(function (st, i) { if (st && i !== cur) used[Data.byId[st.sid].dex] = Data.byId[st.sid].name; });
    var list = h("div", { class: "cdl-tb-plist" }), search = h("input", { class: "cdl-search", type: "search", placeholder: "포켓몬 이름 검색 (예: 한카리아스)", value: query });
    var all = orderBy(Data.roster.slice(), [[function (s) { var r = rankOf(s, fmt); return r > 0 ? r : 9999; }, false], [function (s) { return s.name; }, false]]);
    function fill() {
      clear(list);
      var q = query.trim(), shown = all.filter(function (s) { return !q || s.name.indexOf(q) >= 0; });
      shown.forEach(function (s) {
        var r = rankOf(s, fmt), dup = used[s.dex];
        var b = h("button", { type: "button", class: "cdl-tb-pk" + (dup ? " used" : ""), title: dup ? "이미 파티에 있음 (" + dup + ")" : s.name + " · " + Data.rankShort(s), onclick: function () {
          if (dup) return;
          var st = TeamKit.blank(s.id, fmt);
          if (st.item && slots.some(function (o, i) { return o && i !== cur && o.item === st.item; })) { st.item = ""; st.dirty = true; }
          slots[cur] = st; if (!slots[ace]) ace = cur; mode = "edit"; query = ""; note = "";
          renderAll();
        } }, [r ? h("span", { class: "rk" }, r + "위") : null, img(speciesSprite(s), "", ""), h("b", null, s.name), h("span", { class: "ty" }, s.typeIdx.map(typeChip))]);
        b.disabled = !!dup;
        list.appendChild(b);
      });
      if (!shown.length) list.appendChild(h("p", { class: "cdl-muted" }, "'" + q + "'에 맞는 포켓몬이 없습니다."));
    }
    search.addEventListener("input", function () { query = search.value; fill(); });
    fill();
    if (!(window.matchMedia && matchMedia("(pointer:coarse)").matches)) setTimeout(function () { if (document.activeElement === document.body || !document.activeElement) try { search.focus({ preventScroll: true }); } catch (e) { } }, 0);
    return h("div", { class: "cdl-tb-card" }, [
      h("div", { class: "cdl-tb-h" }, [h("b", null, (cur + 1) + "번 칸에 넣을 포켓몬"), h("span", null, (fmt === "D" ? "더블" : "싱글") + " 사용 순위 순 · 같은 포켓몬은 1마리만"),
        slots[cur] ? h("button", { class: "cdl-btn ghost small", type: "button", onclick: function () { mode = "edit"; renderAll(); } }, "취소") : null]),
      search, list]);
  }
  // ── 편집 ──
  function selectBox(cls, items, value, onChange) {
    var s = h("select", { class: cls });
    items.forEach(function (x) {
      if (x.group) { var g = document.createElement("optgroup"); g.label = x.group; s.appendChild(g); x.items.forEach(function (y) { var o = opt(g, y[0], y[1]); if (y[2]) o.disabled = true; }); return; }
      var o = opt(s, x[0], x[1]); if (x[2]) o.disabled = true;
    });
    s.value = value; s.addEventListener("change", function () { onChange(s.value); });
    return s;
  }
  function field(label, ctrl, extra) { return h("div", { class: "cdl-tb-f" }, [h("label", null, label), h("div", { class: "row" }, [ctrl].concat(extra || []))]); }
  function editor() {
    var st = slots[cur], sp = Data.byId[st.sid], bf = TeamKit.baseForm(st.sid), mega = TeamKit.megaOf(st), u = TeamKit.useRow(fmt, st.sid) || { mv: [], it: [], ab: [], na: [], sp: [] };
    var shownForm = mega || bf;
    function redo() { touch(st); renderAll(); }
    // 머리
    var head = h("div", { class: "cdl-tb-head" }, [
      img(spSprite(st), "big", ""),
      h("div", { class: "who" }, [h("div", { class: "nm" }, [h("b", null, spName(st)), h("span", { class: "ty" }, (shownForm ? shownForm.types : sp.typeIdx).map(typeChip))]),
        h("div", { class: "cdl-muted cdl-small" }, Data.rankShort(sp) + (mega ? " · 💎 " + st.item + " → 메가진화 (배틀 중 버튼으로)" : "")),
        h("div", { class: "btns" }, [
          h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { mode = "pick"; renderAll(); } }, "포켓몬 바꾸기"),
          h("button", { class: "cdl-btn small ghost" + (ace === cur ? " on" : ""), type: "button", title: "파티의 에이스(중심) — 추천 선출·운영 가이드의 기준", onclick: function () { ace = cur; renderAll(); } }, ace === cur ? "👑 에이스" : "👑 에이스로"),
          h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { slots[cur] = null; if (ace === cur) ace = firstFilled(); mode = "pick"; renderAll(); } }, "빼기")])])]);
    // 추천 세트
    var sets = Data.setsFor(sp, fmt).concat(Data.setsFor(sp, fmt === "D" ? "S" : "D"));
    var setSel = selectBox("cdl-tb-sel", [["세트를 고르면 한 번에 채워요 (" + sets.length + "개)", ""]].concat(sets.map(function (m, i) {
      return [(m.format === "D" ? "더블" : "싱글") + " · " + (m.item || "도구 없음") + " · " + m.nature + " · " + m.moves.join("/"), String(i)];
    })), "", function (v) {
      if (v === "") return;
      var m = sets[+v], keepItem = st.item, nst = TeamKit.fromMon(m);
      if (nst.item && slots.some(function (o, i) { return o && i !== cur && o.item === nst.item; })) { nst.item = keepItem; nst.dirty = true; note = m.item + "은(는) 다른 포켓몬이 들고 있어서 도구는 그대로 뒀어요"; } else note = "";
      slots[cur] = nst; renderAll();
    });
    // 특성
    var abs = bf ? bf.abilities.map(function (id) { return CalcData.abilityName(id); }) : [];
    if (st.ability && abs.indexOf(st.ability) < 0) abs.push(st.ability);
    var abSel = selectBox("cdl-tb-sel", abs.map(function (a) { var p = TeamKit.pctIn(u.ab, a); return [a + (p >= 0 ? " · 채용 " + fmt1(p) + "%" : ""), a]; }), st.ability, function (v) { st.ability = v; redo(); });
    var abInfo = h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { var id = CalcData.abilityByKo[st.ability]; if (id) modal("특성 설명 — " + st.ability, doc(CalcData.abilityInfo(id))); } }, "설명");
    var megaAbNote = mega && mega.abilities.length ? h("div", { class: "cdl-tb-hint" }, "메가진화하면 특성이 " + CalcData.abilityName(mega.abilities[0]) + "(으)로 바뀝니다") : null;
    // 도구: 다른 포켓몬이 든 도구는 막음 · 남의 메가스톤은 빼고
    var usedIt = {}; slots.forEach(function (o, i) { if (o && i !== cur && o.item) usedIt[o.item] = Data.byId[o.sid].name; });
    var itemsAll = orderBy(CalcData.items.filter(function (it) { var s = CalcData.stones[it[0]]; return !s || (bf && s[0] === bf.dex && CalcData.megaFor(bf, it[0])); }), [[function (it) { return it[1]; }, false]]);
    var popular = u.it.filter(function (r) { return CalcData.itemByKo[r[0]]; }).slice(0, 8);
    function itemOpt(ko, p) { return [ko + (p != null && p >= 0 ? " · 채용 " + fmt1(p) + "%" : "") + (usedIt[ko] ? " (" + usedIt[ko] + " 사용 중)" : ""), ko, !!usedIt[ko]]; }
    var itSel = selectBox("cdl-tb-sel", [["(도구 없음)", ""]].concat(popular.length ? [{ group: "이 포켓몬이 많이 쓰는 도구", items: popular.map(function (r) { return itemOpt(r[0], r[1]); }) }] : [])
      .concat([{ group: "전체 도구", items: itemsAll.map(function (it) { return itemOpt(it[1], null); }) }]), st.item, function (v) { st.item = v; redo(); });
    var itId = st.item ? CalcData.itemByKo[st.item] : "";
    var itInfo = itId ? h("div", { class: "cdl-tb-hint" }, CalcData.itemInfo(itId).split("\n").slice(1).join(" ")) : null;
    // 성격
    var natItems = NATURES.map(function (n, i) { var p = TeamKit.pctIn(u.na, n); return [n + (NAT_UP[i] >= 0 ? " (" + STAT[NAT_UP[i]] + "↑ " + STAT[NAT_DOWN[i]] + "↓)" : " (무보정)") + (p >= 0 ? " · " + fmt1(p) + "%" : ""), n]; });
    var topNat = u.na.slice(0, 5).map(function (r) { return r[0]; }).filter(function (n) { return NATURES.indexOf(n) >= 0; });
    var natSel = selectBox("cdl-tb-sel", (topNat.length ? [{ group: "많이 쓰는 성격", items: natItems.filter(function (x) { return topNat.indexOf(x[1]) >= 0; }) }] : []).concat([{ group: "전체 성격", items: natItems }]), st.nature, function (v) { st.nature = v; redo(); });
    var left = h("div", { class: "cdl-tb-card" }, [head,
      field("추천 세트", richSetSelect(setSel, function (v) { return sets[+v]; }, "세트를 고르면 한 번에 채워요 (" + sets.length + "개)", true)),
      field("특성", richAbilitySelect(abSel, function (v) { return CalcData.abilityByKo[v] || ""; }, function (v) { return TeamKit.pctIn(u.ab, v); }), [abInfo]), megaAbNote,
      field("도구", richItemSelect(itSel, itemIdByKo)), itInfo,
      field("성격", richNatureSelect(natSel, function (v) { return NATURES.indexOf(v); }, function (v) { return TeamKit.pctIn(u.na, v); }))]);
    return h("div", { class: "cdl-tb-edit" }, [left, statCard(st, shownForm, u), moveCard(st, u)]);
  }
  // ── 능력치: 챔피언스처럼 바 6줄 · SP 합계 66 · 한 능력치 32 ──
  function statCard(st, fm, u) {
    var rows = [], left = h("b"), totalFill = h("i"), nat = Math.max(0, NATURES.indexOf(st.nature));
    function calc() { var s = new CalcSide(); s.form = fm; s.nature = nat; s.sp = st.sp.slice(); return s; }
    function paint() {
      var s = calc(), used = sum(st.sp);
      left.textContent = (SP_TOTAL - used) + "";
      totalFill.style.width = Math.min(100, used / SP_TOTAL * 100) + "%";
      totalFill.parentNode.parentNode.classList.toggle("full", used >= SP_TOTAL);
      rows.forEach(function (r, i) {
        r.val.textContent = s.stat(i); r.num.value = st.sp[i];
        r.rng.value = st.sp[i]; r.rng.style.setProperty("--p", st.sp[i] / SP_PER_STAT * 100 + "%");
        r.real.style.width = Math.min(100, s.stat(i) / (i === 0 ? 260 : 230) * 100) + "%";
      });
      var slotEl = root.querySelector(".cdl-tb-slot.on"); if (slotEl) slotEl.classList.toggle("bad", TeamKit.slotIssues(st).length > 0);
    }
    function set(i, v) {
      v = Math.max(0, Math.min(SP_PER_STAT, Math.round(+v || 0)));
      var room = SP_TOTAL - (sum(st.sp) - st.sp[i]);
      st.sp[i] = Math.max(0, Math.min(v, room)); touch(st); paint();
    }
    var box = h("div", { class: "cdl-tb-stats" });
    STAT.forEach(function (label, i) {
      var up = NAT_UP[nat] === i, dn = NAT_DOWN[nat] === i && NAT_UP[nat] !== i;
      var rng = h("input", { type: "range", min: "0", max: String(SP_PER_STAT), step: "1", class: "cdl-sp", "aria-label": label + " SP", style: "--c:" + SP_COLOR[i] });
      rng.addEventListener("input", function () { set(i, rng.value); });
      var num = h("input", { type: "number", min: "0", max: String(SP_PER_STAT), class: "cdl-spn", "aria-label": label + " SP 값" });
      num.addEventListener("change", function () { set(i, num.value); });
      var r = { rng: rng, num: num, val: h("b", { class: "v" }), real: h("i") };
      rows.push(r);
      box.appendChild(h("div", { class: "cdl-tb-stat" + (up ? " up" : dn ? " dn" : "") }, [
        h("div", { class: "lb" }, [h("span", { class: "n" }, label + (up ? " ▲" : dn ? " ▼" : "")), h("small", null, "종족 " + (fm ? fm.stats[i] : "-"))]),
        r.val,
        h("div", { class: "bars" }, [h("div", { class: "real" }, r.real), rng]),
        h("div", { class: "pm" }, [h("button", { type: "button", "aria-label": label + " SP 1 내리기", onclick: function () { set(i, st.sp[i] - 1); } }, "−"), num,
          h("button", { type: "button", "aria-label": label + " SP 1 올리기", onclick: function () { set(i, st.sp[i] + 1); } }, "+")])]));
    });
    var spreads = u.sp.slice(0, 6);
    var quick = spreads.length ? selectBox("cdl-tb-sel small", [["많이 쓰는 SP 배분", ""]].concat(spreads.map(function (r, k) {
      return [STAT.map(function (l, i) { return r[i] ? l + " " + r[i] : ""; }).filter(Boolean).join(" · ") + (r[6] != null ? " — " + fmt1(r[6]) + "%" : ""), String(k)];
    })), "", function (v) { if (v !== "") { st.sp = spreads[+v].slice(0, 6); touch(st); renderAll(); } }) : null;
    var card = h("div", { class: "cdl-tb-card" }, [
      h("div", { class: "cdl-tb-h" }, [h("b", null, "능력치 · SP"), h("span", null, "Lv.50 실수치 · 성격 ▲1.1배 ▼0.9배")]),
      h("div", { class: "cdl-tb-total" }, [h("span", null, ["남은 SP ", left, " / " + SP_TOTAL]), h("div", { class: "track" }, totalFill),
        h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { st.sp = [0, 0, 0, 0, 0, 0]; touch(st); paint(); } }, "0으로")]),
      box, quick ? h("div", { class: "cdl-tb-quick" }, richSelect(quick, function (op, face) {
        if (op.value === "") return [h("span", { class: "tx" }, face ? "📊 많이 쓰는 SP 배분으로 채우기" : "많이 쓰는 SP 배분")];
        var r = spreads[+op.value]; return [spChips(r), pctTag(r[6])];
      }, { cls: "spq", row: "cdl-dd-sp", skipEmpty: true, title: "많이 쓰는 SP 배분", label: "SP 배분", width: 360 })) : null]);
    setTimeout(paint, 0);
    return card;
  }
  // ── 기술 4개: 카드를 누르면 타입 색깔 목록 (검색 · 기술 이름이나 타입으로) ──
  function moveCard(st, u) {
    var lm = TeamKit.learnable(st.sid);
    var pop = u.mv.filter(function (r) { return lm.some(function (i) { return i.ko === r[0]; }); }).slice(0, 12);
    var popKo = pop.map(function (r) { return r[0]; });
    var atk = orderBy(lm.filter(function (i) { return i.cls !== 1; }), [[function (i) { return i.type; }, false], [function (i) { return i.ko; }, false]]);
    var sta = orderBy(lm.filter(function (i) { return i.cls === 1; }), [[function (i) { return i.type; }, false], [function (i) { return i.ko; }, false]]);
    function openList(k, card) {
      var cur = st.moves[k], others = st.moves.filter(function (x, j) { return x && j !== k; });
      function item(i) {
        var p = TeamKit.pctIn(u.mv, i.ko), taken = others.indexOf(i.ko) >= 0;
        return { v: i.ko, node: moveRowNode(i, i.ko, taken ? "선택됨" : p >= 0 ? fmt1(p) + "%" : ""), keys: i.ko + " " + TYPE_KO[i.type] + " " + mvClsKo(i.cls),
          dis: taken, on: i.ko === cur, style: "--t:" + TYPE_COLOR[i.type], cls: "cdl-tb-mvopt", title: i.cls === 1 ? describeStatusMove(i.ko) : "" };
      }
      var groups = [];
      if (cur) groups.push({ title: null, items: [{ v: "", node: ["✕ 이 칸 비우기"], keys: null, cls: "cdl-tb-mvopt clear" }] });
      groups.push({ title: "★ 많이 쓰는 기술", items: pop.map(function (r) { return TeamKit.moveInfo(r[0]); }).filter(Boolean).map(item) });
      groups.push({ title: "공격 기술", items: atk.filter(function (i) { return popKo.indexOf(i.ko) < 0; }).map(item) });
      groups.push({ title: "변화 기술", items: sta.filter(function (i) { return popKo.indexOf(i.ko) < 0; }).map(item) });
      popPicker(card, (k + 1) + "번째 기술", groups, function (v) { st.moves[k] = v; touch(st); renderAll(); }, { placeholder: "기술 이름이나 타입 (예: 지진, 불꽃)", width: 340 });
    }
    var grid = h("div", { class: "cdl-tb-moves" });
    st.moves.forEach(function (ko, k) {
      var i = ko ? TeamKit.moveInfo(ko) : null, p = ko ? TeamKit.pctIn(u.mv, ko) : -1;
      var face = !i ? [h("div", { class: "top" }, h("b", { class: "cdl-muted" }, "+ 기술 " + (k + 1) + " 고르기"))] : [
        h("div", { class: "top" }, [h("b", null, ko), typeChip(i.type), h("span", { class: "cls c" + i.cls }, mvClsKo(i.cls))]),
        h("div", { class: "sub" }, i.cls === 1 ? describeStatusMove(ko) : "위력 " + (i.power > 0 ? i.power : "변동") + " · 명중 " + (i.acc > 0 ? i.acc : "-") + (i.prio ? " · 우선도 " + (i.prio > 0 ? "+" : "") + i.prio : "")),
        p >= 0 ? h("div", { class: "pct" }, "채용 " + fmt1(p) + "%") : null, h("span", { class: "chev" }, "▾")];
      var card = h("button", { type: "button", class: "cdl-tb-mv" + (i ? "" : " empty"), style: i ? "--t:" + TYPE_COLOR[i.type] : "", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-label": (k + 1) + "번째 기술" + (ko ? " " + ko : " 비어 있음") }, face);
      card.addEventListener("click", function () { openList(k, card); });
      grid.appendChild(h("div", { class: "cdl-tb-mvw" }, card));
    });
    return h("div", { class: "cdl-tb-card wide" }, [h("div", { class: "cdl-tb-h" }, [h("b", null, "기술 4개"), h("span", null, "배울 수 있는 기술 " + lm.length + "개 · 채용률은 " + (fmt === "D" ? "더블" : "싱글") + " 배틀 데이터")]), grid]);
  }
  function renderAll() {
    clear(root);
    root.appendChild(topBar());
    root.appendChild(slotRow());
    root.appendChild(actionBar());
    root.appendChild(mode === "pick" || !slots[cur] ? picker() : editor());
  }
  load(null, "S");
  return { root: root, load: load, deck: deck, problems: problems, state: function () { return { fmt: fmt, slots: slots, cur: cur, ace: ace }; },
    select: function (i) { cur = i; mode = slots[i] ? "edit" : "pick"; renderAll(); }, render: renderAll, setName: function (n) { name = n; } };
}
function DeckTab() {
  var builders = { S: new DeckBuilder("S"), D: new DeckBuilder("D") }, picker = new SamplePicker(), current = null;
  var sampleBox = h("div", { class: "cdl-samplebox", style: "display:none" }, [
    h("div", { class: "cdl-boxtitle" }, [h("span", null, "🎴 랜덤 샘플 카드 — 카드를 누르면 기술·특성·SP 이유와 사용법 (파티는 그대로)"),
      h("button", { class: "cdl-btn ghost small", type: "button", onclick: function () { sampleBox.style.display = "none"; } }, "닫기")])
  ]);
  var deckArea = h("div", null, h("div", { class: "cdl-empty" }, [h("span", { class: "ic" }, "🧩"), h("b", null, "위 메뉴에서 시작하세요"),
    h("span", null, "직접 짜거나, 실제 대회·랭크 데이터로 만든 파티를 바로 볼 수 있어요")]));
  function showSample() {
    var s = picker.next();
    sampleBox.style.display = "";
    while (sampleBox.childNodes.length > 1) sampleBox.removeChild(sampleBox.lastChild);
    var mates = s.species.mates.slice(0, 3).map(function (id) { return Data.byId[id].name; });
    sampleBox.appendChild(buildCard(s.mon, false, Data.sourceNote(s.species, "S") + (mates.length ? " · 자주 함께: " + mates.join(", ") : "")));
  }
  function showDeck(fmt) { render(fmt.charAt(0) === "B" ? TopTeams.next(fmt.charAt(1)) : builders[fmt].next()); }
  // 내 파티 짜기: 짜던 내용은 다른 화면을 봤다가 돌아와도 그대로
  var tb = null;
  function showBuilder(d) {
    current = null;
    if (!tb) tb = TeamBuilder({ onShow: function (x) { render(x); if (App.root.getBoundingClientRect().top < 0) deckArea.scrollIntoView({ block: "start" }); } });
    if (d) tb.load(d); else tb.render();
    clear(deckArea); deckArea.appendChild(tb.root);
  }
  function render(d) {
    current = d;
    var errs = TopTeams.errors(d), ctx = Roles.order(d);
    clear(deckArea);
    deckArea.appendChild(deckHero(d));
    if (errs.length) deckArea.appendChild(h("div", { class: "cdl-warn" }, "데이터 오류 — " + errs.join(" / ")));
    deckArea.appendChild(h("div", { class: "cdl-teamhead" }, [h("b", null, "등록 6마리"), h("span", null, "노란 카드 = 추천 선출 · 카드를 누르면 기술·특성·SP 이유와 데미지 계산")]));
    deckArea.appendChild(h("div", { class: "cdl-grid" }, d.team.map(function (m) { return buildCard(m, d.picks.indexOf(m.name) >= 0, null, ctx); })));
  }
  // 저장한 파티: 목록에서 열기·배틀·이름 바꾸기·삭제
  var savedCnt = h("span", { class: "cnt" }), tiles = [];
  function tile(cls, ic, t, d, fn, extra) {
    var b = h("button", { class: "cdl-mt " + cls, type: "button", onclick: function () {
      if (cls.indexOf("go") < 0) tiles.forEach(function (x) { x.classList.toggle("on", x === b); });
      fn();
    } }, [h("span", { class: "ic" }, ic), h("span", { class: "tx" }, [h("b", null, [t, extra || null]), h("small", null, d)])]);
    tiles.push(b); return b;
  }
  var savedBtn = tile("saved", "⭐", "저장한 파티 ", "☆ 저장으로 모은 파티", function () { showSaved(); }, savedCnt);
  function paintSaved() { savedCnt.textContent = String(Saved.list().length); }
  Saved.listeners.push(paintSaved); paintSaved();
  function showSaved() {
    current = null;
    clear(deckArea);
    deckArea.appendChild(h("div", { class: "cdl-teamhead" }, [h("b", null, "⭐ 저장한 파티"), h("span", null, "파티 위의 '☆ 저장'으로 모은 파티 · 노란 테두리 = 추천 선출")]));
    deckArea.appendChild(savedList(function (e, d) {
      return [
        h("button", { class: "cdl-btn small", type: "button", onclick: function () { render(d); if (App.root.getBoundingClientRect().top < 0) deckArea.scrollIntoView({ block: "start" }); } }, "열기"),
        h("button", { class: "cdl-btn small green", type: "button", onclick: function () { App.openBattleDeck(d, null); } }, "배틀"),
        h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { showBuilder(d); } }, "수정"),
        h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { var n = prompt("파티 이름", e.name || e.title); if (n !== null) { Saved.rename(e.id, n.trim().slice(0, 40)); showSaved(); } } }, "이름"),
        h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { if (confirm("삭제할까요?\n" + (e.name || e.title))) { Saved.remove(e.id); showSaved(); } } }, "삭제")
      ];
    }));
  }
  var root = h("div", null, [
    h("div", { class: "cdl-menu" }, [
      h("div", { class: "cdl-mg" }, [h("div", { class: "cdl-mg-h" }, "만들기"), h("div", { class: "cdl-mg-b" }, [
        tile("my", "🛠", "내 파티 짜기", "6칸에 직접 골라 넣기", function () { showBuilder(null); }), savedBtn])]),
      TopTeams.count("S") || TopTeams.count("D") ? h("div", { class: "cdl-mg" }, [h("div", { class: "cdl-mg-h" }, "최강 파티"), h("div", { class: "cdl-mg-b" }, [
        TopTeams.count("S") ? tile("best", "🏆", "싱글 최강 파티", "사용 순위 " + TopTeams.TOP_S + "위 이내로 조합", function () { showDeck("BS"); }) : null,
        TopTeams.count("D") ? tile("best", "🏆", "더블 최강 파티", "실제 대회 승률 상위 파티", function () { showDeck("BD"); }) : null])]) : null,
      h("div", { class: "cdl-mg" }, [h("div", { class: "cdl-mg-h" }, "랜덤"), h("div", { class: "cdl-mg-b" }, [
        tile("rnd", "🎲", "싱글 랜덤 파티", "6마리 + 추천 선출 3", function () { showDeck("S"); }),
        tile("rnd", "🎲", "더블 랜덤 파티", "6마리 + 추천 선출 4", function () { showDeck("D"); }),
        tile("rnd go", "🎴", "랜덤 샘플", Data.dexKeys.length + "종 중 카드 1장", showSample)])]),
      h("div", { class: "cdl-mg" }, [h("div", { class: "cdl-mg-h" }, "바로 가기"), h("div", { class: "cdl-mg-b" }, [
        tile("tool go", "🧮", "데미지 계산기", "지금 파티로 계산", function () { App.openCalc(null, null, current ? current.format : "S"); }),
        tile("tool go", "⚔️", "배틀 시뮬레이터", "지금 파티로 배틀", function () { if (current) App.openBattleDeck(current, null); else App.openBattle(null, null, "S"); })])])
    ]),
    h("details", { class: "cdl-help" }, [h("summary", null, "ⓘ 파티 종류 설명"), h("p", null,
      "'🏆 더블 최강 파티'는 지금 레귤레이션 실제 대회에서 승률이 좋았던 파티 중 하나를 그대로 보여 줍니다. '🏆 싱글 최강 파티'는 싱글 랭크배틀 사용 순위 " + TopTeams.TOP_S + "위 이내 포켓몬만으로 조합합니다(싱글은 승률이 공개된 대회 자료가 없음). '싱글 랜덤 파티'는 6마리 등록 팀과 추천 선출 3마리, '더블 랜덤 파티'는 6마리 등록 팀과 추천 선출 4마리(선발 2 · 후발 2)를 표시합니다. 랜덤 파티는 누를 때마다 새로 조합(에이스 + 실제 동료 데이터·역할·상성)하며, 세트는 사용률 상위 항목을 묶은 예시이고 공식 파티가 아닙니다. '랜덤 샘플'은 포켓몬 카드 1장만 보여 주고 파티는 바꾸지 않습니다.")]),
    sampleBox,
    deckArea
  ]);
  return { root: root, showDeck: showDeck, showSample: showSample, showSaved: showSaved, render: render, showBuilder: showBuilder, builder: function () { return tb; } };
}

// ───────────── 배틀 데이터 (게임 내 「배틀 데이터」처럼 사용 순위 → 포켓몬별 채용률) ─────────────
// ── 마우스를 올리면 바로 뜨는 설명 (터치 화면은 누르면 창으로) ──
var tipEl = null;
function hideTip() { if (tipEl && tipEl.parentNode) tipEl.parentNode.removeChild(tipEl); tipEl = null; }
window.addEventListener("scroll", hideTip, true);
function tipOn(el, fn) {
  el.addEventListener("mouseenter", function () {
    if (window.matchMedia && matchMedia("(hover:none)").matches) return;
    hideTip();
    var c = fn(); if (!c) return;
    tipEl = h("div", { class: "cdl-tip", role: "tooltip" }, c);
    document.body.appendChild(tipEl);
    var r = el.getBoundingClientRect(), tw = tipEl.offsetWidth, th = tipEl.offsetHeight, vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
    var top = r.bottom + 6; if (top + th > vh - 8) top = r.top - th - 6;
    tipEl.style.left = Math.max(8, Math.min(r.left, vw - tw - 8)) + "px"; tipEl.style.top = Math.max(8, top) + "px";
  });
  el.addEventListener("mouseleave", hideTip);
}
function itemTipNode(id, name) {
  var lines = CalcData.itemInfo(id).split("\n");
  return [h("div", { class: "hd" }, [CalcData.hasIcon(id) ? img(iconUrl(id), "ic", "") : null, h("b", null, name || lines[0])]),
    lines[1] ? h("div", null, lines[1]) : h("div", { class: "cdl-muted" }, "설명 없음")].concat(
    lines.slice(2).map(function (l) { return h("div", { class: "note" }, l); }));
}
function moveDetail(ko) {
  var i = TeamKit.moveInfo(ko); if (!i) return null;
  var mv = CalcData.moveByKo[ko], bits = [];
  if (i.cls !== 1) bits.push("위력 " + (i.power > 0 ? i.power : "변동"));
  bits.push("명중 " + (i.acc > 0 ? i.acc : "-"));
  if (i.prio) bits.push("우선도 " + (i.prio > 0 ? "+" : "") + i.prio);
  if (mv && mv.spread) bits.push("범위기(더블)");
  if (mv && secText(mv.id)) bits.push("추가 효과: " + secText(mv.id));
  var n = note(i.cls === 1 ? Notes.st : Notes.at, ko), d = i.cls === 1 ? describeStatusMove(ko) : "";
  return { i: i, stat: bits.join(" · "), desc: [d, n].filter(Boolean).filter(function (x, k, a) { return a.indexOf(x) === k; }) };
}
function moveTipNode(ko) {
  var m = moveDetail(ko); if (!m) return null;
  return [h("div", { class: "hd" }, [typeChip(m.i.type), h("b", null, ko), h("span", { class: "cls c" + m.i.cls }, mvClsKo(m.i.cls))]), h("div", null, m.stat)].concat(
    m.desc.map(function (x) { return h("div", { class: "note" }, x); }));
}
// 이 포켓몬을 에이스로 한 랜덤 파티 (랜덤 파티와 같은 규칙 — 첫 포켓몬만 고정)
function deckAround(sp, fmt) {
  if (!Data.setsFor(sp, fmt).length) return null;
  var b = new DeckBuilder(fmt), base = rnd, idx = Data.roster.indexOf(sp);
  if (idx < 0) return null;
  b.build = function () {
    var first = true;
    rnd = function (n) { if (first) { first = false; return idx; } return base(n); };
    try { return DeckBuilder.prototype.build.call(this); } finally { rnd = base; }
  };
  return b;
}
function miniParty(d, sid) {
  var D = d.format === "D";
  return h("div", { class: "cdl-mp" + (d.real ? " real" : "") }, [
    h("div", { class: "cdl-mp-top" }, [h("span", { class: "fmt" }, D ? "더블" : "싱글"), h("span", { class: "typ" }, d.type), d.real ? h("span", { class: "rl" }, "🏆 " + d.real.placing + "위 · " + d.real.w + "-" + d.real.l) : null]),
    h("div", { class: "cdl-mp-title" }, d.title),
    d.real ? h("div", { class: "cdl-muted cdl-small" }, d.real.event + " (" + d.real.date + ")") : null,
    h("div", { class: "cdl-mp-team" }, d.team.map(function (m) {
      var pk = d.picks.indexOf(m.name) >= 0;
      var el = h("span", { class: "cdl-mp-mon" + (pk ? " pick" : "") + (m.speciesId === sid ? " me" : "") }, [img(monSprite(m), "", m.name), h("small", null, m.name)]);
      tipOn(el, function () { return [h("div", { class: "hd" }, h("b", null, m.name)), h("div", null, (m.item || "도구 없음") + " · " + m.activeAbility() + " · " + m.nature), h("div", { class: "note" }, m.moves.join(" / "))]; });
      return el;
    })),
    h("div", { class: "cdl-mp-pick" }, "★ 추천 선출 " + d.picks.join(" · ")),
    h("div", { class: "cdl-mp-btns" }, [
      h("button", { class: "cdl-btn small green", type: "button", onclick: function () { App.show("deck"); App.tabs.deck.render(d); if (App.root.getBoundingClientRect().top < 0) App.root.scrollIntoView({ block: "start" }); } }, "파티 보기 · 운영 가이드"),
      h("button", { class: "cdl-btn small", type: "button", onclick: function () { App.openBattleDeck(d, null); } }, "⚔️ 배틀")])
  ]);
}
function rankOf(s, fmt) { return fmt === "D" ? (s.dSource === "D" && s.dPosition > 0 ? s.dPosition : 0) : (s.source === "S" && s.position > 0 ? s.position : 0); }
function dateKo(d) { var m = /^(\d\d)_(\d\d)_(\d{4})$/.exec(d || ""); return m ? m[3] + "-" + m[2] + "-" + m[1] : ""; }
function UsageTab(fmt) {
  var fk = fmt === "D" ? "더블" : "싱글", use = DATA.use[fmt], root = h("div"), query = "", listBox, current = null;
  var ranked = orderBy(Data.roster.filter(function (s) { return rankOf(s, fmt) > 0; }), [[function (s) { return rankOf(s, fmt); }, false]]);
  var others = Data.roster.filter(function (s) { return rankOf(s, fmt) === 0; });
  function bar(iconSrc, label, p, chip) {
    var w = p === null ? 0 : Math.max(0, Math.min(100, p));
    return h("div", { class: "cdl-bar" + (iconSrc === undefined ? " noicon" : "") }, [
      iconSrc === undefined ? null : iconSrc ? img(iconSrc, "", "") : h("span"),
      h("div", { class: "cdl-bar-name", title: label }, [h("i", { class: "cdl-bar-fill", style: "width:" + w + "%" }), h("span", null, [chip || null, label])]),
      h("div", { class: "cdl-bar-pct" }, p === null ? "-" : fmt1(p) + "%")
    ]);
  }
  function row(s) {
    var u = use[s.id], r = rankOf(s, fmt);
    var sub = [];
    if (u && u.it.length) sub.push("도구 " + u.it[0][0]);
    if (u && u.mv.length) sub.push("기술 " + u.mv[0][0]);
    return h("button", { class: "cdl-li" + (r >= 1 && r <= 3 ? " top r" + r : ""), type: "button", onclick: function () { showDetail(s.id); } }, [
      h("span", { class: "cdl-li-rank" + (r ? "" : " out") }, r ? String(r) : (u && u.s !== "Current" ? u.s : "-")),
      img(speciesSprite(s), "", s.name),
      h("span", null, [h("div", { class: "cdl-li-name" }, [s.name + " ", typeChips(s.typeIdx)]), h("div", { class: "cdl-li-sub" }, sub.join(" · "))])
    ]);
  }
  function renderList() {
    clear(listBox);
    var q = query.trim();
    var f = function (s) { return !q || s.name.indexOf(q) >= 0; };
    var a = ranked.filter(f), b = others.filter(f);
    if (a.length) listBox.appendChild(h("div", { class: "cdl-list" }, a.map(row)));
    if (b.length) {
      listBox.appendChild(h("div", { class: "cdl-group" }, "현재 시즌 순위 밖 — 이전 시즌 데이터로 표시 (" + b.length + "종)"));
      listBox.appendChild(h("div", { class: "cdl-list" }, b.map(row)));
    }
    if (!a.length && !b.length) listBox.appendChild(h("p", { class: "cdl-muted", style: "margin-top:8px" }, "'" + q + "'에 맞는 포켓몬이 없습니다."));
  }
  function showList() {
    current = null;
    clear(root);
    var search = h("input", { class: "cdl-search", type: "search", placeholder: "포켓몬 이름 검색 (예: 한카리아스)", value: query });
    search.addEventListener("input", function () { query = search.value; renderList(); });
    root.appendChild(h("div", { class: "cdl-row" }, [
      h("div", null, [h("h2", { class: "cdl-h2" }, [h("span", { class: "ic" }, fmt === "D" ? "👥" : "📊"), fk + " 배틀 데이터 — 사용 순위"]),
        h("div", { class: "cdl-muted cdl-small" }, "시즌 " + META.season + " · " + META.dataDate + " 집계 · 순위 " + ranked.length + "종 · 포켓몬을 누르면 기술·도구·특성·성격·SP 채용률")])
    ]));
    root.appendChild(h("div", { style: "margin-top:8px" }, search));
    listBox = h("div");
    root.appendChild(listBox);
    renderList();
  }
  function showDetail(id) {
    var s = Data.byId[id], u = use[id], r = rankOf(s, fmt);
    current = id;
    clear(root);
    var other = fmt === "D" ? "S" : "D";
    root.appendChild(h("div", { class: "cdl-row", style: "margin-bottom:8px" }, [
      h("button", { class: "cdl-btn ghost small", onclick: showList }, "← " + fk + " 순위표"),
      h("button", { class: "cdl-btn ghost small", onclick: function () { App.show(other); App.tabs[other].showDetail(id); } }, (other === "D" ? "더블" : "싱글") + " 데이터로 보기")
    ]));
    var note = !u ? "배틀 데이터 없음" : u.s === "Current" ? fk + " 사용 순위 " + (r ? r + "위" : "집계 중") + " · 시즌 " + META.season + " (" + META.dataDate + " 집계)"
      : "현재 시즌 " + fk + " 순위 밖 · " + u.s + " 시즌" + (u.d ? " " + dateKo(u.d) : "") + " 데이터";
    var t1 = TYPE_COLOR[s.typeIdx[0]] || "#888", t2 = TYPE_COLOR[s.typeIdx[1] != null ? s.typeIdx[1] : s.typeIdx[0]] || t1;
    root.appendChild(h("div", { class: "cdl-ud-head", style: "--t1:" + t1 + ";--t2:" + t2 }, [
      h("div", { class: "spr" }, img(speciesSprite(s), "", s.name)),
      h("div", { class: "info" }, [
        h("div", { class: "cdl-ud-name" }, [h("span", null, s.name), typeChips(s.typeIdx), h("span", { class: "cdl-ud-rank" + (r >= 1 && r <= 3 ? " r" + r : r ? "" : " out") }, r ? fk + " " + r + "위" : fk + " 순위 밖")]),
        h("div", { class: "cdl-muted cdl-small" }, note),
        h("div", { class: "cdl-ud-stats" }, [h("div", { class: "lb" }, "Lv.50 능력치 (무투자)")].concat(STAT.map(function (n, i) {
          return h("div", { class: "st" }, [h("span", null, n), h("i", null, h("i", { style: "width:" + Math.min(100, Math.round(s.stats[i] / (i ? 220 : 260) * 100)) + "%;background:" + SP_COLOR[i] })), h("b", null, String(s.stats[i]))]);
        })))
      ])
    ]));
    if (!u) return;
    var secs = h("div", { class: "cdl-secs" });
    var SEC_IC = { "기술 채용률": "🎯", "도구 채용률": "🎒", "특성 채용률": "✨", "성격 채용률": "🌿", "능력 포인트(SP) 배분": "📈", "함께 쓰인 포켓몬": "🤝" };
    function sec(title, kids, foot) { secs.appendChild(h("div", { class: "cdl-sec" }, [h("h3", null, [SEC_IC[title] ? h("span", { class: "ic" }, SEC_IC[title]) : null, title])].concat(kids.length ? kids : [h("div", { class: "cdl-muted cdl-small" }, "데이터 없음")]).concat(foot ? [foot] : []))); }
    var touch = window.matchMedia && matchMedia("(hover:none)").matches, how = touch ? "누르면" : "마우스를 올리거나 누르면";
    sec("기술 채용률", [h("div", { class: "cdl-mvbar hd" }, [h("span", null, "타입"), h("span", null, "기술"), h("span", null, "분류"), h("span", null, "위력"), h("span", null, "채용률")])].concat(u.mv.map(function (x) {
      var m = moveDetail(x[0]), i = m ? m.i : { type: x[2] >= 0 ? x[2] : 0, cls: x[3] === 1 ? 1 : x[3] || 2, power: 0 }, w = Math.max(0, Math.min(100, x[1]));
      var row = h("button", { type: "button", class: "cdl-mvbar", style: "--t:" + TYPE_COLOR[i.type], onclick: function () {
        var t = moveTipNode(x[0]); if (t) modal("기술 — " + x[0], h("div", { class: "cdl-tipbox" }, t));
      } }, [typeChip(i.type), h("div", { class: "cdl-bar-name" }, [h("i", { class: "cdl-bar-fill", style: "width:" + w + "%" }), h("span", null, x[0])]),
        h("span", { class: "cls c" + i.cls }, mvClsKo(i.cls)), h("span", { class: "pw" }, i.cls === 1 ? "—" : i.power > 0 ? String(i.power) : "변동"),
        h("div", { class: "cdl-bar-pct" }, fmt1(x[1]) + "%")]);
      tipOn(row, function () { return moveTipNode(x[0]); });
      return row;
    })), h("div", { class: "cdl-muted cdl-small" }, "기술을 " + how + " 명중·효과 설명"));
    sec("도구 채용률", u.it.map(function (x) {
      var b = bar(CalcData.hasIcon(x[2]) ? iconUrl(x[2]) : null, x[0], x[1]);
      b.classList.add("cdl-hov");
      b.addEventListener("click", function () { modal("도구 설명 — " + x[0], h("div", { class: "cdl-tipbox" }, itemTipNode(x[2], x[0]))); });
      tipOn(b, function () { return itemTipNode(x[2], x[0]); });
      return b;
    }), h("div", { class: "cdl-muted cdl-small" }, "도구를 " + how + " 효과 설명"));
    sec("특성 채용률", u.ab.map(function (x) {
      var b = bar(undefined, x[0], x[1]);
      b.classList.add("cdl-hov");
      b.addEventListener("click", function () { modal("특성 설명 — " + x[0], doc(CalcData.abilityInfo(x[2]))); });
      tipOn(b, function () { return abilityTipNode(x[2], x[0]); });
      return b;
    }), h("div", { class: "cdl-muted cdl-small" }, "특성을 " + how + " 설명"));
    sec("성격 채용률", u.na.map(function (x) {
      var i = NATURES.indexOf(x[0]), w = Math.max(0, Math.min(100, x[1]));
      return h("div", { class: "cdl-bar noicon cdl-natbar" }, [h("div", { class: "cdl-bar-name" }, [h("i", { class: "cdl-bar-fill", style: "width:" + w + "%" }),
        h("span", { class: "in" }, [h("b", null, x[0])].concat(natChips(i)))]), h("div", { class: "cdl-bar-pct" }, fmt1(x[1]) + "%")]);
    }), h("div", { class: "cdl-muted cdl-small" }, [h("span", { class: "cdl-nat up" }, "▲"), " 1.1배 오르는 능력치 · ", h("span", { class: "cdl-nat dn" }, "▼"), " 0.9배 내리는 능력치"]));
    sec("능력 포인트(SP) 배분", u.sp.map(function (x) {
      return h("div", { class: "cdl-sprow" }, [spChips(x), h("div", { class: "pc" }, [h("b", null, fmt1(x[6]) + "%"), h("i", null, h("i", { style: "width:" + Math.max(0, Math.min(100, x[6] / (u.sp[0][6] || 1) * 100)) + "%" }))])]);
    }), h("div", { class: "cdl-muted cdl-small" }, "SP 합계 최대 " + SP_TOTAL + " · 능력치당 최대 " + SP_PER_STAT + " (1 SP = 능력치 +1) · 진할수록 많이 투자"));
    sec("함께 쓰인 포켓몬", [h("div", { class: "cdl-mates" }, u.mt.map(function (mid, i) {
      var ms = Data.byId[mid];
      return h("button", { class: "cdl-mate", onclick: function () { showDetail(mid); }, title: (i + 1) + "위" }, [img(speciesSprite(ms), "", ms.name), (i + 1) + ". " + ms.name]);
    }))]);
    root.appendChild(secs);
    root.appendChild(partyIdeas(s));
    var sets = Data.setsFor(s, fmt);
    if (sets.length) {
      root.appendChild(h("h3", { style: "font-size:15px;font-weight:800;margin:14px 0 4px" }, "샘플 세트 — 채용률 상위 항목 조합 (카드를 누르면 상세 설명·데미지 계산)"));
      root.appendChild(h("div", { class: "cdl-grid" }, sets.map(function (m) { return buildCard(m, false, null); })));
      root.appendChild(h("div", { class: "cdl-row", style: "margin-top:6px" }, [
        h("button", { class: "cdl-btn green small", onclick: function () { App.openCalc(sets[0], null, fmt); } }, "샘플 세트로 데미지 계산 (공격)"),
        h("button", { class: "cdl-btn ghost small", onclick: function () { App.openCalc(null, sets[0], fmt); } }, "샘플 세트가 받는 데미지 (방어)"),
        h("button", { class: "cdl-btn small", onclick: function () { App.openBattle(sets[0], null, fmt); } }, "샘플 세트로 배틀 시뮬레이터")
      ]));
    }
    root.scrollIntoView && App.root && App.root.getBoundingClientRect().top < 0 && App.root.scrollIntoView({ block: "start" });
  }
  // 이 포켓몬이 들어간 파티 예시: 랜덤 파티 규칙으로 3개 (+ 더블은 실제 대회 파티)
  function partyIdeas(s) {
    var box = h("div", { class: "cdl-ideas" }), grid = h("div", { class: "cdl-mpgrid" }), realGrid = h("div", { class: "cdl-mpgrid" });
    var b = deckAround(s, fmt);
    var real = fmt === "D" ? TopTeams.all().filter(function (d) { return d.team.some(function (m) { return m.dex === s.dex; }); }) : [];
    function roll() {
      clear(grid);
      if (!b) { grid.appendChild(h("p", { class: "cdl-muted cdl-small" }, s.name + "의 " + fk + " 세트 데이터가 없어 파티를 만들 수 없습니다.")); return; }
      var seen = {}, n = 0;
      for (var t = 0; t < 12 && n < 3; t++) {
        var d = null; try { d = b.next(); } catch (e) { d = null; }
        if (!d || seen[d.key]) continue;
        seen[d.key] = 1; n++;
        d.title = s.name + " 중심 " + fk + " 파티 · " + d.type;
        grid.appendChild(miniParty(d, s.id));
      }
      if (!n) grid.appendChild(h("p", { class: "cdl-muted cdl-small" }, "조건에 맞는 파티를 만들지 못했습니다. 다시 눌러 보세요."));
    }
    box.appendChild(h("div", { class: "cdl-ideas-h" }, [h("h3", null, "🧩 " + jo(s.name, "이/가") + " 들어간 추천 파티"),
      b ? h("button", { class: "cdl-btn small", type: "button", onclick: roll }, "🎲 다른 예시") : null]));
    box.appendChild(h("div", { class: "cdl-muted cdl-small" }, jo(s.name, "을/를") + " 에이스로 두고, 랜덤 파티와 같은 규칙(실제 동료 데이터·역할·상성)으로 짠 예시입니다. 노란 테두리 = 추천 선출."));
    box.appendChild(grid);
    if (real.length) {
      box.appendChild(h("h3", { class: "cdl-ideas-sub" }, "🏆 " + jo(s.name, "이/가") + " 들어간 실제 대회 파티 (" + real.length + "개 중 상위 " + Math.min(3, real.length) + ")"));
      real.slice(0, 3).forEach(function (d) { realGrid.appendChild(miniParty(d, s.id)); });
      box.appendChild(realGrid);
    }
    roll();
    return box;
  }
  showList();
  return { root: root, showDetail: showDetail, showList: showList };
}

// ───────────── 데미지 계산기 ─────────────
// 포켓몬 고르기 창: 싱글·더블 순위순 / 가나다순 목록 + 이름·타입·초성 검색
var CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
function chosung(s) {
  var o = "";
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 0xAC00; o += c >= 0 && c < 11172 ? CHO.charAt(Math.floor(c / 588)) : s.charAt(i); }
  return o;
}
var formEntryCache = null;
function formEntries() {
  if (!formEntryCache) formEntryCache = CalcData.forms.map(function (fm) {
    var s = Data.byId[fm.baseKey];
    return { fm: fm, rs: s ? rankOf(s, "S") : 0, rd: s ? rankOf(s, "D") : 0, key: (fm.label + fm.name).replace(/\s+/g, "").toLowerCase(), cho: chosung(fm.name) };
  });
  return formEntryCache;
}
var pickerSort = "S";
function openFormPicker(current, onPick) {
  var all = formEntries(), rows = [], close;
  var input = h("input", { type: "search", class: "cdl-search", placeholder: "이름·타입·초성 검색 (예: 한카, 얼음, ㅎㅋㄹ)", autocomplete: "off", enterkeyhint: "done" });
  var list = h("div", { class: "cdl-plist" }), count = h("span", { class: "cdl-muted cdl-small" }), sortBtns = {};
  var bar = h("div", { class: "cdl-row cdl-psort" }, [["S", "싱글 순위"], ["D", "더블 순위"], ["name", "가나다"]].map(function (x) {
    return sortBtns[x[0]] = h("button", { class: "cdl-chip", type: "button", onclick: function () { pickerSort = x[0]; build(); } }, x[1]);
  }).concat([count]));
  function rk(e) { return pickerSort === "D" ? e.rd : e.rs; }
  function filter() {
    var q = input.value.replace(/\s+/g, "").toLowerCase(), n = 0;
    rows.forEach(function (p) { var e = p[0], ok = !q || e.key.indexOf(q) >= 0 || e.cho.indexOf(q) >= 0; p[1].style.display = ok ? "" : "none"; if (ok) n++; });
    count.textContent = n + "종";
  }
  function pick(fm) { close(); onPick(fm); }
  function build() {
    for (var k in sortBtns) sortBtns[k].className = "cdl-chip" + (k === pickerSort ? " on" : "");
    var arr = all.slice().sort(function (a, b) {
      if (pickerSort !== "name") { var ra = rk(a) || 9999, rb = rk(b) || 9999; if (ra !== rb) return ra - rb; }
      return a.fm.name < b.fm.name ? -1 : a.fm.name > b.fm.name ? 1 : 0;
    });
    clear(list); rows = [];
    arr.forEach(function (e) {
      var fm = e.fm, r = rk(e);
      var tag = pickerSort === "name" ? (e.rs ? "싱글 " + e.rs + "위" : "") : r ? (pickerSort === "D" ? "더블 " : "싱글 ") + r + "위" : "순위 밖";
      var row = h("button", { class: "cdl-prow" + (fm === current ? " on" : ""), type: "button", onclick: function () { pick(fm); } }, [
        img(CalcData.hasSprite(fm.spriteId) ? spriteUrl(fm.spriteId) : null, "", fm.name),
        h("span", { class: "nm" }, [h("b", null, fm.name), h("span", { class: "ty" }, fm.types.map(typeChip))]),
        h("span", { class: "rk" + (r || pickerSort === "name" ? "" : " out") }, tag)]);
      rows.push([e, row]); list.appendChild(row);
    });
    filter();
  }
  input.addEventListener("input", filter);
  input.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter") return;
    var first = rows.filter(function (p) { return p[1].style.display !== "none"; })[0];
    if (first) pick(first[0].fm);
  });
  close = modal("포켓몬 선택 — 눌러서 고르기", list, h("div", null, [input, bar]));
  build();
  var cur = list.querySelector(".cdl-prow.on");
  if (cur) list.scrollTop = cur.offsetTop - list.offsetTop - 80;
  if (!("ontouchstart" in window)) input.focus();
  return { input: input, list: list, filter: filter, close: close, rows: function () { return rows; } };
}

var STATUS_KO = ["없음", "화상", "독", "맹독", "마비", "잠듦"], STATUS_ID = ["", "brn", "psn", "tox", "par", "slp"];
var itemsSorted = null;
function watchValue(el, fn) {
  var queued = false, proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  function later() { if (!queued) { queued = true; Promise.resolve().then(function () { queued = false; fn(); }); } }
  ["value", "selectedIndex", "checked"].forEach(function (k) {
    var d = Object.getOwnPropertyDescriptor(proto, k);
    if (d && d.set) Object.defineProperty(el, k, { configurable: true, get: function () { return d.get.call(el); }, set: function (v) { d.set.call(el, v); later(); } });
  });
  el.addEventListener("input", later); el.addEventListener("change", later);
}
var ST_ICON = { "": "✓", brn: "🔥", psn: "☠", tox: "☠", par: "⚡", slp: "💤", frz: "❄" };
function SidePanel(title, attacker, onChange) {
  var self = this;
  this.attacker = attacker; this.onChange = onChange; this.form = null; this.presets = []; this.suppress = false;
  var grid = h("div", { class: "cdl-f" }), side = /공격|내 /.test(title) ? "a" : "b";
  this.root = h("div", { class: "cdl-side cdl-side-" + side }, [h("h3", null, [h("span", { class: "ic" }, side === "a" ? "⚔️" : "🛡️"), title]), grid]);
  function row(label, node) { grid.appendChild(h("label", null, label)); grid.appendChild(node); }
  function full(node) { node.classList.add("cdl-f-full"); grid.appendChild(node); }
  function secHead(ic, t, extra) { full(h("div", { class: "cdl-f-sec" }, [h("span", null, ic), t, extra || null])); }
  function num(min, max, v) {
    var i = h("input", { type: "number", min: String(min), max: String(max), value: String(v), step: "1" });
    i.addEventListener("input", function () { self.raise(); });
    return i;
  }
  // 포켓몬: 눌러서 목록에서 고르거나 검색
  this.pic = img(null, "cdl-pokepic", "");
  this.pokeName = h("span", { class: "nm" }); this.pokeTypes = h("span");
  this.pokeBtn = h("button", { class: "cdl-pokebtn", type: "button", title: "눌러서 목록에서 고르거나 검색", onclick: function () {
    openFormPicker(self.form, function (fm) { if (fm !== self.form) self.setForm(fm); });
  } }, [this.pic, h("span", { class: "txt" }, [this.pokeName, this.pokeTypes]), h("span", { class: "chg" }, "변경 ▾")]);
  row("포켓몬", this.pokeBtn);
  this.setSel = h("select", { class: "cdl-wide" });
  this.setSel.addEventListener("change", function () { if (!self.suppress && self.setSel.selectedIndex > 0) self.applySet(self.presets[self.setSel.selectedIndex - 1]); });
  row("세트 불러오기", richSetSelect(this.setSel, function (v) { return self.presets[+v]; }, "직접 설정"));
  this.abilSel = h("select");
  this.abilSel.addEventListener("change", function () { self.raise(); });
  var abBtn = h("button", { class: "cdl-btn ghost small", title: "선택한 특성의 게임 내 설명과 해설", onclick: function () {
    var id = self.abilSel.value;
    if (!id) { modal("특성 설명", doc("특성 효과 없음으로 계산합니다.")); return; }
    modal("특성 설명 — " + CalcData.abilityName(id), doc(CalcData.abilityInfo(id)));
  } }, "ⓘ 설명");
  row("특성", h("div", { class: "cdl-inl cdl-abrow" }, [richAbilitySelect(this.abilSel, itemIdSelf, null), abBtn]));
  this.itemSel = h("select", { style: "max-width:150px" });
  opt(this.itemSel, "(없음)", "");
  if (!itemsSorted) itemsSorted = CalcData.items.slice().sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; });
  itemsSorted.forEach(function (it) { opt(self.itemSel, it[1], it[0]); });
  this.itemSel.addEventListener("change", function () { self.itemChanged(); });
  this.itemPic = img(null, "cdl-itempic", "");
  this.megaNote = h("span", { class: "cdl-mega", style: "display:none" }, "메가 · 도구 고정");
  this.unMega = h("button", { class: "cdl-btn ghost small", style: "display:none", title: "메가스톤을 빼고 메가진화 전 모습으로 돌아갑니다", onclick: function () {
    var b = self.form && self.form.isMega ? CalcData.formByKey[self.form.baseKey] : null;
    if (b) self.setForm(b, true);
  } }, "원래 모습으로");
  row("도구", h("div", { class: "cdl-inl" }, [richItemSelect(this.itemSel, itemIdSelf), this.megaNote, this.unMega]));
  this.natSel = h("select");
  NATURES.forEach(function (n, i) { opt(self.natSel, n + (NAT_UP[i] >= 0 ? " (" + STAT[NAT_UP[i]] + "↑ " + STAT[NAT_DOWN[i]] + "↓)" : " (무보정)"), String(i)); });
  this.natSel.selectedIndex = 12;
  this.natWrap = richNatureSelect(this.natSel, function (v) { return v === "" ? -1 : +v; }, null);
  this.natSel.addEventListener("change", function () { self.raise(); });
  row("성격", this.natWrap);
  // ── 능력치 표: 한 줄에 능력치 하나 (SP 칸·막대 / 랭크 −+ / 실수치 막대) ──
  this.spIn = []; this.boostIn = [null]; this.stRows = []; this.spTotal = h("b", { class: "cdl-st-sum" });
  var tbl = h("div", { class: "cdl-st" }, h("div", { class: "cdl-st-h" }, [h("span", null, "능력치"), h("span", null, "SP"), h("span", null, "랭크"), h("span", { title: "Lv.50 · SP·성격·랭크 반영" }, "실수치")]));
  for (var i = 0; i < 6; i++) (function (i) {
    var sp = num(0, 32, 0), spBar = h("i"), val = h("b"), valBar = h("i"), rk;
    self.spIn.push(sp);
    if (i === 0) rk = h("span", { class: "rk na" }, "—");
    else {
      var b = num(-6, 6, 0); self.boostIn.push(b);
      var step = function (d) { return h("button", { type: "button", class: "stp", title: STAT[i] + " 랭크 " + (d > 0 ? "+1" : "−1"), onclick: function () { b.value = Math.max(-6, Math.min(6, clampInt(b, -6, 6, 0) + d)); self.raise(); } }, d > 0 ? "+" : "−"); };
      rk = h("span", { class: "rk" }, [step(-1), b, step(1)]);
    }
    var r = h("div", { class: "cdl-st-r", style: "--c:" + SP_COLOR[i] }, [h("span", { class: "lb" }, [h("i"), STAT[i], h("em")]), h("span", { class: "sp" }, [sp, h("span", { class: "bar" }, spBar)]), rk,
      h("span", { class: "val" }, [val, h("span", { class: "bar" }, valBar)])]);
    self.stRows.push({ el: r, spBar: spBar, val: val, valBar: valBar, nat: r.querySelector(".lb em") });
    tbl.appendChild(r);
  })(i);
  secHead("📊", "능력치 · SP · 랭크", h("span", { class: "cdl-st-sumw" }, ["SP 합계 ", this.spTotal]));
  full(tbl);
  // ── 상태 이상: 칩 · 현재 HP: 막대 + 슬라이더 ──
  this.statusSel = h("select", { class: "cdl-rs-native" });
  STATUS_KO.forEach(function (s, i) { opt(self.statusSel, s, STATUS_ID[i]); });
  opt(self.statusSel, "얼음", "frz");
  this.statusSel.addEventListener("change", function () { self.raise(); });
  this.stChips = h("div", { class: "cdl-stchips" }, Array.prototype.map.call(this.statusSel.options, function (op) {
    var c = ST_CHIP[op.value];
    return h("button", { type: "button", class: "cdl-stc", "data-v": op.value, style: "--c:" + (c ? c[1] : "#5d8f6a"), onclick: function () { selectValue(self.statusSel, op.value); self.raise(); } }, [h("span", null, ST_ICON[op.value] || ""), op.textContent]);
  }));
  this.hpIn = num(1, 100, 100);
  this.hpRange = h("input", { type: "range", min: "1", max: "100", step: "1", value: "100", class: "cdl-hpr", "aria-label": "현재 HP %" });
  this.hpRange.addEventListener("input", function () { self.hpIn.value = self.hpRange.value; self.raise(); });
  secHead("🩺", "상태");
  row("상태 이상", h("div", null, [this.statusSel, this.stChips]));
  row("현재 HP", h("div", { class: "cdl-hprow" }, [this.hpRange, h("label", { class: "pc" }, [this.hpIn, "%"])]));
  var repaint = function () { self.paintState(); };
  watchValue(this.statusSel, repaint); watchValue(this.hpIn, repaint);
  this.boostIn.forEach(function (b) { if (b) watchValue(b, repaint); });
  this.spIn.forEach(function (x) { watchValue(x, repaint); });
  function check(t, ic) { var c = h("input", { type: "checkbox" }); c.addEventListener("change", function () { self.raise(); }); return [c, h("label", { class: "cdl-tog" }, [c, ic ? h("span", null, ic) : null, t])]; }
  if (attacker) {
    this.moveSel = h("select", { class: "cdl-wide" });
    this.moveSel.addEventListener("change", function () { self.raise(); });
    secHead("💥", "기술 · 옵션");
    row("기술", richMoveSelect(this.moveSel, calcMoveInfo, "공격 기술 고르기"));
    this.moveInfo = h("div", { class: "cdl-mvinfo" });
    row("", this.moveInfo);
    var c1 = check("급소", "🎯"), c2 = check("나중에 행동", "🐢"), c3 = check("조건부 2배", "✖2"), c4 = check("도우미", "🤝");
    this.crit = c1[0]; this.last = c2[0]; this.cond2x = c3[0]; this.help = c4[0];
    row("옵션", h("div", { class: "cdl-togs" }, [c1[1], c2[1], c3[1], c4[1]]));
    this.hitsIn = num(0, 10, 0); this.countIn = num(0, 6, 0);
    row("횟수", h("div", { class: "cdl-cnts" }, [h("label", { title: "연속기 맞힌 횟수 · 0이면 기술 기본값" }, [h("span", null, "연속기"), this.hitsIn, h("small", null, "0=자동")]),
      h("label", { title: "라스트리스펙트·분노의주먹 등에 쓰이는 횟수" }, [h("span", null, "쓰러진 아군·맞은 횟수"), this.countIn])]));
  } else {
    var r1 = check("리플렉터", "🟧"), r2 = check("빛의장막", "🟦"), r3 = check("오로라베일", "🌈");
    this.reflect = r1[0]; this.light = r2[0]; this.aurora = r3[0];
    secHead("🧱", "벽");
    row("방어 측 벽", h("div", { class: "cdl-togs" }, [r1[1], r2[1], r3[1]]));
  }
}
function clampInt(input, lo, hi, def) { var v = parseInt(input.value, 10); if (isNaN(v)) v = def; return Math.max(lo, Math.min(hi, v)); }
function selectValue(sel, value) { for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === String(value)) { sel.selectedIndex = i; return true; } return false; }
SidePanel.prototype.raise = function () { if (this.suppress) return; this.updateLabels(); if (this.onChange) this.onChange(); };
SidePanel.prototype.itemChanged = function () {
  if (this.suppress) return;
  // 일반 모습이 자기 메가스톤을 지니면 메가진화한 모습으로 바뀜
  var mega = CalcData.megaFor(this.form, this.itemSel.value);
  if (mega) this.setForm(mega, true); else this.raise();
};
SidePanel.prototype.selectedMove = function () { if (!this.attacker || this.moveSel.selectedIndex < 0) return null; return CalcData.moves[+this.moveSel.value] || null; };
SidePanel.prototype.setForm = function (fm, keep) {
  var self = this;
  var saved = keep && this.form ? this.toSide() : null, savedMove = keep ? this.selectedMove() : null;
  this.suppress = true;
  this.form = fm;
  this.pokeName.textContent = fm.name;
  clear(this.pokeTypes); fm.types.forEach(function (t) { self.pokeTypes.appendChild(typeChip(t)); });
  if (CalcData.hasSprite(fm.spriteId)) { this.pic.src = spriteUrl(fm.spriteId); this.pic.style.visibility = ""; } else this.pic.style.visibility = "hidden";
  clear(this.abilSel);
  fm.abilities.forEach(function (ab) { opt(self.abilSel, CalcData.abilityName(ab), ab); });
  opt(this.abilSel, "(특성 효과 없음)", "");
  this.abilSel.selectedIndex = 0;
  this.presets = [];
  var sp = Data.byId[fm.baseKey];
  if (sp) sp.sets.concat(sp.dSets).forEach(function (m) {
    if (CalcData.formFor(m) === fm && !self.presets.some(function (p) { return p.setKey() === m.setKey() && p.format === m.format; })) self.presets.push(m);
  });
  clear(this.setSel);
  opt(this.setSel, "직접 설정", "");
  this.presets.forEach(function (m, i) { opt(self.setSel, (m.format === "D" ? "더블" : "싱글") + ": " + (m.item.length ? m.item : "도구 없음") + " · " + m.nature + " · " + m.spText() + " · " + m.moves.join("/"), String(i)); });
  if (this.attacker) {
    clear(this.moveSel);
    var setMoves = [];
    this.presets.forEach(function (m) { m.moves.forEach(function (k) { var mv = CalcData.moveByKo[k]; if (mv && setMoves.indexOf(mv) < 0) setMoves.push(mv); }); });
    setMoves.forEach(function (mv) { opt(self.moveSel, "★ " + mv.label, String(mv.idx)); });
    fm.moveIdx.map(function (i) { return CalcData.moves[i]; }).filter(function (x) { return setMoves.indexOf(x) < 0; })
      .sort(function (a, b) { return a.ko < b.ko ? -1 : a.ko > b.ko ? 1 : 0; })
      .forEach(function (mv) { opt(self.moveSel, mv.label, String(mv.idx)); });
    if (this.moveSel.options.length) this.moveSel.selectedIndex = 0;
  }
  this.setSel.selectedIndex = 0;
  if (saved) {
    this.natSel.selectedIndex = saved.nature;
    for (var i = 0; i < 6; i++) { this.spIn[i].value = saved.sp[i]; if (this.boostIn[i]) this.boostIn[i].value = saved.boost[i]; }
    this.statusSel.selectedIndex = Math.max(0, STATUS_ID.indexOf(saved.status));
    this.hpIn.value = saved.hpPct;
    if (savedMove) selectValue(this.moveSel, savedMove.idx);
  }
  this.syncItemLock(saved === null);
  this.suppress = false;
  if (saved === null && this.presets.length) { this.setSel.selectedIndex = 1; this.applySet(this.presets[0]); } else this.raise();
};
// 메가 모습이면 도구를 그 메가스톤으로 고정, 일반 모습이면 다른 포켓몬의 메가스톤을 비움
SidePanel.prototype.syncItemLock = function (newPokemon) {
  var stone = CalcData.stoneFor(this.form);
  if (stone) selectValue(this.itemSel, stone);
  else { var cur = this.itemSel.value; if (cur !== "" && CalcData.stones[cur] && (newPokemon || !this.form || !this.form.isMega)) this.itemSel.selectedIndex = 0; }
  this.itemSel.disabled = !!stone;
  this.megaNote.style.display = stone ? "" : "none";
  this.unMega.style.display = stone ? "" : "none";
  this.updateItemPic();
};
SidePanel.prototype.updateItemPic = function () {
  var id = this.itemSel.value;
  if (id && CalcData.hasIcon(id)) { this.itemPic.src = iconUrl(id); this.itemPic.style.visibility = ""; } else this.itemPic.style.visibility = "hidden";
  var info = CalcData.itemInfo(id);
  this.itemPic.title = info; this.itemSel.title = info;
};
SidePanel.prototype.applySet = function (m) {
  this.suppress = true;
  var fm = CalcData.formFor(m);
  if (fm && fm !== this.form) { this.suppress = false; this.setForm(fm); this.suppress = true; }
  var idx = this.presets.indexOf(m); if (idx >= 0) this.setSel.selectedIndex = idx + 1;
  var nat = NATURES.indexOf(m.nature); if (nat >= 0) this.natSel.selectedIndex = nat;
  for (var i = 0; i < 6; i++) this.spIn[i].value = Math.max(0, Math.min(32, m.sp[i]));
  for (i = 1; i < 6; i++) this.boostIn[i].value = 0;
  var abId = CalcData.abilityByKo[m.activeAbility()]; if (abId) selectValue(this.abilSel, abId);
  var itId = m.item.length ? CalcData.itemByKo[m.item] : null;
  if (itId) selectValue(this.itemSel, itId); else this.itemSel.selectedIndex = 0;
  this.statusSel.selectedIndex = m.item === "화염구슬" ? 1 : m.item === "맹독구슬" ? 3 : 0;
  this.hpIn.value = 100;
  this.syncItemLock(false);
  if (this.attacker) {
    var first = m.moves.map(function (k) { return CalcData.moveByKo[k]; }).filter(Boolean)[0];
    if (first) selectValue(this.moveSel, first.idx);
  }
  this.suppress = false;
  this.raise();
};
SidePanel.prototype.toSide = function () {
  var s = new CalcSide();
  s.form = this.form; s.nature = Math.max(0, this.natSel.selectedIndex); s.hpPct = clampInt(this.hpIn, 1, 100, 100);
  s.status = this.statusSel.value; s.ability = this.abilSel.value; s.item = this.itemSel.value;
  for (var i = 0; i < 6; i++) { s.sp[i] = clampInt(this.spIn[i], 0, 32, 0); s.boost[i] = this.boostIn[i] ? clampInt(this.boostIn[i], -6, 6, 0) : 0; }
  return s;
};
SidePanel.prototype.updateLabels = function () {
  this.updateItemPic();
  var total = 0; for (var i = 0; i < 6; i++) total += clampInt(this.spIn[i], 0, 32, 0);
  this.spTotal.textContent = total + " / " + SP_TOTAL;
  this.spTotal.className = "cdl-st-sum" + (total > SP_TOTAL ? " over" : total === SP_TOTAL ? " full" : "");
  this.spTotal.title = total > SP_TOTAL ? "합계 초과! 실제 배틀에서는 " + SP_TOTAL + "까지" : "SP 합계 (최대 " + SP_TOTAL + ")";
  this.paintState();
  if (!this.form) return;
  if (this.attacker) {
    var mv = this.selectedMove();
    clear(this.moveInfo);
    if (mv) [typeChip(mv.type), h("span", { class: "cls c" + mv.cls }, mv.cls === 2 ? "물리" : "특수"), h("span", null, ["위력 ", h("b", null, mv.power > 0 ? String(mv.power) : "변동")]),
      h("span", null, ["명중 ", h("b", null, mv.acc > 0 ? String(mv.acc) : "-")]), mv.prio !== 0 ? h("span", { class: "hl" }, "우선도 " + (mv.prio > 0 ? "+" : "") + mv.prio) : null,
      mv.spread ? h("span", null, "범위기") : null, mv.maxHits > 1 ? h("span", null, mv.minHits + "~" + mv.maxHits + "회") : null, mv.flags.indexOf("c") >= 0 ? h("span", null, "접촉") : null
    ].forEach(function (x) { if (x) this.moveInfo.appendChild(x); }, this);
  }
};
// 능력치 표·상태 칩·HP 막대 다시 그리기 (값이 코드로 바뀌어도 불림)
SidePanel.prototype.paintState = function () {
  var self = this, s = this.form ? this.toSide() : null, n = s ? s.nature : -1;
  this.stRows.forEach(function (r, i) {
    var sp = clampInt(self.spIn[i], 0, 32, 0), b = i ? clampInt(self.boostIn[i], -6, 6, 0) : 0;
    r.spBar.style.width = Math.round(sp / 32 * 100) + "%";
    var up = n >= 0 && NAT_UP[n] === i && NAT_DOWN[n] !== i, dn = n >= 0 && NAT_DOWN[n] === i && NAT_UP[n] !== i;
    r.el.className = "cdl-st-r" + (up ? " up" : dn ? " dn" : "") + (b > 0 ? " bp" : b < 0 ? " bm" : "");
    r.nat.textContent = up ? "▲" : dn ? "▼" : "";
    if (self.boostIn[i]) self.boostIn[i].setAttribute("data-s", b > 0 ? "p" : b < 0 ? "m" : "");
    var v = s ? (i === 0 ? s.stat(0) : DamageCalc.applyBoost(s.stat(i), s.boost[i])) : 0;
    r.val.textContent = s ? String(v) : "-";
    r.valBar.style.width = Math.min(100, Math.round(v / (i ? 300 : 260) * 100)) + "%";
  });
  var st = this.statusSel.value;
  Array.prototype.forEach.call(this.stChips.children, function (c) { c.classList.toggle("on", c.getAttribute("data-v") === st); });
  var hp = clampInt(this.hpIn, 1, 100, 100);
  if (String(this.hpRange.value) !== String(hp)) this.hpRange.value = hp;
  var col = hp > 50 ? "#3fbf6a" : hp > 20 ? "#f2b632" : "#e2483d";
  this.hpRange.style.accentColor = col;
  this.hpRange.style.background = "linear-gradient(90deg," + col + " " + hp + "%,var(--track,#e6e9ef) " + hp + "%)";
};

function CalcTab() {
  var self = this;
  this.ready = false;
  this.atk = new SidePanel("공격 측", true, function () { self.recalc(); });
  this.def = new SidePanel("방어 측", false, function () { self.recalc(); });
  this.fmtSel = h("select"); opt(this.fmtSel, "싱글", "S"); opt(this.fmtSel, "더블", "D");
  this.weatherSel = h("select"); [["없음", ""], ["쾌청", "sun"], ["비", "rain"], ["모래바람", "sand"], ["설경", "snow"]].forEach(function (x) { opt(self.weatherSel, x[0], x[1]); });
  this.terrainSel = h("select"); [["없음", ""], ["일렉트릭필드", "electric"], ["그래스필드", "grassy"], ["사이코필드", "psychic"], ["미스트필드", "misty"]].forEach(function (x) { opt(self.terrainSel, x[0], x[1]); });
  this.spreadChk = h("input", { type: "checkbox" }); this.spreadChk.checked = true;
  [this.fmtSel, this.weatherSel, this.terrainSel, this.spreadChk].forEach(function (c) { c.addEventListener("change", function () { self.recalc(); }); });
  this.head = h("div", { class: "cdl-result-head" });
  this.hpbar = h("div", { class: "cdl-hpbar" });
  this.detail = h("div");
  this.root = h("div", null, [
    h("p", { class: "cdl-muted cdl-small", style: "margin-bottom:8px" }, "Lv.50 · 챔피언스 SP(1 SP = 능력치 +1) 기준. 포켓몬은 이름을 입력해 고르고, 세트 불러오기로 싱글·더블 샘플 세트를 넣을 수 있습니다. 일반 모습에 자기 메가스톤을 지니게 하면 메가진화한 모습으로 바뀝니다."),
    h("div", { class: "cdl-calc" }, [this.atk.root, this.def.root]),
    h("div", { class: "cdl-field cdl-inl" }, [
      h("label", null, ["배틀 ", this.fmtSel]), h("label", null, ["날씨 ", this.weatherSel]), h("label", null, ["필드 ", this.terrainSel]),
      h("label", null, [this.spreadChk, "범위기 대상 2마리(×0.75)"]),
      h("button", { class: "cdl-btn ghost small", onclick: function () { self.swap(); } }, "공수 교대"),
      h("button", { class: "cdl-btn small", onclick: function () { App.openBattleFromCalc(); } }, "이 설정으로 배틀 시뮬레이터")
    ]),
    h("div", { class: "cdl-result" }, [this.head, this.hpbar, this.detail])
  ]);
}
CalcTab.prototype.open = function (attacker, defender, fmt) {
  this.ready = false;
  this.fmtSel.value = fmt === "D" ? "D" : "S";
  this.atk.setForm((attacker && CalcData.formFor(attacker)) || CalcData.formByKey.garchomp);
  if (attacker) this.atk.applySet(attacker);
  var dm = defender || Explain.metaTop(fmt === "D" ? "D" : "S").filter(function (x) { return !attacker || x.dex !== attacker.dex; })[0];
  this.def.setForm((dm && CalcData.formFor(dm)) || CalcData.forms[0]);
  if (dm) this.def.applySet(dm);
  this.ready = true;
  this.recalc();
};
CalcTab.prototype.field = function () {
  return new CalcField({
    doubles: this.fmtSel.value === "D", spreadTwo: this.spreadChk.checked, weather: this.weatherSel.value, terrain: this.terrainSel.value,
    crit: this.atk.crit.checked, movesLast: this.atk.last.checked, cond2x: this.atk.cond2x.checked, helpingHand: this.atk.help.checked,
    hits: clampInt(this.atk.hitsIn, 0, 10, 0), count: clampInt(this.atk.countIn, 0, 6, 0),
    reflect: this.def.reflect.checked, lightScreen: this.def.light.checked, auroraVeil: this.def.aurora.checked
  });
};
CalcTab.prototype.swap = function () {
  var a = this.atk.toSide(), d = this.def.toSide(), fa = this.atk.form, fd = this.def.form;
  this.ready = false;
  this.atk.setForm(fd); this.def.setForm(fa);
  copyInto(this.def, a); copyInto(this.atk, d);
  this.ready = true;
  this.recalc();
};
function copyInto(p, s) {
  p.natSel.selectedIndex = s.nature;
  for (var i = 0; i < 6; i++) { p.spIn[i].value = s.sp[i]; if (p.boostIn[i]) p.boostIn[i].value = s.boost[i]; }
  selectValue(p.abilSel, s.ability);
  if (selectValue(p.itemSel, s.item)) p.itemChanged();
  p.hpIn.value = s.hpPct;
  p.raise();
}
function pctOf(v, hp) { return (v * 100 / hp).toFixed(1) + "%"; }
CalcTab.prototype.recalc = function () {
  if (!this.ready || !this.atk.form || !this.def.form) return;
  var a = this.atk.toSide(), d = this.def.toSide(), f = this.field(), mv = this.atk.selectedMove();
  var r = DamageCalc.run(a, d, mv, f);
  var who = (mv ? mv.ko : "") + " → " + d.form.name;
  this.head.textContent = r.error !== null ? who + ": " + r.error
    : who + ": " + r.minTotal + " ~ " + r.maxTotal + " 피해 (" + pctOf(r.minTotal, r.maxHp) + " ~ " + pctOf(r.maxTotal, r.maxHp) + ") · " + r.ko;
  clear(this.hpbar);
  if (r.error === null) {
    var hp = r.maxHp, cur = r.curHp;
    var left = Math.max(0, cur - r.maxTotal) / hp * 100, maybe = Math.max(0, cur - r.minTotal) / hp * 100;
    this.hpbar.appendChild(h("i", { style: "width:" + maybe + "%;background:#f0b44c" }));
    this.hpbar.appendChild(h("i", { style: "width:" + left + "%;background:" + (left > 50 ? "#3fae63" : left > 20 ? "#e0b400" : "#d9534f") }));
    this.hpbar.style.display = "";
    this.hpbar.title = "남는 HP: 초록 = 확실히 남음, 주황 = 난수에 따라 남을 수 있음";
  } else this.hpbar.style.display = "none";
  var sb = "공격 측 " + a.form.name + " · " + CalcData.abilityName(a.ability) + " · " + CalcData.itemName(a.item) + " · " + NATURES[a.nature] + " · SP " + a.sp.join("/") + "\n";
  sb += "방어 측 " + d.form.name + " · " + CalcData.abilityName(d.ability) + " · " + CalcData.itemName(d.item) + " · " + NATURES[d.nature] + " · SP " + d.sp.join("/") + " · HP " + r.curHp + "/" + r.maxHp + "\n";
  var sa = a.speed(f), sd = d.speed(f);
  sb += "스피드: " + a.form.name + " " + sa + " vs " + d.form.name + " " + sd + (sa > sd ? " → 공격 측이 먼저" : sa < sd ? " → 방어 측이 먼저" : " → 동속(무작위)") + " (우선도·트릭룸·순풍 제외)\n\n";
  if (r.error === null) {
    r.hitRolls.forEach(function (rolls, i) { sb += (r.hitRolls.length > 1 ? (i + 1) + "타째 " : "난수 16개 ") + rolls.join(", ") + "\n"; });
    if (r.hitRolls.length > 1) sb += "합계 " + r.minTotal + " ~ " + r.maxTotal + "\n";
    sb += "현재 HP 대비: " + pctOf(r.minTotal, r.curHp) + " ~ " + pctOf(r.maxTotal, r.curHp) + " · " + r.ko + "\n\n";
  }
  sb += "[적용된 보정]\n";
  if (!r.notes.length) sb += "  (없음)\n";
  r.notes.forEach(function (n) { sb += "  • " + n + "\n"; });
  sb += "\n※ 9세대 데미지 공식(Showdown 계산기와 같은 반올림)으로 계산합니다. 기술 위력·분류는 본가 9세대 값이며, 챔피언스에서 바뀐 수치가 있으면 다를 수 있습니다. 실수치 = (종족·폼 Lv.50 무투자 수치 + SP) × 성격.";
  clear(this.detail).appendChild(doc(sb));
};

// ───────────── 배틀 시뮬레이터 ─────────────
// 기술을 누르면 데미지 계산기와 같은 공식으로 난수 하나를 골라 실제로 HP를 깎는 화면
var ST_CHIP = { brn: ["화상", "#e2622f"], psn: ["독", "#9141cb"], tox: ["맹독", "#6d2a8f"], par: ["마비", "#c9a400"], slp: ["잠듦", "#7b8794"], frz: ["얼음", "#3aaed8"] };
var ST_MSG = { brn: "화상을 입었다!", psn: "독에 걸렸다!", tox: "맹독에 걸렸다!", par: "마비되어 기술이 나오기 어려워졌다!", slp: "잠들어 버렸다!", frz: "얼어붙었다!" };
// 공격기 추가 효과 (PokeAPI move_meta): id → [상태 이상(par·slp·frz·brn·psn·tox·conf·tri), 확률 %, 풀죽음 확률 %] · 얼음을 녹이는 기술
var BS_SEC = (DATA.build && DATA.build.sec) || {}, BS_THAW = {};
((DATA.build && DATA.build.thaw) || []).forEach(function (id) { BS_THAW[id] = 1; });
var SEC_KO = { par: "마비", slp: "잠듦", frz: "얼음", brn: "화상", psn: "독", tox: "맹독", conf: "혼란", tri: "마비·화상·얼음 중 하나", dire: "독·마비·잠듦 중 하나" };
function statDelta(d) { return (d > 0 ? "+" : "−") + Math.abs(d); }
function secText(id) {
  var e = BS_SEC[id]; if (!e) return "";
  var t = [];
  if (e[0]) t.push(e[1] + "% 확률로 " + SEC_KO[e[0]]);
  if (e[2]) t.push(e[2] + "% 확률로 풀죽음");
  if (e[4]) {
    var ks = Object.keys(e[4]), same = ks.every(function (k) { return e[4][k] === e[4][ks[0]]; });
    var ch = same ? ks.map(function (k) { return STAT[k]; }).join("·") + " " + statDelta(e[4][ks[0]]) : ks.map(function (k) { return STAT[k] + " " + statDelta(e[4][k]); }).join(" ");
    t.push((e[3] >= 100 ? "" : e[3] + "% 확률로 ") + (e[5] === "t" ? "상대 " : "자신 ") + ch);
  }
  return t.join(" · ");
}
var WEATHER_KO = { sun: "쾌청", rain: "비", sand: "모래바람", snow: "설경" };
var TERRAIN_KO = { electric: "일렉트릭필드", grassy: "그래스필드", psychic: "사이코필드", misty: "미스트필드" };
// 변화기: 자기 랭크 / 상대 랭크 / 회복 비율(-1 = 날씨에 따라) / 상태 이상 [상태, 안 걸리는 타입]
var BS_SELF = { "칼춤": { 1: 2 }, "나쁜음모": { 3: 2 }, "용의춤": { 1: 1, 5: 1 }, "껍질깨기": { 1: 2, 3: 2, 5: 2, 2: -1, 4: -1 }, "명상": { 3: 1, 4: 1 }, "벌크업": { 1: 1, 2: 1 },
  "철벽": { 2: 2 }, "코스믹파워": { 2: 1, 4: 1 }, "나비춤": { 3: 1, 4: 1, 5: 1 }, "코튼가드": { 2: 3 }, "녹기": { 2: 2 }, "비축하기": { 2: 1, 4: 1 }, "똬리틀기": { 1: 1, 2: 1 },
  "망각술": { 4: 2 }, "배수의진": { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, "고속이동": { 5: 2 } };
var BS_FOE = { "금속음": { 4: -2 }, "싫은소리": { 2: -2 }, "애교부리기": { 1: -2 }, "깃털댄스": { 1: -2 }, "막말내뱉기": { 1: -1, 3: -1 }, "실뿜기": { 5: -2 }, "눈물그렁그렁": { 1: -1, 3: -1 }, "뽐내기": { 1: 2 } };
var BS_HEAL = { "날개쉬기": 0.5, "HP회복": 0.5, "게으름피우기": 0.5, "우유마시기": 0.5, "알낳기": 0.5, "회생의기도": 0.25, "생명의물방울": 0.25, "광합성": -1, "달빛": -1, "아침햇살": -1 };
var BS_AIL = { "도깨비불": ["brn", [1]], "전기자석파": ["par", [3, 8]], "맹독": ["tox", [7, 16]], "독가루": ["psn", [7, 16, 4]], "수면가루": ["slp", [4]], "버섯포자": ["slp", [4]],
  "최면술": ["slp", []], "저리가루": ["par", [4, 3]], "독실": ["psn", [7, 16]], "뱀눈초리": ["par", [3]] };
var BS_WALL = { "리플렉터": ["reflect", "리플렉터 (물리 피해 감소)"], "빛의장막": ["light", "빛의장막 (특수 피해 감소)"], "오로라베일": ["aurora", "오로라베일 (물리·특수 피해 감소)"] };
var BS_WEATHER = { "비바라기": "rain", "쾌청": "sun", "모래바람": "sand", "설경": "snow" };
var BS_TERRAIN = { "일렉트릭필드": "electric", "그래스필드": "grassy", "사이코필드": "psychic", "미스트필드": "misty" };
var BS_PROTECT = ["방어", "판별", "킹실드", "니들가드", "토치카", "블로킹", "실크트랩", "와이드가드"];
// 공격기 후속 효과: 반동(피해의 1/n) / 자기 HP 절반 / 흡수 비율 / 사용 후 자기 랭크
var BS_RECOIL = { bravebird: 3, flareblitz: 3, woodhammer: 3, doubleedge: 3, wavecrash: 3, volttackle: 3, headsmash: 2, lightofruin: 2, wildcharge: 4, takedown: 4, submission: 4, headcharge: 4 };
var BS_HPCOST = { mindblown: 1, steelbeam: 1, chloroblast: 1 };
var BS_DRAIN = { gigadrain: 0.5, drainpunch: 0.5, hornleech: 0.5, leechlife: 0.5, paraboliccharge: 0.5, bitterblade: 0.5, absorb: 0.5, megadrain: 0.5, drainingkiss: 0.75, oblivionwing: 0.75 };
var BS_AFTER = { dracometeor: { 3: -2 }, overheat: { 3: -2 }, leafstorm: { 3: -2 }, fleurcannon: { 3: -2 }, psychoboost: { 3: -2 }, makeitrain: { 3: -2 },
  closecombat: { 2: -1, 4: -1 }, headlongrush: { 2: -1, 4: -1 }, armorcannon: { 2: -1, 4: -1 }, superpower: { 1: -1, 2: -1 }, hammerarm: { 5: -1 }, icehammer: { 5: -1 },
  vcreate: { 2: -1, 4: -1, 5: -1 }, spinout: { 5: -2 }, flamecharge: { 5: 1 }, aquastep: { 5: 1 }, trailblaze: { 5: 1 }, rapidspin: { 5: 1 }, esperwing: { 5: 1 },
  poweruppunch: { 1: 1 }, torchsong: { 3: 1 }, scaleshot: { 2: -1, 5: 1 } };
// 턴 처리: 변화기 명중률 / 상태 이상 면역 / 등장 특성 / 지속 턴
var BS_ACC = { "최면술": 60, "도깨비불": 85, "전기자석파": 90, "맹독": 90, "수면가루": 75, "독가루": 75, "저리가루": 75, "씨뿌리기": 90 };
var BS_POWDER = ["수면가루", "버섯포자", "독가루", "저리가루"];
var ST_IMM_AB = { slp: ["insomnia", "vitalspirit", "sweetveil"], par: ["limber"], brn: ["waterveil", "waterbubble", "thermalexchange"], psn: ["immunity", "pastelveil"], tox: ["immunity", "pastelveil"], frz: ["magmaarmor"] };
var ST_IMM_TYPE = { brn: [1], par: [3], psn: [7, 16], tox: [7, 16], slp: [], frz: [5] };
var BS_DOUBLES = ["도우미", "분노가루", "날따름", "동료만들기", "데코레이션", "지휘", "사이드체인지", "당신먼저", "치유파동"];
var BS_HAZARD = ["스텔스록", "압정뿌리기", "독압정", "끈적끈적네트"];
var BS_PIVOT = { uturn: 1, voltswitch: 1, flipturn: 1 };
var BS_SELFKO = { explosion: 1, selfdestruct: 1, mistyexplosion: 1 };
var BS_RECHARGE = { hyperbeam: 1, gigaimpact: 1, blastburn: 1, hydrocannon: 1, frenzyplant: 1, rockwrecker: 1, roaroftime: 1, prismaticlaser: 1, eternabeam: 1, meteorassault: 1 };
var WEATHER_ABIL = { drought: "sun", drizzle: "rain", sandstream: "sand", snowwarning: "snow" };
var TERRAIN_ABIL = { electricsurge: "electric", grassysurge: "grassy", psychicsurge: "psychic", mistysurge: "misty" };
var WEATHER_ROCK = { sun: "heatrock", rain: "damprock", sand: "smoothrock", snow: "icyrock" };
var WEATHER_END = { sun: "햇살이 약해졌다!", rain: "비가 그쳤다!", sand: "모래바람이 가라앉았다!", snow: "눈이 그쳤다!" };
var NO_INTIM = ["innerfocus", "oblivious", "owntempo", "scrappy", "clearbody", "whitesmoke", "fullmetalbody", "hypercutter", "mirrorarmor"];
var NO_DROP = ["clearbody", "whitesmoke", "fullmetalbody", "mirrorarmor"];
var WALL_KO = { reflect: "리플렉터", light: "빛의장막", aurora: "오로라베일" };
var bsMoveType = null;
function statusMoveType(ko) {
  if (!bsMoveType) {
    bsMoveType = {};
    ["S", "D"].forEach(function (f) { var u = DATA.use[f]; for (var id in u) (u[id].mv || []).forEach(function (x) { if (!(x[0] in bsMoveType)) bsMoveType[x[0]] = x[2]; }); });
  }
  var t = bsMoveType[ko]; return typeof t === "number" && t >= 0 && t < 18 ? t : 0;
}
function describeStatusMove(ko) {
  var p = function (map) { return Object.keys(map).map(function (i) { return STAT[i] + (map[i] > 0 ? "+" : "") + map[i]; }).join(" "); };
  if (BS_SELF[ko]) return "자신 " + p(BS_SELF[ko]);
  if (BS_FOE[ko]) return "상대 " + p(BS_FOE[ko]);
  if (ko in BS_HEAL) return BS_HEAL[ko] < 0 ? "HP 회복 (날씨에 따라 1/4~2/3)" : "HP " + Math.round(BS_HEAL[ko] * 100) + "% 회복";
  if (BS_AIL[ko]) return "상대를 " + ST_CHIP[BS_AIL[ko][0]][0] + " 상태로" + (ko === "독실" ? " · 스피드-2" : "");
  if (BS_WALL[ko]) return "자기 쪽에 " + BS_WALL[ko][1] + " · 5턴";
  if (BS_WEATHER[ko]) return "날씨를 " + jo(WEATHER_KO[BS_WEATHER[ko]], "으로/로") + " · 5턴";
  if (BS_TERRAIN[ko]) return "필드를 " + jo(TERRAIN_KO[BS_TERRAIN[ko]], "으로/로") + " · 5턴";
  if (BS_PROTECT.indexOf(ko) >= 0) return ko === "와이드가드" ? "이번 턴 상대 범위기를 막음" : "이번 턴 공격을 막음 · 연속으로 쓰면 실패하기 쉬움";
  if (BS_DOUBLES.indexOf(ko) >= 0) return "더블에서 같은 편을 돕는 기술 (1:1에서는 효과 없음)";
  var etc = { "잠자기": "HP 전부 회복 + 2턴 잠듦", "트릭룸": "느린 쪽이 먼저 · 5턴 (켜져 있으면 끔)", "순풍": "자기 쪽 스피드 2배 · 4턴", "흑안개": "양쪽 랭크 초기화", "아픔나누기": "두 마리 HP를 평균으로",
    "힘흡수": "상대 공격 실수치만큼 회복 · 상대 공격-1", "버티기": "이번 턴 공격을 HP 1로 버팀",
    "하품": "다음 턴이 끝날 때 상대가 잠듦", "씨뿌리기": "매 턴 끝에 상대 HP 1/8을 빼앗음", "도발": "3턴 동안 상대가 변화 기술을 못 씀", "앙코르": "3턴 동안 상대가 마지막 기술만 씀",
    "트릭": "서로 도구 바꾸기", "울부짖기": "상대를 강제로 교체 (파티 배틀)", "추억의선물": "자신은 쓰러지고 상대 공격·특공-2", "치유소원": "자신은 쓰러지고 다음 포켓몬을 완전 회복",
    "길동무": "다음 행동 전에 쓰러지면 상대도 쓰러짐", "멸망의노래": "3턴 뒤 양쪽 모두 쓰러짐 (교체하면 풀림)", "저주": "고스트: HP 절반으로 상대를 저주 / 그 외: 공격·방어+1 스피드-1",
    "희망사항": "다음 턴 끝에 HP 절반 회복", "대타출동": "HP 1/4로 대타를 만듦", "꼬리자르기": "HP 절반으로 대타를 남기고 교체", "배턴터치": "랭크·대타를 넘기고 교체",
    "썰렁개그": "설경으로 바꾸고 교체", "소울비트": "HP 1/3을 깎고 모든 능력+1", "정리정돈": "공격·스피드+1 · 깔린 함정과 대타 제거", "자기암시": "상대 랭크 변화를 복사", "뒤집어엎기": "상대 랭크 변화를 반대로",
    "스텔스록": "상대 쪽에 바위 (교체해 들어올 때 상성만큼 피해)", "압정뿌리기": "상대 쪽에 압정 (들어올 때 피해 · 3겹까지)", "독압정": "상대 쪽에 독압정 (들어올 때 독 · 2겹이면 맹독)", "끈적끈적네트": "상대 쪽에 네트 (들어올 때 스피드-1)" };
  return etc[ko] || "효과는 계산하지 않음";
}

// 한쪽 진영 상태(함정·소원·순풍·벽 남은 턴) / 나와 있는 포켓몬의 일시 상태(교체하면 사라짐)
function newFx() { return { rocks: false, spikes: 0, tspikes: 0, web: false, wish: null, healWish: false, tw: 0, walls: { reflect: 0, light: 0, aurora: 0 } }; }
var BS_VOL = ["conf", "protect", "protN", "endure", "lock", "enc", "taunt", "flinch", "yawn", "seed", "sub", "perish", "curse", "toxN", "out", "lastK", "lastKo", "dbond", "pivot", "recharge", "flash"];
function clearVol(S) {
  S.conf = 0; S.protect = ""; S.protN = 0; S.endure = false; S.lock = -1; S.enc = null; S.taunt = 0; S.flinch = false; S.yawn = 0; S.seed = false; S.sub = 0;
  S.perish = 0; S.curse = false; S.toxN = 0; S.out = 0; S.lastK = -1; S.lastKo = ""; S.dbond = false; S.pivot = null; S.recharge = false; S.flash = false;
}
function BattleTab() {
  var self = this;
  this.ready = false; this.busy = false;
  var stage = this.stage = h("div", { class: "cdl-stage" });
  stage.appendChild(h("div", { class: "cdl-ground" }));
  this.tags = stage.appendChild(h("div", { class: "cdl-btags" }));
  this.overEl = h("div", { class: "cdl-bover" }); this.peek = false; this.pendingSel = null; this.followT = false;
  this.msg = h("div", { class: "cdl-msgbox" });
  function makeSide(i) {
    var S = { i: i, hp: 0, max: 0, form: null, setIdx: -1, lastPct: 100, disguise: false, lostItem: null, sleepN: null, fx: newFx() };
    clearVol(S);
    S.panel = new SidePanel(i === 0 ? "내 포켓몬 세팅" : "상대 포켓몬 세팅", false, function () { self.onPanel(S); });
    S.moveSels = [];
    var mrow = h("div", { class: "cdl-inl cdl-mvsel" });
    for (var k = 0; k < 4; k++) { var sel = h("select"); sel.addEventListener("change", function () { self.render(); }); S.moveSels.push(sel); mrow.appendChild(richMoveSelect(sel, calcMoveInfo, (k + 1) + "번째 기술")); }
    var grid = S.panel.root.querySelector(".cdl-f");
    grid.appendChild(h("div", { class: "cdl-f-sec cdl-f-full" }, [h("span", null, "💥"), "기술"]));
    grid.appendChild(h("label", null, "기술 4개")); grid.appendChild(mrow);
    var side = i === 0 ? "me" : "foe";
    stage.appendChild(h("div", { class: "cdl-plat " + side }));
    S.pic = h("img", { class: "cdl-bspr", alt: "", referrerpolicy: "no-referrer" });
    S.mon = stage.appendChild(h("div", { class: "cdl-bmon " + side }, S.pic));
    S.pop = S.mon.appendChild(h("span", { class: "cdl-pop" }));
    S.nameEl = h("b", { class: "nm" }); S.stEl = h("span", { class: "cdl-bst" }); S.itemEl = img(null, "cdl-bitem", "");
    S.fill = h("i", { class: "fill" }); S.lossB = h("i", { class: "maybe" }); S.lossA = h("i", { class: "loss" });
    S.hpText = h("div", { class: "cdl-bhpt" }); S.boostEl = h("div", { class: "cdl-bboost" });
    stage.appendChild(h("div", { class: "cdl-bbox " + side }, [
      h("div", { class: "cdl-bname" }, [S.nameEl, S.stEl, S.itemEl, h("span", { class: "cdl-blv" }, "Lv.50")]),
      h("div", { class: "cdl-bhp" }, [h("span", null, "HP"), h("div", { class: "cdl-bbar" }, [S.fill, S.lossB, S.lossA])]),
      S.hpText, S.boostEl]));
    S.moveHead = h("div", { class: "cdl-bmhead" });
    S.moveBox = h("div", { class: "cdl-moves" });
    S.team = []; S.active = 0; S.deck = null;
    S.teamEl = h("div", { class: "cdl-bteam " + side });
    return S;
  }
  this.sides = [makeSide(0), makeSide(1)];
  stage.appendChild(this.overEl);
  function sel(pairs) { var s = h("select"); pairs.forEach(function (x) { opt(s, x[0], x[1]); }); s.addEventListener("change", function () { self.render(); }); return s; }
  function chk(on) { var c = h("input", { type: "checkbox" }); c.checked = !!on; c.addEventListener("change", function () { self.render(); }); return c; }
  this.fmtSel = sel([["싱글", "S"], ["더블", "D"]]);
  this.weatherSel = sel([["없음", ""], ["쾌청", "sun"], ["비", "rain"], ["모래바람", "sand"], ["설경", "snow"]]);
  this.terrainSel = sel([["없음", ""], ["일렉트릭필드", "electric"], ["그래스필드", "grassy"], ["사이코필드", "psychic"], ["미스트필드", "misty"]]);
  this.rollSel = sel([["난수 무작위", "rand"], ["최저 난수", "min"], ["최고 난수", "max"]]);
  this.critChk = chk(false); this.accChk = chk(false); this.spreadChk = chk(true); this.trChk = chk(false);
  this.twChk = [chk(false), chk(false)];
  this.turn = 1; this.acted = [false, false]; this.tm = { w: null, t: null, tr: 0 }; this.seq = false; this.resumeFn = null;
  this.botSel = sel([["직접 조작", ""], ["봇 · 하", "1"], ["봇 · 중", "2"], ["봇 · 상", "3"]]);
  this.botSel.value = "2";
  this.botSel.addEventListener("change", function () {
    if (!self.botLevel()) { self.pendingSel = null; self.render(); return; }
    if (self.seq) return;
    if (self.sides[1].hp <= 0) self.botFollow();
    else if (self.acted[0] && !self.acted[1]) self.playTurn({ skip: true });
  });
  this.speedLine = h("div", { class: "cdl-bspeed" });
  this.log = h("div", { class: "cdl-log" });
  var A = this.sides[0], B = this.sides[1];
  this.root = h("div", null, [
    h("details", { class: "cdl-help", style: "margin:0 0 8px" }, [h("summary", null, "ⓘ 배틀 시뮬레이터 사용법"), h("ul", { class: "cdl-help-ul" }, ["🎯 파티 배틀: 6마리 중 싱글 3마리(더블 4마리)를 먼저 고릅니다. 봇도 몰래 고릅니다.", "🤖 상대 조작을 봇(하·중·상)으로 두면 내가 고르는 순간 봇도 동시에 고르고, 교체 → 우선도 → 스피드(트릭룸이면 반대) 순서로 진행됩니다. 봇 상은 속도·상성을 따져 변화기와 교체까지 씁니다. '직접 조작'이면 양쪽을 내가 누릅니다.", "💎 메가스톤을 지닌 포켓몬은 메가진화 전 모습으로 나옵니다. 기술 위 💎 버튼을 켜고 기술을 고르면 그 턴 처음에 메가진화합니다(한 배틀에 1마리, 봇도 함).", "⚔️ 기술 버튼을 누르면 실제로 HP를 깎습니다. 피해는 데미지 계산기와 같은 공식(Lv.50 · 챔피언스 SP)에 16단계 난수 중 하나이고, 빗나감·급소·마비도 확률로 일어납니다.", "⏱ 양쪽이 한 번씩 행동하면 턴이 끝나고 화상·독·먹다남은음식·모래바람·씨뿌리기와 날씨·필드·벽·순풍의 남은 턴이 처리됩니다. 한쪽만 계속 쓰려면 ⏭ 턴 넘기기.", "👆 버튼에 마우스를 올리면(휴대폰은 길게 누르면) 상대 HP 바에 깎일 범위가 보입니다.", "🛠 포켓몬·세트·도구·성격·SP·랭크·상태는 맨 아래 세팅에서 바꿉니다."].map(function (t) { return h("li", null, t); }))]),
    h("div", { class: "cdl-bdeckbar" }, [
      h("button", { class: "cdl-btn small cdl-dice", type: "button", onclick: function () { self.randomTeam(B); } }, "🎲 상대 파티 랜덤"),
      h("button", { class: "cdl-btn small cdl-best", type: "button", onclick: function () { self.randomTeam(B, true); } }, "🏆 상대를 최강 파티로"),
      h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { self.randomTeam(A); } }, "🎲 내 파티 랜덤"),
      h("button", { class: "cdl-btn small cdl-savedbtn", type: "button", onclick: function () { self.pickSaved(); } }, "⭐ 저장한 파티 불러오기"),
      h("button", { class: "cdl-btn small ghost", type: "button", onclick: function () { self.openDeck(null, null); } }, "🎲 둘 다 랜덤 파티로 새 배틀"),
      h("span", { class: "cdl-muted cdl-small" }, "파티는 6마리 등록 · ★ = 추천 선출 · 팀 아이콘을 누르면 교체")
    ]),
    h("div", { class: "cdl-bwrap" }, [stage, this.msg]),
    h("div", { class: "cdl-bpanels" }, [h("div", { class: "cdl-bmp me" }, [A.teamEl, A.moveHead, A.moveBox]), h("div", { class: "cdl-bmp foe" }, [B.teamEl, B.moveHead, B.moveBox])]),
    this.speedLine,
    h("div", { class: "cdl-field cdl-inl" }, [
      h("label", { class: "cdl-botsel" }, ["상대 조작 ", this.botSel]), h("label", null, ["배틀 ", this.fmtSel]), h("label", null, ["날씨 ", this.weatherSel]), h("label", null, ["필드 ", this.terrainSel]), h("label", null, ["피해 ", this.rollSel]),
      h("label", null, [this.critChk, "급소"]), h("label", null, [this.accChk, "확률 판정(빗나감·마비·잠듦 턴·추가 효과)"]), h("label", null, [this.trChk, "트릭룸"]),
      h("label", null, [this.twChk[0], "내 순풍"]), h("label", null, [this.twChk[1], "상대 순풍"]), h("label", null, [this.spreadChk, "범위기 대상 2마리(더블)"]),
      this.skipBtn = h("button", { class: "cdl-btn small", type: "button", onclick: function () { self.clickSkip(); } }, "⏭ 턴 넘기기"),
      h("button", { class: "cdl-btn green small", onclick: function () { self.reset(); } }, "HP·상태 초기화"),
      h("button", { class: "cdl-btn ghost small", onclick: function () { self.swap(); } }, "자리 바꾸기")
    ]),
    h("div", { class: "cdl-boxtitle", style: "margin-top:10px" }, "배틀 기록 (최신이 위)"), this.log,
    h("div", { class: "cdl-boxtitle", style: "margin-top:12px" }, "세팅 — 세트 불러오기로 싱글·더블 샘플 세트를 넣을 수 있습니다"),
    h("div", { class: "cdl-calc" }, [A.panel.root, B.panel.root])
  ]);
}
// 메가스톤을 지닌 포켓몬은 메가진화 전 모습으로 나오고, 배틀 중 💎 메가진화 버튼으로 (한 파티에 1번) 메가진화
function megaBase(m) { var mf = m && CalcData.formFor(m); return mf && mf.isMega ? CalcData.formByKey[mf.baseKey] || null : null; }
function startForm(m) { return megaBase(m) || CalcData.formFor(m); }
function startName(m) { var f = startForm(m); return f ? f.name : m.name; }
BattleTab.prototype.toBase = function (S, m) {
  var mf = S.panel.form, bf = megaBase(m);
  S.mega = null; S.megaOn = false;
  if (!bf || !mf.isMega) return;
  var g = { form: mf, base: bf, stone: CalcData.stoneFor(mf), ability: S.panel.abilSel.value };
  var keep = S.moveSels.map(function (x) { return x.value; });
  S.panel.setForm(bf, true);
  S.form = S.panel.form; this.fillMoves(S);
  keep.forEach(function (v, k) { if (!selectValue(S.moveSels[k], v)) S.moveSels[k].selectedIndex = 0; });
  S.setIdx = S.panel.setSel.selectedIndex;
  S.mega = g;
};
BattleTab.prototype.canMega = function (S) { return !!(S.mega && S.mega.base === S.form && !S.fx.megaDone && S.hp > 0); };
BattleTab.prototype.megaEvolve = function (S, msgs) {
  var g = S.mega;
  if (!this.canMega(S)) return false;
  var o = this.snap(S), was = this.label(S), r = this.ready;
  o.form = g.form; o.side.ability = g.ability; o.side.item = g.stone; o.mega = null;
  this.ready = false; this.restore(S, o); this.ready = r;
  S.fx.megaDone = true; S.megaOn = false;
  if (S.team[S.active]) S.team[S.active].evolved = true;
  msgs.push(was + "의 " + jo(CalcData.itemName(g.stone), "과/와") + " 메가링이 반응했다! " + jo(was, "은/는") + " " + jo(S.form.name, "으로/로") + " 메가진화했다!");
  this.entryAbility(S, msgs);
  return true;
};
BattleTab.prototype.doMega = function (S) {
  var self = this, msgs = [];
  if (!this.megaEvolve(S, msgs)) return false;
  this.say(msgs);
  this.anim(S.mon, "buff");
  this.sides.forEach(function (X) { self.syncHp(X); });
  this.render();
  return true;
};
BattleTab.prototype.label = function (S) { return (S.i === 0 ? "" : "상대 ") + S.form.name; };
BattleTab.prototype.fillMoves = function (S) {
  var fm = S.form, keep = S.moveSels.map(function (s) { return s.value; }), setKo = [];
  S.panel.presets.forEach(function (m) { m.moves.forEach(function (k) { if (setKo.indexOf(k) < 0) setKo.push(k); }); });
  var mem = S.team && S.team[S.active];
  if (mem && mem.m) mem.m.moves.forEach(function (k) { if (setKo.indexOf(k) < 0) setKo.push(k); });
  var setMv = setKo.map(function (k) { return CalcData.moveByKo[k]; }).filter(Boolean);
  var rest = fm.moveIdx.map(function (i) { return CalcData.moves[i]; }).filter(function (x) { return setMv.indexOf(x) < 0; })
    .sort(function (a, b) { return a.ko < b.ko ? -1 : a.ko > b.ko ? 1 : 0; });
  S.moveSels.forEach(function (sel, k) {
    clear(sel); opt(sel, "(없음)", "");
    setKo.forEach(function (ko) { var mv = CalcData.moveByKo[ko]; if (mv) opt(sel, "★ " + mv.label, "m:" + mv.idx); else opt(sel, "★ " + ko + " [변화]", "s:" + ko); });
    rest.forEach(function (mv) { opt(sel, mv.label, "m:" + mv.idx); });
    if (!selectValue(sel, keep[k])) sel.selectedIndex = 0;
  });
};
BattleTab.prototype.setMoves = function (S, kos) {
  S.moveSels.forEach(function (sel, k) {
    var ko = kos[k], mv = ko ? CalcData.moveByKo[ko] : null;
    if (!ko || !selectValue(sel, mv ? "m:" + mv.idx : "s:" + ko)) sel.selectedIndex = 0;
  });
};
BattleTab.prototype.getMove = function (S, k) {
  var v = S.moveSels[k].value;
  if (!v) return null;
  if (v.charAt(0) === "m") { var mv = CalcData.moves[+v.slice(2)]; return mv ? { mv: mv, ko: mv.ko } : null; }
  return { ko: v.slice(2) };
};
BattleTab.prototype.initSide = function (S, kos) {
  S.form = S.panel.form; this.fillMoves(S);
  var si = S.panel.setSel.selectedIndex;
  if (kos) this.setMoves(S, kos);
  else if (si > 0) this.setMoves(S, S.panel.presets[si - 1].moves);
  else S.moveSels.forEach(function (sel, k) { sel.selectedIndex = Math.min(k + 1, sel.options.length - 1); });
  S.setIdx = si;
  S.max = S.panel.toSide().maxHp(); S.lastPct = clampInt(S.panel.hpIn, 1, 100, 100);
  S.hp = S.lastPct >= 100 ? S.max : Math.max(1, Math.floor(S.max * S.lastPct / 100));
  clearVol(S); S.disguise = false; S.lostItem = null; S.sleepN = null; S.mega = null; S.megaOn = false;
};
BattleTab.prototype.onPanel = function (S) {
  if (!this.ready) return;
  var fm = S.panel.form;
  if (fm !== S.form) {
    if (S.form && fm.baseKey === S.form.baseKey) { var ratio = S.max ? S.hp / S.max : 1; S.form = fm; this.fillMoves(S); S.max = S.panel.toSide().maxHp(); S.hp = Math.round(ratio * S.max); }
    else { this.initSide(S, null); this.say([S.i === 0 ? "가랏! " + S.form.name + "!" : "상대가 " + jo(S.form.name, "을/를") + " 내보냈다!"]); }
  }
  var si = S.panel.setSel.selectedIndex;
  if (si > 0 && si !== S.setIdx) this.setMoves(S, S.panel.presets[si - 1].moves);
  S.setIdx = si;
  var max = S.panel.toSide().maxHp();
  if (max !== S.max) { S.hp = Math.min(max, Math.round(S.hp / S.max * max)); S.max = max; }
  var pct = clampInt(S.panel.hpIn, 1, 100, 100);
  if (pct !== S.lastPct) { S.lastPct = pct; S.hp = pct >= 100 ? max : Math.max(1, Math.floor(max * pct / 100)); }
  this.render();
};
// 계산기 측: 남은 HP를 정확한 수치로 넘김
BattleTab.prototype.calcSide = function (S, pre) {
  var s = S.panel.toSide(), max = s.maxHp(), cur = Math.max(1, Math.min(max, S.hp));
  if (pre && S.megaOn && this.canMega(S)) { s.form = S.mega.form; s.ability = S.mega.ability; s.item = S.mega.stone; }
  s.hpPct = cur >= max ? 100 : Math.max(1, Math.floor(cur * 100 / max));
  s.curHp = function () { return cur; }; s.flash = !!S.flash;
  return s;
};
// 대타를 무시하고 맞히는 특성
function subPass(ab) { return ab === "infiltrator" || ab === "stalwart"; }
BattleTab.prototype.field = function (T) {
  return new CalcField({
    doubles: this.fmtSel.value === "D", spreadTwo: this.spreadChk.checked, weather: this.weatherSel.value, terrain: this.terrainSel.value, crit: this.critChk.checked,
    reflect: !!T && T.panel.reflect.checked, lightScreen: !!T && T.panel.light.checked, auroraVeil: !!T && T.panel.aurora.checked
  });
};
BattleTab.prototype.speed = function (S) { return this.calcSide(S, true).speed(this.field(null)) * (this.twChk[S.i].checked ? 2 : 1); };
BattleTab.prototype.syncHp = function (S) {
  var p = S.hp >= S.max ? 100 : Math.max(1, Math.ceil(S.hp * 100 / S.max));
  S.panel.hpIn.value = p; S.lastPct = p; S.panel.updateLabels();
};
BattleTab.prototype.open = function (a, d, fmt) {
  var self = this, f = fmt === "D" ? "D" : "S", top = Explain.metaTop(f);
  var am = a || top.filter(function (x) { return !d || x.dex !== d.dex; })[0];
  var dm = d || top.filter(function (x) { return x.dex !== am.dex; })[0];
  this.ready = false;
  this.fmtSel.value = f; this.weatherSel.value = ""; this.terrainSel.value = ""; this.trChk.checked = false; this.twChk[0].checked = this.twChk[1].checked = false;
  [[this.sides[0], am], [this.sides[1], dm]].forEach(function (p) {
    var S = p[0], m = p[1];
    S.panel.setForm(CalcData.formFor(m) || CalcData.formByKey.garchomp); S.panel.applySet(m);
    S.panel.reflect.checked = S.panel.light.checked = S.panel.aurora.checked = false;
    S.team = [{ m: m, snap: null, pick: false }]; S.active = 0; S.deck = null;
    self.initSide(S, m.moves); self.toBase(S, m);
  });
  this.freshBattle(); this.pendingSel = null;
  this.ready = true;
  clear(this.log);
  var msgs = ["배틀 시작! 상대 " + this.sides[1].form.name + " vs " + this.sides[0].form.name + " — 기술을 골라 주세요."];
  this.enterBoth(msgs);
  this.say(msgs);
  this.sides.forEach(function (X) { self.syncHp(X); });
  this.render();
};
// 데미지 계산기의 현재 설정을 그대로 가져옴
BattleTab.prototype.openFrom = function (c) {
  var self = this;
  this.ready = false;
  this.fmtSel.value = c.fmtSel.value; this.weatherSel.value = c.weatherSel.value; this.terrainSel.value = c.terrainSel.value;
  this.spreadChk.checked = c.spreadChk.checked; this.critChk.checked = c.atk.crit.checked;
  this.trChk.checked = false; this.twChk[0].checked = this.twChk[1].checked = false;
  [[this.sides[0], c.atk], [this.sides[1], c.def]].forEach(function (p) {
    var S = p[0], P = p[1], s = P.toSide();
    S.panel.setForm(P.form); copyInto(S.panel, s); selectValue(S.panel.statusSel, s.status);
    S.panel.setSel.selectedIndex = Math.min(P.setSel.selectedIndex, S.panel.setSel.options.length - 1);
    S.panel.reflect.checked = !!(P.reflect && P.reflect.checked); S.panel.light.checked = !!(P.light && P.light.checked); S.panel.aurora.checked = !!(P.aurora && P.aurora.checked);
    self.initSide(S, null);
    S.team = [{ m: null, snap: null, pick: false }]; S.active = 0; S.deck = null;
  });
  this.freshBattle(); this.pendingSel = null;
  var mv = c.atk.selectedMove(), A = this.sides[0];
  if (mv && !A.moveSels.some(function (s) { return s.value === "m:" + mv.idx; })) {
    var slot = A.moveSels.filter(function (s) { return !s.value; })[0] || A.moveSels[3];
    selectValue(slot, "m:" + mv.idx);
  }
  this.ready = true;
  clear(this.log);
  this.say(["데미지 계산기 설정으로 시작합니다. " + A.form.name + " vs 상대 " + this.sides[1].form.name]);
  this.render();
};
BattleTab.prototype.reset = function () {
  var self = this;
  if (this.busy) return;
  this.sides.forEach(function (S) {
    if (S.lostItem != null) { if (!selectValue(S.panel.itemSel, S.lostItem)) S.panel.itemSel.selectedIndex = 0; S.lostItem = null; S.panel.updateItemPic(); }
    S.hp = S.max; clearVol(S); S.disguise = false; S.sleepN = null;
    S.panel.statusSel.selectedIndex = 0;
    for (var i = 1; i < 6; i++) S.panel.boostIn[i].value = 0;
    S.panel.reflect.checked = S.panel.light.checked = S.panel.aurora.checked = false;
    self.twChk[S.i].checked = false;
    self.syncHp(S);
    S.team.forEach(function (mem, k) { // 벤치 포켓몬도 HP·상태·도구 되돌림
      var o = mem.snap; if (!o || k === S.active) return;
      o.hp = o.max; o.side.status = ""; o.disguise = false; o.sleepN = null;
      if (o.lostItem != null) { o.side.item = o.lostItem; o.lostItem = null; }
    });
    S.team.forEach(function (mem, k) { // 메가진화한 포켓몬은 원래 모습으로
      if (!mem.evolved || !mem.m) return;
      mem.evolved = false; mem.snap = null;
      if (k === S.active) { var r = self.ready; self.ready = false; self.loadMember(S, k); self.ready = r; }
    });
    S.megaOn = false;
  });
  this.trChk.checked = false;
  if (this.tm.w && this.weatherSel.value === this.tm.w.v) this.weatherSel.value = "";
  if (this.tm.t && this.terrainSel.value === this.tm.t.v) this.terrainSel.value = "";
  this.freshBattle();
  var msgs = ["HP·상태·랭크·벽·순풍·함정·턴을 처음으로 되돌렸습니다." + (this.sides.some(function (S) { return S.team.length > 1; }) ? " (파티 전원)" : "")];
  this.enterBoth(msgs);
  this.say(msgs);
  this.sides.forEach(function (X) { self.syncHp(X); });
  this.render();
};
// 지금 나와 있는 포켓몬 상태를 통째로 저장 / 되살림 (교체·자리 바꾸기에 사용)
BattleTab.prototype.snap = function (S) {
  return { form: S.form, side: S.panel.toSide(), set: S.panel.setSel.selectedIndex, moves: S.moveSels.map(function (x) { return x.value; }), hp: S.hp, max: S.max,
    disguise: S.disguise, lostItem: S.lostItem, sleepN: S.sleepN, mega: S.mega, vol: BS_VOL.reduce(function (o, k) { o[k] = S[k]; return o; }, {}) };
};
BattleTab.prototype.restore = function (S, o) {
  S.panel.setForm(o.form); copyInto(S.panel, o.side); selectValue(S.panel.statusSel, o.side.status);
  S.panel.setSel.selectedIndex = Math.min(o.set, S.panel.setSel.options.length - 1);
  S.form = S.panel.form; this.fillMoves(S);
  o.moves.forEach(function (v, k) { if (!selectValue(S.moveSels[k], v)) S.moveSels[k].selectedIndex = 0; });
  S.setIdx = S.panel.setSel.selectedIndex; S.max = S.panel.toSide().maxHp(); S.hp = Math.min(S.max, o.hp);
  S.disguise = o.disguise; S.lostItem = o.lostItem; S.sleepN = o.sleepN === undefined ? null : o.sleepN; S.mega = o.mega || null; S.megaOn = false;
  if (o.vol) BS_VOL.forEach(function (k) { S[k] = o.vol[k]; }); else clearVol(S);
  this.syncHp(S);
};
BattleTab.prototype.swap = function () {
  var self = this;
  if (this.busy || this.seq) return;
  var snap = this.sides.map(function (S) {
    var o = self.snap(S);
    o.walls = [S.panel.reflect.checked, S.panel.light.checked, S.panel.aurora.checked]; o.tw = self.twChk[S.i].checked;
    o.team = S.team; o.active = S.active; o.deck = S.deck; o.fx = S.fx;
    return o;
  });
  this.acted = [this.acted[1], this.acted[0]];
  this.ready = false;
  this.sides.forEach(function (S) {
    var o = snap[1 - S.i];
    self.restore(S, o);
    S.panel.reflect.checked = o.walls[0]; S.panel.light.checked = o.walls[1]; S.panel.aurora.checked = o.walls[2];
    self.twChk[S.i].checked = o.tw;
    S.team = o.team; S.active = o.active; S.deck = o.deck; S.fx = o.fx;
  });
  this.ready = true;
  this.say(["자리를 바꿨습니다. 이제 " + jo(this.sides[0].form.name, "이/가") + " 내 포켓몬입니다."]);
  this.render();
};
// ── 파티(팀) 배틀: 6마리를 등록하고 눌러서 교체 ──
BattleTab.prototype.randomDeck = function (fmt) {
  this.builders = this.builders || {};
  var f = fmt === "D" ? "D" : "S";
  return (this.builders[f] = this.builders[f] || new DeckBuilder(f)).next();
};
BattleTab.prototype.memberHp = function (S, k) {
  if (k === S.active) return [S.hp, S.max];
  var o = S.team[k].snap;
  return o ? [o.hp, o.max] : [1, 1];
};
BattleTab.prototype.loadMember = function (S, k) {
  var mem = S.team[k];
  S.active = k; mem.seen = true;
  if (mem.snap) {
    this.restore(S, mem.snap);
    for (var i = 1; i < 6; i++) S.panel.boostIn[i].value = 0; // 들어오면 랭크는 처음부터
    clearVol(S);
  } else {
    S.panel.setForm(CalcData.formFor(mem.m) || CalcData.formByKey.garchomp); S.panel.applySet(mem.m);
    this.initSide(S, mem.m.moves); this.toBase(S, mem.m);
  }
  S.panel.updateLabels();
};
// 파티를 한쪽에 등록 (추천 선출이 앞, 첫 번째가 먼저 나감)
BattleTab.prototype.setTeam = function (S, d, picks) {
  var order = picks || d.picks.map(function (n) { return d.team.filter(function (m) { return m.name === n; })[0]; }).filter(Boolean);
  if (!picks) d.team.forEach(function (m) { if (order.indexOf(m) < 0) order.push(m); });
  S.deck = d;
  S.team = order.map(function (m) { return { m: m, snap: null, pick: d.picks.indexOf(m.name) >= 0 }; });
  var was = this.ready; this.ready = false;
  S.panel.reflect.checked = S.panel.light.checked = S.panel.aurora.checked = false;
  this.twChk[S.i].checked = false;
  S.fx = newFx();
  this.loadMember(S, 0);
  this.ready = was;
};
BattleTab.prototype.openDeck = function (mine, foe) {
  var f = mine && mine.format === "D" ? "D" : foe && foe.format === "D" ? "D" : mine || foe ? "S" : this.fmtSel.value;
  if (this.botLevel()) { this.fmtSel.value = f; return this.startSelect(mine || this.randomDeck(f), foe || this.randomDeck(f), f); }
  this.ready = false;
  this.fmtSel.value = f; this.weatherSel.value = ""; this.terrainSel.value = ""; this.trChk.checked = false;
  this.setTeam(this.sides[0], mine || this.randomDeck(f));
  this.setTeam(this.sides[1], foe || this.randomDeck(f));
  this.freshBattle();
  this.ready = true;
  clear(this.log);
  var self = this, msgs = ["파티 배틀 시작! 내 파티 「" + this.sides[0].deck.title + "」 vs 상대 파티 「" + this.sides[1].deck.title + "」 — " +
    this.sides[0].form.name + " vs 상대 " + this.sides[1].form.name + ". 아래 팀 아이콘을 누르면 교체합니다."];
  this.enterBoth(msgs);
  this.say(msgs);
  this.sides.forEach(function (X) { self.syncHp(X); });
  this.render();
};
BattleTab.prototype.useDeck = function (S, d) {
  if (this.busy || this.seq || !d) return;
  if (this.botLevel()) return this.startSelect(S.i === 0 ? d : this.sides[0].deck || this.randomDeck(d.format), S.i === 1 ? d : this.sides[1].deck || this.randomDeck(d.format), d.format === "D" ? "D" : "S");
  this.fmtSel.value = d.format;
  this.setTeam(S, d);
  var msgs = [(S.i === 0 ? "내 파티를 " : "상대 파티를 ") + "저장한 파티 「" + d.title + "」(으)로 바꿨습니다. " + (S.i === 0 ? "가랏! " + S.form.name + "!" : "상대는 " + jo(S.form.name, "을/를") + " 내보냈다!")];
  this.enter(S, msgs); this.say(msgs); this.syncHp(S); this.syncHp(this.sides[1 - S.i]);
  this.render();
};
BattleTab.prototype.pickSaved = function () {
  var self = this, close = null;
  var body = savedList(function (e, d) {
    return [
      h("button", { class: "cdl-btn small", type: "button", onclick: function () { close(); self.useDeck(self.sides[0], d); } }, "내 쪽에"),
      h("button", { class: "cdl-btn small cdl-dice", type: "button", onclick: function () { close(); self.useDeck(self.sides[1], Saved.toDeck(e)); } }, "상대 쪽에")
    ];
  }, "아직 저장한 파티가 없어요. 파티 메이커에서 파티 위의 '☆ 저장'을 누르면 여기서 불러올 수 있어요.");
  close = modal("저장한 파티 불러오기", body);
};
BattleTab.prototype.randomTeam = function (S, best) {
  if (this.busy || this.seq) return;
  var d = best ? TopTeams.next(this.fmtSel.value) : this.randomDeck(this.fmtSel.value);
  if (!d) return;
  if (this.botLevel()) { var f0 = this.fmtSel.value === "D" ? "D" : "S"; return this.startSelect(S.i === 0 ? d : this.sides[0].deck || this.randomDeck(f0), S.i === 1 ? d : this.sides[1].deck || this.randomDeck(f0), f0); }
  this.setTeam(S, d);
  var msgs = [(S.i === 0 ? "내 파티를 " : "상대 파티를 ") + "「" + d.title + "」" + (d.real ? "(실제 대회 " + (d.real.placing ? d.real.placing + "위 · " : "") + d.real.w + "승 " + d.real.l + "패)" : d.meta ? "(싱글 사용 순위 평균 " + d.meta.avg + "위)" : "") + "(으)로 바꿨습니다. " + (S.i === 0 ? "가랏! " + S.form.name + "!" : "상대는 " + jo(S.form.name, "을/를") + " 내보냈다!")];
  this.enter(S, msgs); this.say(msgs); this.syncHp(S); this.syncHp(this.sides[1 - S.i]);
  this.render();
};
// ── 턴 진행 ──
BattleTab.prototype.freshBattle = function () {
  this.gen = (this.gen || 0) + 1; this.seq = false; this.resumeFn = null; this.plan = null; this.followT = false;
  this.turn = 1; this.acted = [false, false]; this.tm = { w: null, t: null, tr: 0 };
  this.sides.forEach(function (S) { S.fx = newFx(); clearVol(S); S.sleepN = null; });
};
BattleTab.prototype.hps = function () { return [this.sides[0].hp, this.sides[1].hp]; };
BattleTab.prototype.benchAlive = function (S) { return this.aliveCount(S) - (S.hp > 0 ? 1 : 0); };
BattleTab.prototype.lockOf = function (S) { return S.lock >= 0 && /^choice/.test(S.panel.itemSel.value) ? S.lock : -1; };
BattleTab.prototype.healHp = function (X, n) { n = Math.min(X.max - X.hp, Math.max(0, Math.floor(n))); if (n > 0) X.hp += n; return Math.max(0, n); };
BattleTab.prototype.hurt = function (X, n, why, msgs) {
  n = Math.min(X.hp, Math.max(0, Math.floor(n)));
  if (n <= 0) return 0;
  X.hp -= n; msgs.push(why + " " + n + " 피해를 입었다!");
  this.berry(X, msgs);
  return n;
};
BattleTab.prototype.loseItem = function (X) {
  if (X.lostItem == null) X.lostItem = X.panel.itemSel.value;
  X.panel.itemSel.selectedIndex = 0; X.panel.updateItemPic(); X.lock = -1;
};
BattleTab.prototype.berry = function (X, msgs) {
  if (X.hp > 0 && X.hp <= X.max / 2 && X.panel.itemSel.value === "sitrusberry") {
    var n = this.healHp(X, X.max / 4); this.loseItem(X);
    msgs.push(jo(this.label(X), "은/는") + " " + CalcData.itemName("sitrusberry") + "로 HP를 " + n + " 회복했다!");
  }
};
BattleTab.prototype.herb = function (X, msgs) {
  if ((X.taunt || X.enc) && X.panel.itemSel.value === "mentalherb") {
    X.taunt = 0; X.enc = null; this.loseItem(X);
    msgs.push(jo(this.label(X), "은/는") + " " + CalcData.itemName("mentalherb") + "로 정신을 차렸다!");
  }
};
// 상태 이상에 걸릴 수 없는 이유 ("" = 걸릴 수 있음)
BattleTab.prototype.noStatus = function (X, st, imm) {
  var s = this.calcSide(X), ab = s.ability, t = this.terrainSel.value;
  if (X.panel.statusSel.value) return "already";
  if (X.form.types.some(function (x) { return (imm || ST_IMM_TYPE[st]).indexOf(x) >= 0; })) return "type";
  if ((ST_IMM_AB[st] || []).indexOf(ab) >= 0 || ab === "purifyingsalt" || ab === "comatose") return "ability";
  if (s.grounded() && (t === "misty" || (t === "electric" && st === "slp"))) return "terrain";
  if (st === "frz" && this.weatherSel.value === "sun" && ab !== "cloudnine" && ab !== "airlock") return "weather";
  return "";
};
BattleTab.prototype.statusFail = function (X, why, msgs) {
  var nm = this.label(X);
  msgs.push(why === "already" ? "하지만 " + jo(nm, "은/는") + " 이미 상태 이상이다!" : why === "type" ? nm + "에게는 효과가 없는 것 같다…"
    : why === "ability" ? jo(nm, "은/는") + " " + CalcData.abilityName(X.panel.abilSel.value) + " 때문에 상태 이상에 걸리지 않는다!"
    : jo(nm, "은/는") + " " + TERRAIN_KO[this.terrainSel.value] + "에 보호받고 있다!");
};
BattleTab.prototype.setStatus = function (X, st, msgs) {
  var nm = this.label(X);
  selectValue(X.panel.statusSel, st); msgs.push(jo(nm, "은/는") + " " + ST_MSG[st]);
  if (st === "slp") X.sleepN = this.accChk.checked ? 1 + Math.floor(Math.random() * 3) : 2;
  if (st === "tox") X.toxN = 0;
  if (X.panel.itemSel.value === "lumberry") {
    X.panel.statusSel.selectedIndex = 0; X.sleepN = null; this.loseItem(X);
    msgs.push(jo(nm, "은/는") + " " + CalcData.itemName("lumberry") + "로 상태 이상이 나았다!");
  }
};
BattleTab.prototype.setWeather = function (w, n) { this.weatherSel.value = w; this.tm.w = { v: w, n: n }; };
BattleTab.prototype.setTerrain = function (t, n) { this.terrainSel.value = t; this.tm.t = { v: t, n: n }; };
BattleTab.prototype.pivotOn = function (S, msgs, extra) {
  if (S.hp <= 0 || this.benchAlive(S) <= 0) return false;
  S.pivot = extra || {};
  msgs.push(jo(this.label(S), "은/는") + " 교체하려 한다! (팀 아이콘에서 다음 포켓몬을 고르세요)");
  return true;
};
BattleTab.prototype.clearHazards = function (S) {
  var f = S.fx, any = f.rocks || f.spikes || f.tspikes || f.web;
  f.rocks = false; f.spikes = 0; f.tspikes = 0; f.web = false;
  return !!any;
};
// 위협: 막는 특성 · 오기/승기 · 겁쟁이
BattleTab.prototype.intimidate = function (T, msgs) {
  var nm = this.label(T), ab = T.panel.abilSel.value;
  if (T.hp <= 0) return;
  if (T.sub > 0) { msgs.push(jo(nm, "은/는") + " 대타 덕분에 위협을 받지 않았다!"); return; }
  if (ab === "guarddog") { msgs.push(nm + "의 " + CalcData.abilityName(ab) + "!"); this.boosts(T, { 1: 1 }, nm, msgs); return; }
  if (NO_INTIM.indexOf(ab) >= 0) { msgs.push(jo(nm, "은/는") + " " + CalcData.abilityName(ab) + " 때문에 공격이 떨어지지 않는다!"); return; }
  this.boosts(T, { 1: -1 }, nm, msgs, true);
  if (ab === "rattled") this.boosts(T, { 5: 1 }, nm, msgs);
};
// 나왔을 때: 치유소원 · 함정 · 날씨/필드 특성 · 위협
BattleTab.prototype.enter = function (S, msgs) {
  var T = this.sides[1 - S.i], who = this.label(S), f = S.fx, s = this.calcSide(S), guard = s.ability === "magicguard", g = s.grounded();
  if (S.hp <= 0) return;
  if (f.healWish) {
    f.healWish = false; S.hp = S.max; S.panel.statusSel.selectedIndex = 0; S.sleepN = null;
    msgs.push("치유소원이 " + jo(who, "을/를") + " 감쌌다! HP와 상태 이상이 모두 회복되었다!");
  }
  if (f.rocks && !guard) { var e = S.form.types.reduce(function (p, t) { return p * eff(12, t); }, 1); this.hurt(S, Math.max(1, S.max * e / 8), jo(who, "은/는") + " 뾰족한 바위에 찔려", msgs); }
  if (f.spikes && g && !guard && S.hp > 0) this.hurt(S, S.max * [0, 1 / 8, 1 / 6, 1 / 4][f.spikes], jo(who, "은/는") + " 압정에 찔려", msgs);
  if (f.tspikes && g && S.hp > 0) {
    if (S.form.types.indexOf(7) >= 0) { f.tspikes = 0; msgs.push(jo(who, "은/는") + " 독압정을 흡수해 없앴다!"); }
    else if (!this.noStatus(S, f.tspikes >= 2 ? "tox" : "psn")) this.setStatus(S, f.tspikes >= 2 ? "tox" : "psn", msgs);
  }
  if (f.web && g && S.hp > 0) { msgs.push(jo(who, "은/는") + " 끈적끈적네트에 걸렸다!"); this.boosts(S, { 5: -1 }, who, msgs, true); }
  if (S.hp <= 0) { msgs.push(jo(who, "은/는") + " 쓰러졌다!"); return; }
  this.entryAbility(S, msgs);
};
BattleTab.prototype.entryAbility = function (S, msgs) {
  var T = this.sides[1 - S.i], who = this.label(S), s = this.calcSide(S);
  var ab = s.ability, w = WEATHER_ABIL[ab], tr = TERRAIN_ABIL[ab];
  if (w) { this.setWeather(w, s.item === WEATHER_ROCK[w] ? 8 : 5); msgs.push(who + "의 " + CalcData.abilityName(ab) + "! 날씨가 " + jo(WEATHER_KO[w], "으로/로") + " 바뀌었다!"); }
  if (tr) { this.setTerrain(tr, s.item === "terrainextender" ? 8 : 5); msgs.push(who + "의 " + CalcData.abilityName(ab) + "! 발밑이 " + TERRAIN_KO[tr] + "로 바뀌었다!"); }
  if (ab === "intimidate" && T.hp > 0) { msgs.push(who + "의 위협!"); this.intimidate(T, msgs); }
};
// 배틀 시작: 빠른 쪽부터 (날씨가 겹치면 느린 쪽 날씨가 남음)
BattleTab.prototype.enterBoth = function (msgs) {
  var A = this.sides[0], B = this.sides[1], self = this;
  (this.speed(A) >= this.speed(B) ? [A, B] : [B, A]).forEach(function (X) { self.enter(X, msgs); });
};
BattleTab.prototype.checkEnd = function (msgs) {
  var self = this;
  if (this.sides.some(function (X) { return X.pivot && X.hp > 0 && self.benchAlive(X) > 0; })) return;
  if (this.sides.every(function (X) { return self.acted[X.i] || X.hp <= 0; })) this.endTurn(msgs);
};
BattleTab.prototype.skipTurn = function () {
  if (this.busy || !this.ready) return;
  var self = this, before = this.hps(), msgs = ["(남은 행동 없이 턴을 넘겼습니다)"];
  this.sides.forEach(function (X) { X.pivot = null; });
  this.endTurn(msgs);
  this.faintNotes(before, msgs);
  this.say(msgs);
  this.sides.forEach(function (X) { self.syncHp(X); });
  this.render();
};
// 턴 끝: 소원 → 모래바람 → 그래스필드·먹다남은음식 → 씨뿌리기 → 독·화상 → 저주 → 하품 → 멸망의노래 → 남은 턴
BattleTab.prototype.endTurn = function (msgs) {
  var self = this, A = this.sides[0], B = this.sides[1], w = this.weatherSel.value, t = this.terrainSel.value;
  msgs.push("── " + this.turn + "턴 끝 ──");
  (this.speed(A) >= this.speed(B) ? [A, B] : [B, A]).forEach(function (X) {
    var Y = self.sides[1 - X.i], nm = self.label(X), was = X.hp > 0;
    if (X.fx.wish && --X.fx.wish.n <= 0) {
      var wa = X.fx.wish.amt; X.fx.wish = null;
      if (X.hp > 0) { var hw = self.healHp(X, wa); msgs.push("소원이 이루어졌다! " + nm + "의 HP가 " + hw + " 회복되었다!"); }
    }
    if (X.hp <= 0) return;
    var s = self.calcSide(X), ab = s.ability, guard = ab === "magicguard", st = X.panel.statusSel.value, n;
    if (w === "sand" && !guard && !X.form.types.some(function (x) { return x === 8 || x === 12 || x === 16; }) && ["overcoat", "sandveil", "sandrush", "sandforce"].indexOf(ab) < 0)
      self.hurt(X, Math.max(1, X.max / 16), jo(nm, "은/는") + " 모래바람에", msgs);
    if (X.hp > 0 && t === "grassy" && s.grounded() && (n = self.healHp(X, X.max / 16))) msgs.push(nm + "의 HP가 그래스필드로 " + n + " 회복되었다!");
    if (X.hp > 0 && s.item === "leftovers" && (n = self.healHp(X, X.max / 16))) msgs.push(nm + "의 HP가 " + CalcData.itemName("leftovers") + "으로 " + n + " 회복되었다!");
    if (X.hp > 0 && X.seed && !guard) {
      n = self.hurt(X, Math.max(1, X.max / 8), jo(nm, "은/는") + " 씨뿌리기로", msgs);
      if (n && Y.hp > 0 && (n = self.healHp(Y, n))) msgs.push(self.label(Y) + "의 HP가 " + n + " 회복되었다!");
    }
    if (X.hp > 0 && (st === "psn" || st === "tox") && ab === "poisonheal") { if ((n = self.healHp(X, X.max / 8))) msgs.push(nm + "의 HP가 " + CalcData.abilityName(ab) + "으로 " + n + " 회복되었다!"); }
    else if (X.hp > 0 && !guard) {
      if (st === "brn") self.hurt(X, Math.max(1, X.max / 16), jo(nm, "은/는") + " 화상으로", msgs);
      else if (st === "psn") self.hurt(X, Math.max(1, X.max / 8), jo(nm, "은/는") + " 독으로", msgs);
      else if (st === "tox") { X.toxN = Math.min(15, (X.toxN || 0) + 1); self.hurt(X, Math.max(1, X.max * X.toxN / 16), jo(nm, "은/는") + " 맹독으로", msgs); }
    }
    if (X.hp > 0 && X.curse && !guard) self.hurt(X, Math.max(1, X.max / 4), jo(nm, "은/는") + " 저주로", msgs);
    if (X.hp > 0 && X.yawn > 0 && --X.yawn === 0 && !self.noStatus(X, "slp")) self.setStatus(X, "slp", msgs);
    if (X.hp > 0 && X.perish > 0) {
      X.perish--; msgs.push(nm + "의 멸망 카운트가 " + jo(String(X.perish), "이/가") + " 되었다!");
      if (!X.perish) X.hp = 0;
    }
    if (X.taunt > 0 && --X.taunt === 0 && X.hp > 0) msgs.push(nm + "의 도발이 풀렸다!");
    if (X.enc && --X.enc.n <= 0) { X.enc = null; if (X.hp > 0) msgs.push(nm + "의 앙코르가 풀렸다!"); }
    if (was && X.hp <= 0) msgs.push(jo(nm, "은/는") + " 쓰러졌다!");
  });
  this.sides.forEach(function (X) { X.protect = ""; X.endure = false; X.flinch = false; if (X.hp > 0) X.out++; });
  var tm = this.tm;
  if (tm.w && this.weatherSel.value === tm.w.v) { if (--tm.w.n <= 0) { msgs.push(WEATHER_END[tm.w.v]); this.weatherSel.value = ""; tm.w = null; } } else tm.w = null;
  if (tm.t && this.terrainSel.value === tm.t.v) { if (--tm.t.n <= 0) { msgs.push("발밑의 " + TERRAIN_KO[tm.t.v] + "가 사라졌다!"); this.terrainSel.value = ""; tm.t = null; } } else tm.t = null;
  if (tm.tr && this.trChk.checked) { if (--tm.tr <= 0) { this.trChk.checked = false; msgs.push("뒤틀린 시공이 원래대로 돌아왔다!"); } } else tm.tr = 0;
  this.sides.forEach(function (X) {
    var side = X.i === 0 ? "내" : "상대", f = X.fx;
    if (f.tw && self.twChk[X.i].checked) { if (--f.tw <= 0) { self.twChk[X.i].checked = false; msgs.push(side + " 쪽의 순풍이 멈췄다!"); } } else f.tw = 0;
    ["reflect", "light", "aurora"].forEach(function (k) {
      if (f.walls[k] && X.panel[k].checked) { if (--f.walls[k] <= 0) { X.panel[k].checked = false; msgs.push(side + " 쪽의 " + jo(WALL_KO[k], "이/가") + " 사라졌다!"); } } else f.walls[k] = 0;
    });
  });
  this.turn++; this.acted = [false, false];
};
BattleTab.prototype.faintNotes = function (before, msgs) { // 파티 배틀: 남은 포켓몬 안내
  var self = this;
  this.sides.forEach(function (X) {
    if (before[X.i] <= 0 || X.hp > 0 || X.team.length <= 1) return;
    var left = self.aliveCount(X);
    var again = self.botLevel() ? "" : " (HP·상태 초기화로 다시)";
    if (!left) msgs.push(X.i === 0 ? "내 파티의 포켓몬이 모두 쓰러졌다… 패배!" + again : "상대 파티의 포켓몬이 모두 쓰러졌다! 승리!" + again);
    else msgs.push(X.i === 1 && self.botLevel() ? "상대 파티에 " + left + "마리 남음." : (X.i === 0 ? "내 파티" : "상대 파티") + "에 " + left + "마리 남음 — 팀 아이콘을 눌러 다음 포켓몬을 내보내세요.");
  });
};
BattleTab.prototype.switchTo = function (S, k) {
  if (this.busy || !this.ready || k === S.active || !S.team[k]) return false;
  if (this.memberHp(S, k)[0] <= 0) return false;
  var self = this, T = this.sides[1 - S.i], outAlive = S.hp > 0, piv = outAlive ? S.pivot : null;
  // 살아 있는데 바꾸는 건 그 턴의 행동 (유턴·배턴터치 뒤 교체는 제외)
  if (outAlive && !piv && (this.acted[S.i] || (T.hp <= 0 && this.aliveCount(T) > 0))) return false;
  var out = S.form.name, msgs = [], i;
  var pass = piv ? { boost: null, sub: piv.pass ? S.sub : piv.sub || 0 } : null;
  if (piv && piv.pass) { pass.boost = []; for (i = 1; i < 6; i++) pass.boost[i] = S.panel.boostIn[i].value; }
  S.team[S.active].snap = this.snap(S);
  this.ready = false; this.loadMember(S, k); this.ready = true;
  var inn = S.form.name, before = this.hps();
  msgs.push(S.i === 0 ? (outAlive ? "돌아와, " + out + "! " : "") + "가랏! " + inn + "!"
    : "상대는 " + (outAlive ? jo(out, "을/를") + " 넣고 " : "") + jo(inn, "을/를") + " 내보냈다!");
  if (pass && (pass.boost || pass.sub)) {
    if (pass.boost) for (i = 1; i < 6; i++) S.panel.boostIn[i].value = pass.boost[i];
    if (pass.sub) S.sub = pass.sub;
    msgs.push(pass.boost ? "능력 변화" + (pass.sub ? "와 대타" : "") + "를 이어받았다!" : "대타를 이어받았다!");
  }
  this.enter(S, msgs);
  if (outAlive && !piv) this.acted[S.i] = true;
  this.checkEnd(msgs);
  this.faintNotes(before, msgs);
  this.say(msgs);
  this.anim(S.mon, "buff");
  this.sides.forEach(function (X) { self.syncHp(X); });
  this.render();
  return true;
};
// 울부짖기: 상대 벤치에서 무작위로 끌어냄 (그 턴 행동으로 치지 않음)
BattleTab.prototype.forceSwitch = function (T, k, msgs) {
  var out = this.label(T);
  T.team[T.active].snap = this.snap(T);
  this.ready = false; this.loadMember(T, k); this.ready = true;
  msgs.push(jo(out, "은/는") + " 강제로 돌아갔다! " + jo(this.label(T), "이/가") + " 끌려 나왔다!");
  this.enter(T, msgs);
};
BattleTab.prototype.aliveCount = function (S) {
  var n = 0;
  for (var k = 0; k < S.team.length; k++) if (this.memberHp(S, k)[0] > 0) n++;
  return n;
};
BattleTab.prototype.renderTeam = function (S) {
  var self = this, T = this.sides[1 - S.i];
  clear(S.teamEl);
  S.teamEl.style.display = S.team.length > 1 ? "" : "none";
  if (S.team.length <= 1) return;
  var bot = this.botLevel() && S.i === 1;
  var stuck = bot || (this.seq && !(S.pivot && this.resumeFn)) || (S.hp > 0 && !S.pivot && (this.acted[S.i] || (T.hp <= 0 && this.aliveCount(T) > 0)));
  S.teamEl.appendChild(h("div", { class: "cdl-bteam-h" }, [h("b", null, (S.i === 0 ? "내 파티" : "상대 파티") + " · 남은 " + this.aliveCount(S) + "/" + S.team.length),
    h("span", null, S.deck ? S.deck.title : "")]));
  var row = S.teamEl.appendChild(h("div", { class: "cdl-bteam-row" }));
  S.team.forEach(function (mem, k) {
    var hp = self.memberHp(S, k), p = hp[1] ? hp[0] / hp[1] * 100 : 0, fm = k === S.active ? S.form : mem.snap ? mem.snap.form : startForm(mem.m);
    if (bot && !mem.seen) { var q = h("button", { class: "cdl-tm unseen", type: "button", title: "아직 나오지 않은 포켓몬" }, [h("span", { class: "qm" }, "?"), h("span", { class: "nm" }, "???")]); q.disabled = true; row.appendChild(q); return; }
    var b = h("button", { class: "cdl-tm" + (k === S.active ? " on" : "") + (hp[0] <= 0 ? " out" : ""), type: "button",
      title: (fm ? fm.name : mem.m.name) + (k === S.active ? " (배틀 중)" : hp[0] <= 0 ? " (쓰러짐)" : bot ? " (봇이 조작)" : stuck ? " (지금은 교체할 수 없음)" : " — 눌러서 교체") }, [
      mem.pick ? h("span", { class: "star" }, "★") : null,
      fm && CalcData.hasSprite(fm.spriteId) ? img(spriteUrl(fm.spriteId), "", "") : img(monSprite(mem.m), "", ""),
      h("span", { class: "nm" }, fm ? fm.name : mem.m.name),
      h("i", { class: "hp" }, h("i", { style: "width:" + p + "%;background:" + (p > 50 ? "#3fae63" : p > 20 ? "#e0b400" : "#d9534f") }))
    ]);
    b.disabled = self.busy || k === S.active || hp[0] <= 0 || stuck;
    b.addEventListener("click", function () { self.clickTeam(S, k); });
    row.appendChild(b);
  });
};
BattleTab.prototype.say = function (msgs) {
  var text = msgs.join(" ");
  this.msg.textContent = text;
  this.log.insertBefore(h("div", null, text), this.log.firstChild);
  while (this.log.childNodes.length > 80) this.log.removeChild(this.log.lastChild);
};
BattleTab.prototype.anim = function (el, cls) {
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(function () { el.classList.remove(cls); }, 900);
};
// foe = 상대가 떨어뜨리는 것 (클리어바디 등은 막고, 오기·승기는 반응)
BattleTab.prototype.boosts = function (S, map, who, msgs, foe) {
  var ab = S.panel.abilSel.value, dropped = false, m = {}, key;
  for (key in map) m[key] = map[key];
  if (foe) {
    var neg = Object.keys(m).some(function (x) { return m[x] < 0; });
    if (neg && NO_DROP.indexOf(ab) >= 0) { msgs.push(jo(who, "은/는") + " " + CalcData.abilityName(ab) + " 때문에 능력이 떨어지지 않는다!"); return; }
    if (ab === "hypercutter" && m[1] < 0) { delete m[1]; msgs.push(jo(who, "은/는") + " " + CalcData.abilityName(ab) + " 때문에 공격이 떨어지지 않는다!"); }
  }
  for (key in m) {
    var i = +key, d = m[key], cur = clampInt(S.panel.boostIn[i], -6, 6, 0), nv = Math.max(-6, Math.min(6, cur + d)), nm = who + "의 " + jo(STAT[i], "이/가");
    if (nv === cur) { msgs.push(nm + " 더 " + (d > 0 ? "올라가지 않는다!" : "떨어지지 않는다!")); continue; }
    S.panel.boostIn[i].value = nv;
    if (nv < cur) dropped = true;
    var ad = Math.abs(nv - cur);
    msgs.push(nm + " " + (ad >= 3 ? "매우 크게 " : ad === 2 ? "크게 " : "") + (d > 0 ? "올라갔다!" : "떨어졌다!"));
  }
  if (foe && dropped && (ab === "defiant" || ab === "competitive")) { msgs.push(who + "의 " + CalcData.abilityName(ab) + "!"); this.boosts(S, ab === "defiant" ? { 1: 2 } : { 3: 2 }, who, msgs); }
};
BattleTab.prototype.statusMove = function (S, T, ko, who, tgt, msgs, bounced) {
  var self = this, sAb = S.panel.abilSel.value, tAb = T.panel.abilSel.value, i;
  function heal(X, n, name) { n = self.healHp(X, n); if (n <= 0) { msgs.push("하지만 " + name + "의 HP는 이미 가득하다!"); return; } msgs.push(name + "의 HP가 " + n + " 회복되었다!"); }
  function fail(why) { msgs.push("하지만 실패했다!" + (why ? " (" + why + ")" : "")); }
  // 상대를 노리는 변화기가 막히는지: 방어 · 매직미러(튕김) · 짓궂은마음→악 · 황금몸 · 대타 · 명중
  function blocked(o) {
    if (T.hp <= 0) { msgs.push("하지만 상대가 없다!"); return true; }
    if (T.protect === "all") { msgs.push(jo(tgt, "은/는") + " 몸을 지켰다!"); return true; }
    if (o.bounce && !bounced && tAb === "magicbounce") { msgs.push(jo(tgt, "은/는") + " " + CalcData.abilityName(tAb) + "로 기술을 튕겨냈다!"); self.statusMove(T, S, ko, tgt, who, msgs, true); return true; }
    if (sAb === "prankster" && !bounced && T.form.types.indexOf(15) >= 0) { msgs.push(tgt + "에게는 효과가 없는 것 같다… (악 타입은 " + CalcData.abilityName(sAb) + " 변화기를 받지 않음)"); return true; }
    if (tAb === "goodasgold") { msgs.push(jo(tgt, "은/는") + " " + CalcData.abilityName(tAb) + " 때문에 변화 기술을 받지 않는다!"); return true; }
    if (o.sub && T.sub > 0 && !subPass(sAb)) { msgs.push("하지만 " + tgt + "의 대타에 막혔다!"); return true; }
    if (o.acc && self.accChk.checked && BS_ACC[ko] && !(ko === "맹독" && S.form.types.indexOf(7) >= 0) && Math.random() * 100 >= BS_ACC[ko]) { msgs.push("그러나 " + tgt + "에게는 맞지 않았다!"); return true; }
    return false;
  }
  if (BS_SELF[ko]) return this.boosts(S, BS_SELF[ko], who, msgs);
  if (BS_FOE[ko]) {
    if (!blocked({ sub: true, bounce: true, acc: true })) this.boosts(T, BS_FOE[ko], tgt, msgs, ko !== "뽐내기");
    if (ko === "막말내뱉기") this.pivotOn(S, msgs);
    return;
  }
  if (ko in BS_HEAL) {
    var ratio = BS_HEAL[ko], w = this.weatherSel.value;
    if (ratio < 0) ratio = w === "sun" ? 2 / 3 : w ? 0.25 : 0.5;
    return heal(S, Math.round(S.max * ratio), who);
  }
  if (ko === "잠자기") {
    if (S.hp >= S.max) return fail("HP가 가득함");
    var rs = this.calcSide(S);
    if (ST_IMM_AB.slp.indexOf(sAb) >= 0 || (rs.grounded() && (this.terrainSel.value === "electric" || this.terrainSel.value === "misty"))) return fail();
    S.hp = S.max; selectValue(S.panel.statusSel, "slp"); S.sleepN = 2; msgs.push(jo(who, "은/는") + " 잠들어 HP를 모두 회복했다!");
    if (S.panel.itemSel.value === "lumberry") { S.panel.statusSel.selectedIndex = 0; S.sleepN = null; this.loseItem(S); msgs.push(jo(who, "은/는") + " " + CalcData.itemName("lumberry") + "로 바로 깨어났다!"); }
    return;
  }
  if (BS_AIL[ko]) {
    if (blocked({ sub: true, bounce: true, acc: true })) return;
    var st = BS_AIL[ko][0];
    if (BS_POWDER.indexOf(ko) >= 0 && tAb === "overcoat") { msgs.push(jo(tgt, "은/는") + " " + CalcData.abilityName(tAb) + " 때문에 가루를 받지 않는다!"); return; }
    var why = this.noStatus(T, st, BS_AIL[ko][1]);
    if (why) this.statusFail(T, why, msgs); else this.setStatus(T, st, msgs);
    if (ko === "독실") this.boosts(T, { 5: -2 }, tgt, msgs, true);
    return;
  }
  if (ko === "하품") {
    if (blocked({ sub: true, bounce: true })) return;
    if (T.yawn) return fail();
    var wy = this.noStatus(T, "slp");
    if (wy) return this.statusFail(T, wy, msgs);
    T.yawn = 2; msgs.push(jo(tgt, "은/는") + " 졸음이 오기 시작했다! (다음 턴이 끝날 때 잠듦)"); return;
  }
  if (ko === "씨뿌리기") {
    if (blocked({ sub: true, bounce: true, acc: true })) return;
    if (T.form.types.indexOf(4) >= 0) { msgs.push(tgt + "에게는 효과가 없는 것 같다…"); return; }
    if (T.seed) return fail();
    T.seed = true; msgs.push(tgt + "에게 씨앗을 심었다!"); return;
  }
  if (ko === "도발") {
    if (blocked({ bounce: true })) return;
    if (T.taunt || tAb === "oblivious" || tAb === "aromaveil") return fail();
    T.taunt = 3; msgs.push(jo(tgt, "은/는") + " 도발에 넘어가 버렸다! (3턴 동안 변화 기술을 못 씀)"); this.herb(T, msgs); return;
  }
  if (ko === "앙코르") {
    if (blocked({ bounce: true })) return;
    if (T.lastK < 0 || !this.getMove(T, T.lastK)) return fail("상대가 아직 기술을 쓰지 않음");
    if (T.enc) return fail();
    T.enc = { k: T.lastK, n: 3 }; msgs.push(jo(tgt, "은/는") + " 앙코르를 받았다! (3턴 동안 " + T.lastKo + "만 씀)"); this.herb(T, msgs); return;
  }
  if (ko === "트릭") {
    if (blocked({ sub: true })) return;
    var ia = S.panel.itemSel.value, ib = T.panel.itemSel.value;
    if ((!ia && !ib) || CalcData.stones[ia] || CalcData.stones[ib] || S.panel.itemSel.disabled || T.panel.itemSel.disabled || tAb === "stickyhold") return fail();
    [S, T].forEach(function (X) { if (X.lostItem == null) X.lostItem = X.panel.itemSel.value; });
    if (!selectValue(S.panel.itemSel, ib)) S.panel.itemSel.selectedIndex = 0;
    if (!selectValue(T.panel.itemSel, ia)) T.panel.itemSel.selectedIndex = 0;
    S.panel.updateItemPic(); T.panel.updateItemPic(); T.lock = -1;
    msgs.push(jo(who, "은/는") + " 도구를 서로 바꿨다! (" + who + ": " + (ib ? CalcData.itemName(ib) : "없음") + " / " + tgt + ": " + (ia ? CalcData.itemName(ia) : "없음") + ")"); return;
  }
  if (ko === "울부짖기") {
    if (T.hp <= 0) { msgs.push("하지만 상대가 없다!"); return; }
    if (tAb === "soundproof" || tAb === "guarddog") return fail();
    var c = [];
    T.team.forEach(function (mem, k) { if (k !== T.active && self.memberHp(T, k)[0] > 0) c.push(k); });
    if (!c.length) return fail("상대에게 교체할 포켓몬이 없음");
    this.forceSwitch(T, c[Math.floor(Math.random() * c.length)], msgs); return;
  }
  if (ko === "추억의선물") {
    if (!blocked({ sub: true })) this.boosts(T, { 1: -2, 3: -2 }, tgt, msgs, true);
    S.hp = 0; return;
  }
  if (ko === "치유소원") {
    if (this.benchAlive(S) <= 0) return fail("교체할 포켓몬이 없음");
    S.hp = 0; S.fx.healWish = true; msgs.push("다음에 나오는 포켓몬의 HP와 상태 이상이 회복된다!"); return;
  }
  if (ko === "길동무") {
    if (S.lastKo === "길동무") return fail("연속으로 쓸 수 없음");
    S.dbond = true; msgs.push(jo(who, "은/는") + " 상대를 길동무로 삼으려 하고 있다!"); return;
  }
  if (ko === "멸망의노래") {
    var any = false;
    [S, T].forEach(function (X) { if (X.hp > 0 && !X.perish && X.panel.abilSel.value !== "soundproof") { X.perish = 4; any = true; } });
    if (!any) return fail();
    msgs.push("멸망의노래를 들은 포켓몬은 3턴 뒤에 쓰러진다! (교체하면 풀림)"); return;
  }
  if (ko === "저주") {
    if (S.form.types.indexOf(13) < 0) return this.boosts(S, { 1: 1, 2: 1, 5: -1 }, who, msgs);
    if (blocked({})) return;
    if (T.curse) return fail();
    S.hp = Math.max(0, S.hp - Math.floor(S.max / 2)); T.curse = true;
    msgs.push(jo(who, "은/는") + " 자신의 HP를 깎아서 " + tgt + "에게 저주를 걸었다!"); return;
  }
  if (ko === "희망사항") {
    if (S.fx.wish) return fail();
    S.fx.wish = { n: 2, amt: Math.floor(S.max / 2) }; msgs.push(jo(who, "은/는") + " 소원을 빌었다! (다음 턴이 끝날 때 회복)"); return;
  }
  if (ko === "대타출동") {
    var q = Math.floor(S.max / 4);
    if (S.sub) return fail("이미 대타가 있음");
    if (S.hp <= q) return fail("HP가 부족함");
    S.hp -= q; S.sub = q; msgs.push(jo(who, "은/는") + " 대타를 만들었다! (대타 HP " + q + ")"); return;
  }
  if (ko === "꼬리자르기") {
    var hq = Math.ceil(S.max / 2);
    if (S.hp <= hq || this.benchAlive(S) <= 0) return fail(S.hp <= hq ? "HP가 부족함" : "교체할 포켓몬이 없음");
    S.hp -= hq; msgs.push(jo(who, "은/는") + " 꼬리를 잘라 대타를 남겼다!"); this.pivotOn(S, msgs, { sub: Math.floor(S.max / 4) }); return;
  }
  if (ko === "배턴터치") { if (!this.pivotOn(S, msgs, { pass: true })) fail("교체할 포켓몬이 없음"); return; }
  if (ko === "썰렁개그") {
    this.setWeather("snow", S.panel.itemSel.value === "icyrock" ? 8 : 5); msgs.push("날씨가 설경으로 바뀌었다!");
    this.pivotOn(S, msgs); return;
  }
  if (ko === "소울비트") {
    var tq = Math.floor(S.max / 3);
    if (S.hp <= tq) return fail("HP가 부족함");
    S.hp -= tq; msgs.push(jo(who, "은/는") + " 자신의 HP를 " + tq + " 깎았다!");
    return this.boosts(S, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, who, msgs);
  }
  if (ko === "정리정돈") {
    var cl = this.clearHazards(S); cl = this.clearHazards(T) || cl;
    if (S.sub || T.sub) { S.sub = 0; T.sub = 0; cl = true; }
    if (cl) msgs.push("깔려 있던 함정과 대타를 모두 치웠다!");
    return this.boosts(S, { 1: 1, 5: 1 }, who, msgs);
  }
  if (ko === "자기암시") {
    for (i = 1; i < 6; i++) S.panel.boostIn[i].value = clampInt(T.panel.boostIn[i], -6, 6, 0);
    msgs.push(jo(who, "은/는") + " " + tgt + "의 능력 변화를 그대로 따라 했다!"); return;
  }
  if (ko === "뒤집어엎기") {
    if (blocked({ bounce: true })) return;
    for (i = 1; i < 6; i++) T.panel.boostIn[i].value = -clampInt(T.panel.boostIn[i], -6, 6, 0);
    msgs.push(tgt + "의 능력 변화가 뒤집혔다!"); return;
  }
  if (BS_HAZARD.indexOf(ko) >= 0) {
    if (!bounced && tAb === "magicbounce") { msgs.push(jo(tgt, "은/는") + " " + CalcData.abilityName(tAb) + "로 기술을 튕겨냈다!"); return this.statusMove(T, S, ko, tgt, who, msgs, true); }
    var hz = T.fx, side = (T.i === 0 ? "내" : "상대") + " 쪽";
    if (ko === "스텔스록") { if (hz.rocks) return fail("이미 깔려 있음"); hz.rocks = true; msgs.push(side + " 주변에 뾰족한 바위가 떠다니기 시작했다!"); }
    else if (ko === "압정뿌리기") { if (hz.spikes >= 3) return fail("3겹까지"); hz.spikes++; msgs.push(side + " 발밑에 압정이 뿌려졌다! (" + hz.spikes + "겹)"); }
    else if (ko === "독압정") { if (hz.tspikes >= 2) return fail("2겹까지"); hz.tspikes++; msgs.push(side + " 발밑에 독압정이 뿌려졌다! (" + hz.tspikes + "겹)"); }
    else { if (hz.web) return fail("이미 깔려 있음"); hz.web = true; msgs.push(side + " 발밑에 끈적끈적네트가 펼쳐졌다!"); }
    if (T.team.length <= 1) msgs.push("(파티 배틀에서 교체해 들어올 때 효과가 나타납니다)");
    return;
  }
  if (BS_DOUBLES.indexOf(ko) >= 0) { msgs.push("(더블에서 같은 편을 돕는 기술이라 1:1 시뮬레이터에서는 효과가 없습니다)"); return; }
  if (BS_WALL[ko]) {
    var wk = BS_WALL[ko][0];
    if (wk === "aurora" && this.weatherSel.value !== "snow") return fail("오로라베일은 설경일 때만");
    if (S.panel[wk].checked) return fail("이미 펼쳐져 있음");
    S.panel[wk].checked = true; S.fx.walls[wk] = S.panel.itemSel.value === "lightclay" ? 8 : 5;
    msgs.push((S.i === 0 ? "내" : "상대") + " 쪽에 " + jo(WALL_KO[wk], "이/가") + " 펼쳐졌다! (" + BS_WALL[ko][1].replace(/^[^(]*\(|\)$/g, "") + " · " + S.fx.walls[wk] + "턴)"); return;
  }
  if (BS_WEATHER[ko]) {
    var bw = BS_WEATHER[ko];
    this.setWeather(bw, S.panel.itemSel.value === WEATHER_ROCK[bw] ? 8 : 5); msgs.push("날씨가 " + jo(WEATHER_KO[bw], "으로/로") + " 바뀌었다! (" + this.tm.w.n + "턴)"); return;
  }
  if (BS_TERRAIN[ko]) {
    this.setTerrain(BS_TERRAIN[ko], S.panel.itemSel.value === "terrainextender" ? 8 : 5); msgs.push("발밑이 " + TERRAIN_KO[BS_TERRAIN[ko]] + "로 바뀌었다! (" + this.tm.t.n + "턴)"); return;
  }
  if (BS_PROTECT.indexOf(ko) >= 0 || ko === "버티기") {
    if (ko === "와이드가드") { S.protect = "wide"; msgs.push(jo(who, "은/는") + " 범위 공격을 막는 태세에 들어갔다!"); return; }
    // 연속으로 쓰면 성공률 1/3씩 (확률 판정을 끄면 연속 사용은 실패)
    var ok = this.accChk.checked ? Math.random() < Math.pow(1 / 3, S.protN) : S.protN === 0;
    if (!ok) { S.protN = 0; return fail("연속으로 쓰면 실패하기 쉬움"); }
    S.protN++;
    if (ko === "버티기") { S.endure = true; msgs.push(jo(who, "은/는") + " 버티는 태세에 들어갔다!"); }
    else { S.protect = "all"; msgs.push(jo(who, "은/는") + " 방어 태세에 들어갔다!"); }
    return;
  }
  if (ko === "트릭룸") {
    if (this.trChk.checked) { this.trChk.checked = false; this.tm.tr = 0; msgs.push("뒤틀린 시공이 원래대로 돌아왔다!"); }
    else { this.trChk.checked = true; this.tm.tr = 5; msgs.push("시공이 뒤틀렸다! (5턴 동안 느린 쪽이 먼저)"); }
    return;
  }
  if (ko === "순풍") {
    if (this.twChk[S.i].checked && S.fx.tw) return fail("이미 불고 있음");
    this.twChk[S.i].checked = true; S.fx.tw = 4; msgs.push((S.i === 0 ? "내" : "상대") + " 쪽에 순풍이 불기 시작했다! (4턴 동안 스피드 2배)"); return;
  }
  if (ko === "흑안개") { this.sides.forEach(function (X) { for (var j = 1; j < 6; j++) X.panel.boostIn[j].value = 0; }); msgs.push("모든 능력 변화가 원래대로 돌아갔다!"); return; }
  if (ko === "아픔나누기") {
    if (blocked({ sub: true })) return;
    var avg = Math.floor((S.hp + T.hp) / 2); S.hp = Math.min(S.max, avg); T.hp = Math.min(T.max, avg);
    msgs.push("서로의 HP를 나눠 가졌다! (" + S.hp + " / " + T.hp + ")"); return;
  }
  if (ko === "힘흡수") {
    if (blocked({ sub: true, bounce: false })) return;
    var ts2 = this.calcSide(T), atk = DamageCalc.applyBoost(ts2.stat(1), ts2.boost[1]);
    heal(S, atk, who); this.boosts(T, { 1: -1 }, tgt, msgs, true); return;
  }
  msgs.push("(이 기술의 효과는 시뮬레이터에서 따로 계산하지 않습니다)");
};
// 지금 이 기술을 못 누르는 이유 ("" = 쓸 수 있음)
BattleTab.prototype.why = function (S, k, mo) {
  var T = this.sides[1 - S.i], lk = this.lockOf(S);
  if (this.acted[S.i]) return "이번 턴 행동 끝";
  if (S.hp > 0 && T.hp <= 0 && this.aliveCount(T) > 0) return "상대 교체 대기";
  if (lk >= 0 && k !== lk) return "구애 고정";
  if (S.enc && k !== S.enc.k && this.getMove(S, S.enc.k)) return "앙코르";
  if (mo && !mo.mv && S.taunt > 0) return "도발";
  return "";
};
// 공격기: 피해를 주면 준 피해, 못 주면 -1
BattleTab.prototype.hitMove = function (S, T, mv, who, tgt, msgs) {
  var aAb = S.panel.abilSel.value, aItem = S.panel.itemSel.value, guard = aAb === "magicguard", self = this;
  function selfKo() { if (BS_SELFKO[mv.id] && S.hp > 0) S.hp = 0; }
  var miss = T.hp <= 0 ? "하지만 상대가 없다!"
    : (mv.id === "fakeout" || mv.id === "firstimpression") && S.out > 0 ? "하지만 실패했다! (나온 첫 턴에만 쓸 수 있음)"
    : mv.id === "suckerpunch" && this.acted[T.i] ? "하지만 실패했다! (상대가 이미 행동함)"
    : mv.id === "suckerpunch" && this.plan && this.plan[T.i] && !(this.plan[T.i].k != null && (this.getMove(T, this.plan[T.i].k) || {}).mv) ? "하지만 실패했다! (상대가 공격하지 않음)"
    : T.protect === "all" || (T.protect === "wide" && mv.spread) ? jo(tgt, "은/는") + " 공격으로부터 몸을 지켰다!"
    : this.accChk.checked && mv.acc > 0 && Math.random() * 100 >= mv.acc ? "그러나 " + tgt + "에게는 맞지 않았다!" : "";
  if (miss) { msgs.push(miss); selfKo(); return -1; }
  var fld = this.field(T);
  if (!fld.crit && this.accChk.checked && Math.random() < 1 / 24) fld.crit = true;
  var r = DamageCalc.run(this.calcSide(S), this.calcSide(T), mv, fld);
  if (r.error !== null) { msgs.push(r.eff === 0 ? tgt + "에게는 효과가 없는 것 같다… (" + r.error + ")" : r.error);
    if (r.eff === 0 && mv.type === 1 && T.panel.abilSel.value === "flashfire" && !T.flash) { T.flash = true; msgs.push(tgt + "의 불꽃 기술 위력이 올라갔다!"); }   // 메가진화해도 유지, 교체하면 사라짐
    selfKo(); return -1; }
  var mode = this.rollSel.value, dmg = 0;
  r.hitRolls.forEach(function (rolls) { dmg += mode === "min" ? Math.min.apply(null, rolls) : mode === "max" ? Math.max.apply(null, rolls) : rolls[Math.floor(Math.random() * rolls.length)]; });
  var full = T.hp >= T.max, tAb = T.panel.abilSel.value, tItem = T.panel.itemSel.value;
  var sub = T.sub > 0 && mv.flags.indexOf("s") < 0 && !subPass(aAb);
  if (fld.crit) msgs.push("급소에 맞았다!");
  if (r.eff > 1) msgs.push("효과가 굉장했다!"); else if (r.eff < 1) msgs.push("효과가 별로인 듯하다…");
  if (sub) {
    dmg = Math.min(T.sub, dmg); T.sub -= dmg;
    msgs.push("대타가 " + tgt + " 대신 공격을 받았다! (" + dmg + ")");
    if (T.sub <= 0) { T.sub = 0; msgs.push(tgt + "의 대타는 사라져 버렸다…"); }
  } else {
    if (tAb === "disguise" && !T.disguise) { T.disguise = true; dmg = Math.floor(T.max / 8); msgs.push(tgt + "의 탈이 대신 공격을 받았다! (HP 1/8만 줄어듦)"); }
    if (dmg >= T.hp) {
      if (T.endure) { dmg = T.hp - 1; msgs.push(jo(tgt, "은/는") + " 공격을 버텼다!"); }
      else if (full && r.hitRolls.length === 1 && (tAb === "sturdy" || tItem === "focussash")) {
        dmg = T.hp - 1;
        if (tAb === "sturdy") msgs.push(jo(tgt, "은/는") + " 옹골참으로 버텼다!");
        else { msgs.push(jo(tgt, "은/는") + " 기합의띠로 버텼다!"); this.loseItem(T); }
      }
    }
    var raw = dmg;
    dmg = Math.max(0, Math.min(T.hp, dmg));
    T.hp -= dmg;
    msgs.push(tgt + "에게 " + dmg + " 피해 (" + pctOf(dmg, T.max) + (raw > dmg ? " · 계산상 " + raw : "") + ")" + (r.hitRolls.length > 1 ? " · " + r.hitRolls.length + "번 맞았다" : "") + " → 남은 HP " + T.hp + "/" + T.max + ".");
  }
  if (BS_DRAIN[mv.id] && dmg > 0 && S.hp < S.max) { var hl = this.healHp(S, Math.max(1, Math.round(dmg * BS_DRAIN[mv.id]))); msgs.push(jo(who, "은/는") + " HP를 " + hl + " 흡수했다!"); }
  if (BS_RECOIL[mv.id] && dmg > 0 && !guard && aAb !== "rockhead") this.hurt(S, Math.max(1, Math.round(dmg / BS_RECOIL[mv.id])), jo(who, "은/는") + " 반동으로", msgs);
  if (BS_HPCOST[mv.id] && !guard) this.hurt(S, Math.ceil(S.max / 2), jo(who, "은/는") + " 자신의 HP를 깎아", msgs);
  if (aItem === "lifeorb" && !guard && !(aAb === "sheerforce" && mv.secondary)) this.hurt(S, Math.floor(S.max / 10), jo(who, "은/는") + " 생명의구슬로", msgs);
  if (!sub && mv.flags.indexOf("c") >= 0 && !guard && aItem !== "protectivepads") {
    if (tItem === "rockyhelmet") this.hurt(S, Math.floor(S.max / 6), jo(who, "은/는") + " " + CalcData.itemName("rockyhelmet") + "으로", msgs);
    if (tAb === "roughskin" || tAb === "ironbarbs") this.hurt(S, Math.floor(S.max / 8), jo(who, "은/는") + " 상대의 " + CalcData.abilityName(tAb) + "으로", msgs);
  }
  if (BS_AFTER[mv.id] && S.hp > 0) this.boosts(S, BS_AFTER[mv.id], who, msgs);
  if (!sub) {
    var it = T.panel.itemSel.value, tIt0 = it;
    if (mv.id === "knockoff" && it && !CalcData.stones[it] && !T.panel.itemSel.disabled && tAb !== "stickyhold") { this.loseItem(T); msgs.push(jo(who, "은/는") + " " + tgt + "의 " + jo(CalcData.itemName(it), "을/를") + " 탁 쳐서 떨어뜨렸다!"); }
    else if (it === "airballoon" && dmg > 0) { this.loseItem(T); msgs.push(tgt + "의 풍선이 터졌다!"); }
    if (mv.id === "fakeout" && T.hp > 0 && !this.acted[T.i] && tAb !== "innerfocus" && tAb !== "shielddust" && tIt0 !== "covertcloak") { T.flinch = true; msgs.push("(" + jo(tgt, "은/는") + " 이번 턴 풀이 죽어 움직일 수 없다)"); }
    if (T.hp > 0 && dmg > 0 && T.panel.statusSel.value === "frz" && (mv.type === 1 || BS_THAW[mv.id])) { T.panel.statusSel.selectedIndex = 0; msgs.push(tgt + "의 몸의 얼음이 녹았다!"); }
    if (dmg > 0) this.secondary(S, T, mv, tgt, msgs);
    if (T.hp > 0) this.berry(T, msgs);
  }
  if ((mv.id === "rapidspin" || mv.id === "mortalspin") && S.hp > 0) {
    var spun = this.clearHazards(S) || S.seed; S.seed = false;
    if (spun) msgs.push(jo(who, "은/는") + " 자기 쪽 함정과 씨뿌리기를 날려 버렸다!");
  }
  if (T.hp <= 0) {
    msgs.push(jo(tgt, "은/는") + " 쓰러졌다!");
    if (S.hp > 0 && (aAb === "moxie" || aAb === "chillingneigh" || aAb === "asoneglastrier")) this.boosts(S, { 1: 1 }, who, msgs);
    if (S.hp > 0 && (aAb === "grimneigh" || aAb === "asonespectrier")) this.boosts(S, { 3: 1 }, who, msgs);
    if (T.dbond && S.hp > 0) { S.hp = 0; msgs.push(jo(tgt, "은/는") + " " + jo(who, "을/를") + " 길동무로 데려갔다!"); }
  }
  selfKo();
  if (BS_RECHARGE[mv.id] && S.hp > 0) S.recharge = true;
  if (BS_PIVOT[mv.id]) this.pivotOn(S, msgs);
  return sub ? 0 : dmg;
};
// 추가 효과: 우격다짐(공격 쪽)·인분/은밀망토(맞는 쪽)면 없음, 하늘의은총은 확률 2배. '확률 반영'을 끄면 100%인 효과만
BattleTab.prototype.secondary = function (S, T, mv, tgt, msgs) {
  var e = BS_SEC[mv.id]; if (!e) return;
  var aAb = S.panel.abilSel.value, tAb = T.panel.abilSel.value, tIt = T.panel.itemSel.value, chance = this.accChk.checked;
  if (aAb === "sheerforce") return;
  var mul = aAb === "serenegrace" ? 2 : 1, guard = tAb === "shielddust" || tIt === "covertcloak";
  function roll(c) { c = Math.min(100, c * mul); return c >= 100 || (chance && Math.random() * 100 < c); }
  // 자신 능력치 (원시의힘·코멧펀치 등) — 상대가 쓰러져도 오름 · 반동형(용성군 등)은 BS_AFTER에서 이미 처리
  if (e[4] && e[5] === "s" && !BS_AFTER[mv.id] && S.hp > 0 && roll(e[3])) this.boosts(S, e[4], this.label(S), msgs);
  if (guard || T.hp <= 0) return;
  if (e[4] && e[5] === "t" && roll(e[3])) this.boosts(T, e[4], tgt, msgs, true);
  if (e[0] && roll(e[1])) {
    var st = e[0] === "tri" ? ["par", "brn", "frz"][Math.floor(Math.random() * 3)] : e[0] === "dire" ? ["psn", "par", "slp"][Math.floor(Math.random() * 3)] : e[0];
    if (st === "conf") this.confuse(T, msgs);
    else if (!this.noStatus(T, st)) this.setStatus(T, st, msgs);
  }
  if (e[2] && mv.id !== "fakeout" && T.hp > 0 && !this.acted[T.i] && tAb !== "innerfocus" && roll(e[2])) { T.flinch = true; msgs.push("(" + jo(tgt, "은/는") + " 풀이 죽었다)"); }
};
BattleTab.prototype.confuse = function (X, msgs) {
  if (X.conf > 0 || X.hp <= 0) return;
  var s = this.calcSide(X);
  if (s.ability === "owntempo") return;
  if (s.grounded() && this.terrainSel.value === "misty") return;
  X.conf = this.accChk.checked ? 2 + Math.floor(Math.random() * 4) : 3;
  msgs.push(jo(this.label(X), "은/는") + " 혼란에 빠졌다!");
};
// 혼란 자해: 위력 40 물리 · 타입 없음 · 자신의 공격/방어 (랭크 반영)
BattleTab.prototype.confDamage = function (X) {
  var s = this.calcSide(X);
  function st(i) { var v = s.stat(i), b = s.boost[i] || 0; return Math.floor(v * (b >= 0 ? (2 + b) / 2 : 2 / (2 - b))); }
  var base = Math.floor(Math.floor(Math.floor(2 * 50 / 5 + 2) * 40 * st(1) / Math.max(1, st(2))) / 50) + 2;
  var r = this.rollSel.value === "min" ? 85 : this.rollSel.value === "max" ? 100 : 85 + Math.floor(Math.random() * 16);
  return Math.max(1, Math.floor(base * r / 100));
};
BattleTab.prototype.act = function (S, k, forced) {
  if (this.busy || !this.ready || S.hp <= 0) return;
  var self = this, T = this.sides[1 - S.i], mo = this.getMove(S, k), taunted = false;
  // 봇 대전에서 고른 뒤에 앙코르·구애 고정·도발을 당하면: 앙코르·고정 기술을 대신 쓰거나 도발로 실패
  if (forced && mo && this.why(S, k, mo) && !this.acted[S.i]) {
    var lk = this.lockOf(S), fk = S.enc && this.getMove(S, S.enc.k) ? S.enc.k : lk >= 0 ? lk : -1;
    if (fk >= 0) { k = fk; mo = this.getMove(S, k); }
    if (mo && !mo.mv && S.taunt > 0) taunted = true;
  }
  if (!mo || (!taunted && this.why(S, k, mo))) return;
  var who = this.label(S), tgt = this.label(T), msgs = [], hit = -1, before = this.hps(), can = true, st = S.panel.statusSel.value;
  S.dbond = false;
  // 못 움직이는 경우: 풀죽음 · 잠듦 · 마비
  if (taunted) { msgs.push(jo(who, "은/는") + " 도발당해서 " + jo(mo.ko, "을/를") + " 쓸 수 없다!"); can = false; }
  else if (S.recharge) { S.recharge = false; msgs.push(jo(who, "은/는") + " 공격의 반동으로 움직일 수 없다!"); can = false; }
  else if (S.flinch) { msgs.push(jo(who, "은/는") + " 풀이 죽어 움직일 수 없었다!"); can = false; }
  else if (st === "slp") {
    if (S.sleepN == null) S.sleepN = this.accChk.checked ? 1 + Math.floor(Math.random() * 3) : 2;
    if (S.sleepN > 0) { S.sleepN--; msgs.push(jo(who, "은/는") + " 쿨쿨 잠들어 있다." + (S.sleepN ? "" : " (다음 행동 때 깨어남)")); can = false; }
    else { S.sleepN = null; S.panel.statusSel.selectedIndex = 0; msgs.push(jo(who, "은/는") + " 눈을 떴다!"); }
  } else if (st === "frz") {
    if (mo.mv && BS_THAW[mo.mv.id]) { S.panel.statusSel.selectedIndex = 0; msgs.push(who + "의 " + mo.ko + "! 몸의 얼음이 녹았다!"); }
    else if (this.accChk.checked && Math.random() < 0.2) { S.panel.statusSel.selectedIndex = 0; msgs.push(who + "의 몸의 얼음이 녹았다!"); }
    else { msgs.push(jo(who, "은/는") + " 꽁꽁 얼어 버려서 움직일 수 없다!"); can = false; }
  } else if (st === "par" && this.accChk.checked && Math.random() < 0.25) { msgs.push(jo(who, "은/는") + " 몸이 저려서 움직일 수 없다!"); can = false; }
  if (can && S.conf > 0) {
    if (--S.conf <= 0) { S.conf = 0; msgs.push(who + "의 혼란이 풀렸다!"); }
    else {
      msgs.push(jo(who, "은/는") + " 혼란에 빠져 있다!");
      if (this.accChk.checked && Math.random() < 1 / 3) { var cd = this.confDamage(S); this.hurt(S, cd, "영문도 모른 채 자신을 공격했다!", msgs); can = false; }
    }
  }
  if (can) {
    msgs.push(who + "의 " + mo.ko + "!");
    if (BS_PROTECT.indexOf(mo.ko) < 0 && mo.ko !== "버티기") S.protN = 0;
    if (mo.mv) hit = this.hitMove(S, T, mo.mv, who, tgt, msgs);
    else this.statusMove(S, T, mo.ko, who, tgt, msgs);
    S.lastK = k; S.lastKo = mo.ko;
    if (/^choice/.test(S.panel.itemSel.value) && S.lock < 0) S.lock = k;
  }
  if (before[S.i] > 0 && S.hp <= 0) msgs.push(jo(who, "은/는") + " 쓰러졌다!");
  this.acted[S.i] = true;
  this.checkEnd(msgs);
  this.faintNotes(before, msgs);
  // 기술 이름 먼저, 맞는 순간 HP 바와 나머지 메시지
  this.busy = true;
  this.msg.textContent = msgs[0];
  this.sides.forEach(function (X) { X.moveBox.querySelectorAll("button").forEach(function (b) { b.disabled = true; }); });
  this.anim(S.mon, can && mo.mv ? (S.i === 0 ? "lunge-me" : "lunge-foe") : "buff");
  setTimeout(function () {
    self.say(msgs);
    if (hit >= 0) { self.anim(T.mon, "hit"); T.pop.textContent = hit > 0 ? "-" + hit : "0"; self.anim(T.pop, "show"); }
    self.sides.forEach(function (X) { self.syncHp(X); });
    self.render();
  }, 300);
  setTimeout(function () { self.busy = false; self.render(); }, 950);
};
// ── 상대 봇 (하: 대부분 무작위 · 중: 가장 아픈 기술 · 상: 속도·상성까지 보고 변화기·교체도 씀) ──
var BOT_PRIO = { "방어": 4, "판별": 4, "킹실드": 4, "니들가드": 4, "토치카": 4, "블로킹": 4, "실크트랩": 4, "버티기": 4, "와이드가드": 3, "도우미": 5, "분노가루": 2, "날따름": 2, "트릭룸": -7, "울부짖기": -6 };
BattleTab.prototype.botLevel = function () { return +this.botSel.value || 0; };
BattleTab.prototype.prioOf = function (S, mo) {
  if (!mo) return 0;
  if (mo.mv) return mo.mv.prio || 0;
  return (BOT_PRIO[mo.ko] || 0) + (S.panel.abilSel.value === "prankster" ? 1 : 0);
};
// 같은 우선도면 빠른 쪽 (트릭룸이면 느린 쪽), 동속은 null
BattleTab.prototype.faster = function (X, Y) {
  var a = this.speed(X), b = this.speed(Y);
  if (a === b) return null;
  return (a > b) !== this.trChk.checked ? X : Y;
};
BattleTab.prototype.goesFirst = function (S, ps, T, pt) {
  if (ps !== pt) return ps > pt;
  return this.faster(S, T) === S;
};
// 벤치 포켓몬까지 계산용 CalcSide로 (들어오면 랭크 0)
BattleTab.prototype.memberSide = function (S, k) {
  if (k === S.active) return this.calcSide(S, true);
  var mem = S.team[k], s = new CalcSide(), o = mem.snap, i;
  if (o) { var x = o.side; s.form = x.form; s.ability = x.ability; s.item = x.item; s.status = x.status; s.nature = x.nature; s.sp = x.sp.slice(); }
  else s = monCalcSide(mem.m);
  var max = s.maxHp(), cur = o ? Math.max(1, Math.min(max, o.hp)) : max;
  s.hpPct = cur >= max ? 100 : Math.max(1, Math.floor(cur * 100 / max));
  s.curHp = function () { return cur; };
  return s;
};
BattleTab.prototype.memberMoves = function (S, k) {
  var self = this;
  if (k === S.active) return [0, 1, 2, 3].map(function (q) { return self.getMove(S, q); }).filter(Boolean);
  var o = S.team[k].snap;
  return (o ? o.moves.map(function (v) {
    if (!v) return null;
    if (v.charAt(0) !== "m") return { ko: v.slice(2) };
    var mv = CalcData.moves[+v.slice(2)]; return mv ? { mv: mv, ko: mv.ko } : null;
  }) : S.team[k].m.moves.map(function (ko) { var mv = CalcData.moveByKo[ko]; return mv ? { mv: mv, ko: ko } : { ko: ko }; })).filter(Boolean);
};
// 피해를 받는 쪽 남은 HP 대비 % (평균·최소·최대)
BattleTab.prototype.dmgPct = function (a, d, mv, defX) {
  var r = DamageCalc.run(a, d, mv, this.field(defX));
  if (r.error !== null) return { avg: 0, min: 0, max: 0 };
  var hp = d.curHp();
  return { avg: (r.minTotal + r.maxTotal) / 2 / hp * 100, min: r.minTotal / hp * 100, max: r.maxTotal / hp * 100 };
};
// X 쪽 kx번이 Y 쪽 ky번에게 쓸 수 있는 가장 아픈 공격기
BattleTab.prototype.bestHit = function (X, kx, Y, ky) {
  var self = this, a = this.memberSide(X, kx), d = this.memberSide(Y, ky), best = { avg: 0, min: 0, max: 0, mo: null, prio: 0 };
  this.memberMoves(X, kx).forEach(function (mo) {
    if (!mo.mv) return;
    var p = self.dmgPct(a, d, mo.mv, Y);
    if (p.avg > best.avg) best = { avg: p.avg, min: p.min, max: p.max, mo: mo, prio: mo.mv.prio || 0 };
  });
  return best;
};
BattleTab.prototype.boostSum = function (X) { var n = 0; for (var i = 1; i < 6; i++) n += clampInt(X.panel.boostIn[i], -6, 6, 0); return n; };
BattleTab.prototype.botScore = function (B, A, mo, lv, foe) {
  var hp = B.hp / B.max * 100, foeMax = foe.avg * B.hp / B.max, safe = foeMax < 35, tAb = A.panel.abilSel.value, bench = this.benchAlive(A), ko = mo.ko;
  if (mo.mv) {
    var mv = mo.mv;
    if ((mv.id === "fakeout" || mv.id === "firstimpression") && B.out > 0) return -1;
    var p = this.dmgPct(this.calcSide(B, true), this.calcSide(A, true), mv, A), s = Math.min(p.avg, 100);
    if (A.sub > 0 && mv.flags.indexOf("s") < 0 && !subPass(B.panel.abilSel.value)) s = Math.min(s, 30);
    else if (p.min >= 100) s = 130 + (mv.prio > 0 ? 20 : 0);
    else if (p.max >= 100) s = 105;
    if (mv.acc > 0) s *= mv.acc / 100;
    if (mv.id === "fakeout" && B.out === 0 && p.min < 100) s = Math.max(s, 45);
    if (lv >= 3) {
      if (foe.min >= 100 && !this.goesFirst(B, mv.prio || 0, A, foe.prio) && p.min < 100) s *= 0.4; // 내가 먼저 쓰러짐
      if ((BS_RECOIL[mv.id] || BS_HPCOST[mv.id]) && p.min < 100) s -= 6;
      if (BS_AFTER[mv.id] && Object.keys(BS_AFTER[mv.id]).some(function (x) { return BS_AFTER[mv.id][x] < 0; }) && p.min < 100) s -= 4;
      if (BS_SELFKO[mv.id] && !(p.min >= 100 && hp < 40)) s -= 50;
      if (BS_RECHARGE[mv.id] && p.min < 100) s -= 20;
      if (BS_PIVOT[mv.id] && this.benchAlive(B) > 0 && foeMax > 50) s += 12;
      if (mv.id === "fakeout" && B.out === 0 && p.min < 100) s = Math.max(s, 55);
    }
    return s;
  }
  var st = A.panel.statusSel.value, phys = foe.mo && foe.mo.mv.cls === 2, slower = this.faster(B, A) === A;
  if (A.hp <= 0) return BS_SELF[ko] ? 20 : 0;
  if (BS_DOUBLES.indexOf(ko) >= 0) return 0;
  if (BS_SELF[ko]) {
    var up = BS_SELF[ko], atkLv = Math.max(clampInt(B.panel.boostIn[1], -6, 6, 0), clampInt(B.panel.boostIn[3], -6, 6, 0));
    var offense = (up[1] || 0) + (up[3] || 0) + (up[5] || 0) > 0;
    if (hp > 55 && safe && (!offense || atkLv < 4)) return lv >= 3 ? 70 : 60;
    return hp > 70 && foeMax < 50 ? 30 : 5;
  }
  if (ko in BS_HEAL) {
    var amt = (BS_HEAL[ko] < 0 ? 50 : BS_HEAL[ko] * 100);
    return hp < 50 && foeMax < amt ? 75 : hp < 60 ? 35 : 0;
  }
  if (ko === "잠자기") return hp < 40 && foeMax < 90 ? 60 : 0;
  if (BS_AIL[ko]) {
    var ail = BS_AIL[ko][0];
    if (A.sub || tAb === "goodasgold" || tAb === "magicbounce" || this.noStatus(A, ail, BS_AIL[ko][1])) return 0;
    if (BS_POWDER.indexOf(ko) >= 0 && tAb === "overcoat") return 0;
    var base = ail === "slp" ? 65 : ail === "brn" ? (phys ? 62 : 30) : ail === "par" ? (slower ? 58 : 30) : 45;
    return base * (BS_ACC[ko] ? BS_ACC[ko] / 100 : 1);
  }
  if (ko === "하품") return A.yawn || A.sub || this.noStatus(A, "slp") ? 0 : 42;
  if (ko === "씨뿌리기") return A.seed || A.sub || A.form.types.indexOf(4) >= 0 ? 0 : 35;
  if (BS_HAZARD.indexOf(ko) >= 0) {
    var f = A.fx, done = ko === "스텔스록" ? f.rocks : ko === "압정뿌리기" ? f.spikes >= 3 : ko === "독압정" ? f.tspikes >= 2 : f.web;
    if (done || bench <= 0 || tAb === "magicbounce") return 0;
    return 30 + bench * 4 + (this.turn <= 2 ? 10 : 0) - (safe ? 0 : 15) - (ko === "압정뿌리기" ? f.spikes * 12 : ko === "독압정" ? f.tspikes * 15 : 0);
  }
  if (BS_PROTECT.indexOf(ko) >= 0 || ko === "버티기") {
    if (ko === "와이드가드" || B.protN) return 0;
    var stall = st === "psn" || st === "tox" || st === "brn" || A.seed || A.perish || B.fx.wish || (A.yawn === 1);
    return lv >= 3 && stall ? 50 : 6;
  }
  if (ko === "순풍") return this.twChk[B.i].checked ? 0 : slower ? 50 : 12;
  if (ko === "트릭룸") return this.trChk.checked ? (slower ? 0 : 40) : (this.faster(B, A) === A ? 55 : 0);
  if (BS_WALL[ko]) {
    var wk = BS_WALL[ko][0];
    if (B.panel[wk].checked || (wk === "aurora" && this.weatherSel.value !== "snow")) return 0;
    return (wk === "reflect" && phys) || (wk === "light" && !phys) || wk === "aurora" ? 45 : 10;
  }
  if (BS_WEATHER[ko]) return this.weatherSel.value === BS_WEATHER[ko] ? 0 : 25;
  if (BS_TERRAIN[ko]) return this.terrainSel.value === BS_TERRAIN[ko] ? 0 : 25;
  if (BS_FOE[ko]) {
    if (A.sub || tAb === "goodasgold" || ko === "뽐내기" || NO_DROP.indexOf(tAb) >= 0) return 0;
    return ko === "막말내뱉기" && this.benchAlive(B) > 0 ? 38 : 25;
  }
  var foeStatus = this.memberMoves(A, A.active).some(function (x) { return !x.mv; });
  if (ko === "도발") return A.taunt || tAb === "oblivious" ? 0 : foeStatus ? 40 : 8;
  if (ko === "앙코르") return A.enc || A.lastK < 0 ? 0 : (this.getMove(A, A.lastK) && !this.getMove(A, A.lastK).mv ? 58 : 15);
  if (ko === "대타출동") return !B.sub && hp > 50 && safe ? 40 : 0;
  if (ko === "트릭") return /^choice/.test(B.panel.itemSel.value) && !/^choice/.test(A.panel.itemSel.value) && !A.panel.itemSel.disabled ? 48 : 0;
  if (ko === "희망사항") return !B.fx.wish && hp < 70 ? 45 : 0;
  if (ko === "울부짖기") return bench > 0 && (this.boostSum(A) > 0 || A.sub) ? 62 : 4;
  if (ko === "흑안개") return this.boostSum(A) > 1 ? 62 : 0;
  if (ko === "뒤집어엎기") return this.boostSum(A) > 1 ? 55 : 0;
  if (ko === "자기암시") return this.boostSum(A) > 1 ? 45 : 0;
  if (ko === "아픔나누기") return A.hp > B.hp * 1.5 ? 50 : 0;
  if (ko === "힘흡수") return hp < 70 ? 45 : 15;
  if (ko === "길동무") return B.lastKo !== "길동무" && foe.min >= 100 && this.faster(B, A) === B ? 70 : 0;
  if (ko === "치유소원" || ko === "추억의선물") return hp < 25 && this.benchAlive(B) > 0 ? 40 : 0;
  if (ko === "배턴터치") return this.boostSum(B) > 0 && this.benchAlive(B) > 0 ? 45 : 0;
  if (ko === "꼬리자르기") return this.benchAlive(B) > 0 && hp > 55 ? 35 : 0;
  if (ko === "썰렁개그") return this.weatherSel.value === "snow" ? 10 : 22;
  if (ko === "소울비트") return hp > 50 && safe ? 55 : 0;
  if (ko === "정리정돈") return safe ? 45 : 10;
  if (ko === "멸망의노래") return 5;
  return 3;
};
// 교체해 들어올 포켓몬: 내가 많이 때리고, 덜 맞고, 빠를수록
BattleTab.prototype.botPick = function () {
  var self = this, B = this.sides[1], A = this.sides[0], lv = this.botLevel(), best = -1, bv = -1e9;
  B.team.forEach(function (mem, k) {
    if (k === B.active || self.memberHp(B, k)[0] <= 0) return;
    if (lv <= 1) { if (best < 0) best = k; return; }
    var v = 0;
    if (A.hp > 0) {
      var own = self.bestHit(B, k, A, A.active), inc = self.bestHit(A, A.active, B, k), cs = self.memberSide(B, k);
      v = Math.min(own.avg, 100) - Math.min(inc.avg, 100) * 0.8;
      if (cs.speed(self.field(null)) > self.speed(A) !== self.trChk.checked) v += 15;
    }
    v += self.memberHp(B, k)[0] / self.memberHp(B, k)[1] * 10;
    if (v > bv) { bv = v; best = k; }
  });
  return best;
};
// 상: 먼저 쓰러질 판인데 버틸 포켓몬이 있으면 교체
BattleTab.prototype.botSwitch = function (bestScore) {
  var self = this, B = this.sides[1], A = this.sides[0];
  if (this.benchAlive(B) <= 0 || A.hp <= 0) return -1;
  var foe = this.bestHit(A, A.active, B, B.active);
  var doomed = foe.min >= 100 && bestScore < 100, bad = foe.avg > 70 && bestScore < 30;
  if (!doomed && !bad) return -1;
  var pick = -1, low = 1e9;
  B.team.forEach(function (mem, k) {
    if (k === B.active || self.memberHp(B, k)[0] <= 0) return;
    var inc = self.bestHit(A, A.active, B, k).avg * self.memberHp(B, k)[0] / self.memberHp(B, k)[1];
    if (B.fx.rocks) inc += 12;
    if (inc < low) { low = inc; pick = k; }
  });
  return low < 45 ? pick : -1;
};
BattleTab.prototype.botChoice = function () {
  var self = this, B = this.sides[1], A = this.sides[0], lv = this.botLevel(), usable = [];
  for (var q = 0; q < 4; q++) { var mo = this.getMove(B, q); if (mo && !this.why(B, q, mo)) usable.push({ k: q, mo: mo }); }
  B.megaOn = false;
  if (!usable.length) return { skip: true };
  B.megaOn = this.canMega(B) && (lv >= 2 || Math.random() < 0.7);
  if (lv <= 1 && Math.random() < 0.7) return { k: usable[Math.floor(Math.random() * usable.length)].k };
  var foe = this.bestHit(A, A.active, B, B.active);
  var scored = usable.map(function (u) { return { k: u.k, s: self.botScore(B, A, u.mo, lv, foe) }; }).sort(function (x, y) { return y.s - x.s; });
  if (lv >= 3) { var sw = this.botSwitch(scored[0].s); if (sw >= 0) { B.megaOn = false; return { sw: sw }; } }
  if (lv === 2 && scored.length > 1 && scored[1].s > 0 && Math.random() < 0.15) return { k: scored[1].k };
  return { k: scored[0].k };
};
// 한 턴: 교체 → 우선도 → 스피드(트릭룸이면 반대) → 동속은 무작위, 턴 넘기기는 맨 뒤
BattleTab.prototype.turnOrder = function (list) {
  var self = this;
  function rank(e) { return e.c.skip ? -99 : e.c.sw != null ? 99 : e.c.mega ? 98 : self.prioOf(e.S, self.getMove(e.S, e.c.k)); }
  return list.slice().sort(function (x, y) {
    var a = rank(x), b = rank(y);
    if (a !== b) return b - a;
    var f = self.faster(x.S, y.S);
    return f === x.S ? -1 : f === y.S ? 1 : (x.tie || 0) - (y.tie || 0);
  });
};
BattleTab.prototype.playTurn = function (c) {
  if (this.busy || this.seq || !this.ready) return;
  var A = this.sides[0], B = this.sides[1];
  if (!c.skip && A.hp <= 0) return;
  if (c.k != null && this.why(A, c.k, this.getMove(A, c.k))) return;
  if (c.sw != null && (c.sw === A.active || !A.team[c.sw] || this.memberHp(A, c.sw)[0] <= 0 || this.acted[0])) return;
  if (c.k == null) A.megaOn = false;
  var list = [{ S: A, c: c, tie: Math.random() }];
  if (B.hp > 0 && !this.acted[1]) list.push({ S: B, c: this.botChoice(), tie: Math.random() });
  else B.megaOn = false;
  var turn = this.turn, gen = this.gen;
  this.plan = [c, list[1] ? list[1].c : null];
  list.slice().forEach(function (e) { if (e.c.k != null && e.S.megaOn) list.push({ S: e.S, c: { mega: true }, tie: e.tie }); });
  list = this.turnOrder(list).map(function (e) { e.turn = turn; e.gen = gen; return e; });
  this.seq = true; this.render();
  this.runSteps(list);
};
BattleTab.prototype.runSteps = function (list) {
  var self = this;
  if (!list.length) return this.finishSeq();
  var e = list.shift(), S = e.S, c = e.c, did = false;
  if (e.gen !== this.gen) return; // 그 사이 새 배틀·초기화
  if (this.turn === e.turn && S.hp > 0 && !this.acted[S.i]) {
    if (c.skip) { this.acted[S.i] = true; var m = []; this.checkEnd(m); if (m.length) this.say(m); this.render(); }
    else if (c.sw != null) did = this.switchTo(S, c.sw);
    else if (c.mega) did = this.doMega(S);
    else { this.act(S, c.k, true); did = this.busy; }
  }
  setTimeout(function () {
    if (e.gen !== self.gen) return;
    var A = self.sides[0], B = self.sides[1], next = function () { self.runSteps(list); };
    // 유턴·배턴터치 등: 봇은 바로 고르고, 내 쪽은 팀 아이콘을 누를 때까지 기다림
    if (B.pivot && B.hp > 0 && self.benchAlive(B) > 0) { self.switchTo(B, self.botPick()); setTimeout(next, 1050); return; }
    if (A.pivot && A.hp > 0 && self.benchAlive(A) > 0) { self.resumeFn = next; self.render(); return; }
    next();
  }, did ? 1050 : 0);
};
BattleTab.prototype.finishSeq = function () {
  this.seq = false; this.resumeFn = null; this.plan = null;
  this.render();
  this.botFollow();
};
// 봇 포켓몬이 쓰러지면 알아서 다음 포켓몬을 냄
BattleTab.prototype.botFollow = function () {
  var self = this, B = this.sides[1];
  if (!this.botLevel() || B.hp > 0 || this.aliveCount(B) <= 0 || this.followT) return;
  this.followT = true; this.seq = true; this.render();
  var gen = this.gen;
  setTimeout(function () {
    self.followT = false;
    if (gen !== self.gen) return;
    self.seq = false;
    if (self.sides[1].hp <= 0) self.switchTo(self.sides[1], self.botPick());
    self.botFollow();
  }, 900);
};
BattleTab.prototype.clickMove = function (S, k) {
  if (this.seq || this.pendingSel) return;
  if (!this.botLevel()) {
    if (S.megaOn && !this.busy && this.ready && !this.why(S, k, this.getMove(S, k)) && this.doMega(S)) {
      var self = this, gen = this.gen;
      this.busy = true; this.render();
      setTimeout(function () { self.busy = false; if (gen === self.gen) self.act(S, k); }, 1050);
      return;
    }
    return this.act(S, k);
  }
  if (S.i === 0) this.playTurn({ k: k });
};
BattleTab.prototype.clickTeam = function (S, k) {
  if (this.busy || this.pendingSel) return;
  var bot = this.botLevel();
  if (bot && S.i === 1) return;
  if (this.seq) {
    if (S.pivot && this.resumeFn && this.switchTo(S, k)) { var f = this.resumeFn; this.resumeFn = null; setTimeout(f, 1050); }
    return;
  }
  if (bot && S.hp > 0 && !S.pivot) return this.playTurn({ sw: k });
  this.switchTo(S, k);
  if (bot) this.botFollow();
};
BattleTab.prototype.clickSkip = function () {
  if (this.seq || this.pendingSel) return;
  if (this.botLevel() && this.sides[1].hp > 0 && !this.acted[1]) return this.playTurn({ skip: true });
  this.skipTurn();
};
// ── 선출 (포켓몬 챔피언스처럼 6마리 중 싱글 3마리 · 더블 4마리) ──
function monCalcSide(m) {
  var s = new CalcSide(), i;
  s.form = CalcData.formFor(m) || CalcData.formByKey.garchomp;
  var nat = NATURES.indexOf(m.nature); s.nature = nat >= 0 ? nat : 12;
  for (i = 0; i < 6; i++) s.sp[i] = Math.max(0, Math.min(32, m.sp[i]));
  s.ability = CalcData.abilityByKo[m.activeAbility()] || s.form.abilities[0] || "";
  s.item = CalcData.stoneFor(s.form) || (m.item.length ? CalcData.itemByKo[m.item] || "" : "");
  s.status = m.item === "화염구슬" ? "brn" : m.item === "맹독구슬" ? "tox" : "";
  return s;
}
BattleTab.prototype.pickCount = function (f) { return f === "D" ? 4 : 3; };
// m이 상대 f에게 줄 수 있는 가장 큰 피해 % (둘 다 HP 가득 · 랭크 0)
BattleTab.prototype.monHit = function (m, f, defX) {
  var self = this, a = monCalcSide(m), d = monCalcSide(f), best = 0;
  m.moves.forEach(function (ko) { var mv = CalcData.moveByKo[ko]; if (mv) best = Math.max(best, self.dmgPct(a, d, mv, defX).avg); });
  return Math.min(100, best);
};
// 봇 선출: 하 = 무작위 · 중 = 추천 선출 · 상 = 내 파티 6마리 상대로 상성 점수가 높은 순
BattleTab.prototype.botSelect = function (d, foe, n) {
  var self = this, lv = this.botLevel(), team = d.team.slice(), B = this.sides[1];
  if (lv <= 1) {
    for (var i = team.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = team[i]; team[i] = team[j]; team[j] = t; }
    return team.slice(0, n);
  }
  if (lv === 2) {
    var order = d.picks.map(function (nm) { return team.filter(function (m) { return m.name === nm; })[0]; }).filter(Boolean);
    team.forEach(function (m) { if (order.indexOf(m) < 0) order.push(m); });
    return order.slice(0, n);
  }
  var fld = this.field(null);
  var scored = team.map(function (m) {
    var v = 0, ms = monCalcSide(m), sp = ms.speed(fld);
    foe.team.forEach(function (f) {
      v += self.monHit(m, f, self.sides[0]) - 0.7 * self.monHit(f, m, B);
      if (sp > monCalcSide(f).speed(fld)) v += 8;
    });
    if (d.picks.indexOf(m.name) >= 0) v += 15;
    return { m: m, v: v };
  }).sort(function (x, y) { return y.v - x.v; });
  return scored.slice(0, n).map(function (x) { return x.m; });
};
BattleTab.prototype.startSelect = function (dA, dB, f) {
  var self = this, n = this.pickCount(f), chosen = [], close = null, cards = [];
  this.pendingSel = { a: dA, b: dB, f: f };
  this.render();
  function monCard(m, foe) {
    var fm = startForm(m), src = fm && CalcData.hasSprite(fm.spriteId) ? spriteUrl(fm.spriteId) : monSprite(m), st = megaBase(m) ? CalcData.stoneFor(CalcData.formFor(m)) : "";
    var el = h(foe ? "div" : "button", foe ? { class: "cdl-selmon foe" } : { class: "cdl-selmon", type: "button" }, [
      h("span", { class: "no" }), src ? img(src, "", "") : null, h("b", null, fm ? fm.name : m.name),
      h("span", { class: "ty" }, fm ? fm.types.map(typeChip) : []),
      st ? h("span", { class: "it mega" }, "💎 " + CalcData.itemName(st)) : foe ? null : h("span", { class: "it" }, m.item.length ? m.item : "도구 없음")]);
    return el;
  }
  var info = h("div", { class: "cdl-selinfo" });
  var go = h("button", { class: "cdl-btn green", type: "button", onclick: start }, "배틀 시작");
  function refresh() {
    cards.forEach(function (c) {
      var at = chosen.indexOf(c.m);
      c.el.classList.toggle("on", at >= 0);
      c.el.querySelector(".no").textContent = at >= 0 ? at === 0 ? "선봉" : String(at + 1) : "";
    });
    info.textContent = chosen.length ? chosen.map(function (m, i) { return (i === 0 ? "선봉 " : i + 1 + "번 ") + startName(m); }).join(" → ") + (chosen.length < n ? " · " + (n - chosen.length) + "마리 더" : "")
      : "누른 순서대로 나갑니다. 처음 누른 포켓몬이 선봉입니다.";
    go.disabled = chosen.length !== n;
  }
  var mine = h("div", { class: "cdl-selgrid" });
  dA.team.forEach(function (m) {
    var el = monCard(m, false);
    el.addEventListener("click", function () {
      var at = chosen.indexOf(m);
      if (at >= 0) chosen.splice(at, 1); else if (chosen.length < n) chosen.push(m);
      refresh();
    });
    cards.push({ m: m, el: el }); mine.appendChild(el);
  });
  var foes = h("div", { class: "cdl-selgrid" }, dB.team.map(function (m) { return monCard(m, true); }));
  function recommend() {
    chosen = dA.picks.map(function (nm) { return dA.team.filter(function (m) { return m.name === nm; })[0]; }).filter(Boolean).slice(0, n);
    dA.team.forEach(function (m) { if (chosen.length < n && chosen.indexOf(m) < 0) chosen.push(m); });
    refresh();
  }
  function start() {
    if (chosen.length !== n) return;
    close();
    self.beginPicked(dA, chosen.slice(), dB, self.botSelect(dB, dA, n), f);
  }
  var body = h("div", { class: "cdl-sel" }, [
    h("div", { class: "cdl-selh" }, ["상대 파티 「" + dB.title + "」 — 이 중 " + n + "마리가 나옵니다 (봇 · " + ["", "하", "중", "상"][this.botLevel()] + ")"]), foes,
    h("div", { class: "cdl-selh" }, ["내 파티 「" + dA.title + "」 — " + n + "마리를 고르세요"]), mine,
    h("div", { class: "cdl-selbar" }, [info, h("button", { class: "cdl-btn small ghost", type: "button", onclick: recommend }, "★ 추천 선출로"), go])
  ]);
  close = modal("선출 — 6마리 중 " + n + "마리 (" + (f === "D" ? "더블" : "싱글") + ")", body);
  refresh();
};
BattleTab.prototype.beginPicked = function (dA, pA, dB, pB, f) {
  var self = this;
  f = f || (dA.format === "D" ? "D" : "S");
  this.ready = false;
  this.fmtSel.value = f; this.weatherSel.value = ""; this.terrainSel.value = ""; this.trChk.checked = false;
  this.accChk.checked = true; this.critChk.checked = false; this.rollSel.value = "rand";
  this.setTeam(this.sides[0], dA, pA);
  this.setTeam(this.sides[1], dB, pB);
  this.freshBattle();
  this.pendingSel = null; this.peek = false;
  this.ready = true;
  clear(this.log);
  var msgs = ["배틀 시작! 내 선출 " + pA.map(startName).join(" · ") + " vs 상대 파티 「" + dB.title + "」. 가랏! " + this.sides[0].form.name + "! 상대는 " + jo(this.sides[1].form.name, "을/를") + " 내보냈다!"];
  this.enterBoth(msgs);
  this.say(msgs);
  this.sides.forEach(function (X) { self.syncHp(X); });
  this.render();
};
// 선출 대기 · 승패 화면
BattleTab.prototype.renderOver = function () {
  var self = this, A = this.sides[0], B = this.sides[1], o = this.overEl;
  clear(o);
  var party = A.deck && B.deck && this.botLevel(), lost = party && !this.aliveCount(A), won = party && !this.aliveCount(B);
  if (this.pendingSel) {
    var p = this.pendingSel;
    o.appendChild(h("b", null, "선출 중"));
    o.appendChild(h("div", null, "6마리 중 " + this.pickCount(p.f) + "마리를 고르면 배틀이 시작됩니다."));
    o.appendChild(h("div", { class: "btns" }, h("button", { class: "cdl-btn green", type: "button", onclick: function () { self.startSelect(p.a, p.b, p.f); } }, "선출 화면 열기")));
  } else if (won || lost) {
    o.appendChild(h("b", null, won && lost ? "무승부" : won ? "🏆 승리!" : "패배…"));
    o.appendChild(h("div", null, (won ? "상대 파티를 모두 쓰러뜨렸습니다." : "내 포켓몬이 모두 쓰러졌습니다.") + " " + Math.max(1, this.turn - (this.acted[0] || this.acted[1] ? 0 : 1)) + "턴 만에"));
    o.appendChild(h("div", { class: "btns" }, [
      h("button", { class: "cdl-btn green", type: "button", onclick: function () { self.startSelect(A.deck, B.deck, self.fmtSel.value); } }, "같은 상대와 다시 (선출부터)"),
      h("button", { class: "cdl-btn", type: "button", onclick: function () { self.startSelect(A.deck, self.randomDeck(self.fmtSel.value), self.fmtSel.value); } }, "새 상대와 배틀")]));
  }
  o.classList.toggle("show", o.childNodes.length > 0);
};
BattleTab.prototype.preview = function (T, r) {
  T.lossA.style.width = "0"; T.lossB.style.width = "0"; T.hpText.textContent = T.baseText || "";
  if (!r || r.error !== null || T.hp <= 0) return;
  var mx = T.max, hp = T.hp, a = Math.min(hp, r.minTotal), b = Math.min(hp, r.maxTotal);
  T.lossA.style.left = (hp - a) / mx * 100 + "%"; T.lossA.style.width = a / mx * 100 + "%";
  T.lossB.style.left = (hp - b) / mx * 100 + "%"; T.lossB.style.width = (b - a) / mx * 100 + "%";
  T.hpText.textContent = "남는 HP " + (hp - b === hp - a ? hp - a : (hp - b) + "~" + (hp - a)) + " / " + mx + " (" + ((hp - b) / mx * 100).toFixed(1) + "~" + ((hp - a) / mx * 100).toFixed(1) + "%)";
};
function effTag(e) { return e >= 4 ? " · 효과 굉장 ×4" : e >= 2 ? " · 효과 굉장 ×2" : e > 0 && e <= 0.25 ? " · 효과 별로 ×0.25" : e > 0 && e < 1 ? " · 효과 별로 ×0.5" : ""; }
BattleTab.prototype.renderBox = function (S) {
  var fm = S.form; if (!fm) return;
  if (CalcData.hasSprite(fm.spriteId)) { var u = spriteUrl(fm.spriteId); if (S.pic.getAttribute("src") !== u) S.pic.src = u; S.pic.style.visibility = ""; } else S.pic.style.visibility = "hidden";
  S.nameEl.textContent = fm.name;
  var st = S.panel.statusSel.value;
  S.stEl.textContent = st ? ST_CHIP[st][0] : ""; S.stEl.style.background = st ? ST_CHIP[st][1] : ""; S.stEl.style.display = st ? "" : "none";
  var it = S.panel.itemSel.value || (S.mega && S.mega.base === S.form ? S.mega.stone : "");
  if (it && CalcData.hasIcon(it)) { S.itemEl.src = iconUrl(it); S.itemEl.style.visibility = ""; S.itemEl.title = CalcData.itemName(it); } else S.itemEl.style.visibility = "hidden";
  var p = S.max ? S.hp / S.max * 100 : 0;
  S.fill.style.width = p + "%"; S.fill.style.background = p > 50 ? "#3fae63" : p > 20 ? "#e0b400" : "#d9534f";
  S.baseText = S.hp + " / " + S.max + " (" + p.toFixed(1) + "%)";
  var b = [];
  for (var i = 1; i < 6; i++) { var v = clampInt(S.panel.boostIn[i], -6, 6, 0); if (v) b.push(STAT[i] + (v > 0 ? "+" : "") + v); }
  var f = S.fx, turns = function (n) { return n ? " " + n + "턴" : ""; };
  ["reflect", "light", "aurora"].forEach(function (k) { if (S.panel[k].checked) b.push(WALL_KO[k] + turns(f.walls[k])); });
  if (this.twChk[S.i].checked) b.push("순풍" + turns(f.tw)); if (S.protect) b.push(S.protect === "wide" ? "와이드가드" : "방어 중"); if (S.endure) b.push("버티기");
  if (S.sub) b.push("대타 " + S.sub); if (S.recharge) b.push("반동 중"); if (S.flash) b.push("불꽃 위력 UP"); if (S.seed) b.push("씨뿌리기"); if (S.curse) b.push("저주"); if (S.yawn) b.push("하품");
  if (S.perish) b.push("멸망 " + Math.min(3, S.perish)); if (S.taunt) b.push("도발" + turns(S.taunt)); if (S.conf) b.push("혼란"); if (S.enc) b.push("앙코르" + turns(S.enc.n));
  var lk = this.lockOf(S), lm = lk >= 0 ? this.getMove(S, lk) : null; if (lm) b.push("고정: " + lm.ko);
  if (f.rocks) b.push("스텔스록"); if (f.spikes) b.push("압정×" + f.spikes); if (f.tspikes) b.push("독압정×" + f.tspikes); if (f.web) b.push("끈적끈적네트"); if (f.wish) b.push("소원");
  S.boostEl.textContent = b.join(" · ");
  S.mon.classList.toggle("down", S.hp <= 0);
  this.preview(S, null);
};
BattleTab.prototype.renderMoves = function (S) {
  var self = this, T = this.sides[1 - S.i], a = this.calcSide(S, true), d = this.calcSide(T, true), f = this.field(T), botSide = S.i === 1 && this.botLevel() > 0;
  clear(S.moveHead).appendChild(document.createTextNode((S.i === 0 ? "내 " : "상대 ") + S.form.name + "의 기술 → " + (S.i === 0 ? "상대 " : "") + T.form.name +
    (botSide ? " — 봇(" + ["", "하", "중", "상"][this.botLevel()] + ")이 조작 · 내가 고르면 동시에 고름" : "") +
    (botSide ? "" : S.hp <= 0 ? (this.aliveCount(S) ? " — 쓰러짐 (위 팀에서 교체)" : " — 쓰러져서 쓸 수 없음")
      : S.pivot && this.benchAlive(S) > 0 ? " — 위 팀에서 교체할 포켓몬을 고르세요"
      : T.hp <= 0 ? (this.aliveCount(T) ? " — 상대가 쓰러짐 (상대 팀에서 다음 포켓몬 선택)" : " — 상대가 쓰러짐 (HP·상태 초기화로 다시)")
      : this.acted[S.i] ? " — 이번 턴 행동 끝 (반대쪽 기술을 고르거나 ⏭ 턴 넘기기)" : "")));
  clear(S.moveBox);
  if (botSide && !this.peek) {
    S.moveBox.appendChild(h("button", { class: "cdl-btn small ghost cdl-peek", type: "button", onclick: function () { self.peek = true; self.render(); } }, "🔍 상대 기술 엿보기 (연습용)"));
    return;
  }
  if (!botSide && this.canMega(S)) {
    var mOn = !!S.megaOn, mb = h("button", { class: "cdl-megabtn" + (mOn ? " on" : ""), type: "button", "aria-pressed": mOn ? "true" : "false",
      title: "켜고 기술을 고르면 그 턴 맨 처음(교체 다음)에 " + jo(S.mega.form.name, "으로/로") + " 메가진화합니다. 한 배틀에 1마리만 할 수 있습니다.",
      onclick: function () { S.megaOn = !S.megaOn; self.render(); } }, [
      CalcData.hasIcon(S.mega.stone) ? img(iconUrl(S.mega.stone), "", "") : null,
      h("b", null, mOn ? "메가진화 ON" : "메가진화"),
      h("span", null, mOn ? "기술을 고르면 " + jo(S.mega.form.name, "으로/로") + " 메가진화 · 아래 수치는 메가진화 후 기준" : "→ " + S.mega.form.name + " (한 배틀에 1번)")]);
    mb.disabled = this.busy || this.seq || this.acted[S.i] || !!S.pivot || T.hp <= 0;
    S.moveBox.appendChild(mb);
  }
  for (var k = 0; k < 4; k++) {
    var mo = this.getMove(S, k), btn, r = null;
    if (!mo) { btn = h("button", { class: "cdl-mv empty" }, "—"); btn.disabled = true; S.moveBox.appendChild(btn); continue; }
    if (mo.mv) {
      var mv = mo.mv;
      r = DamageCalc.run(a, d, mv, f);
      // 상성 강조: ×4·×2 굉장 / 별로 / 효과 없음
      var eff = r.error === null ? (r.eff >= 4 ? "se se4" : r.eff >= 2 ? "se" : r.eff > 0 && r.eff < 1 ? "nve" : "") : r.eff === 0 ? "imm" : "";
      var effBadge = eff === "se se4" ? "▲▲ 효과 굉장 ×4" : eff === "se" ? "▲ 효과 굉장 ×2" : eff === "nve" ? "▼ 별로 ×" + (r.eff <= 0.25 ? "0.25" : "0.5") : eff === "imm" ? "✕ 효과 없음" : "";
      var kids = [
        effBadge ? h("div", { class: "cdl-effb" }, effBadge) : null,
        h("div", { class: "top" }, [h("b", null, mv.ko), typeChip(mv.type), h("span", { class: "cls" }, mv.cls === 2 ? "물리" : "특수")]),
        h("div", { class: "sub" }, "위력 " + (mv.power > 0 ? mv.power : "변동") + " · 명중 " + (mv.acc > 0 ? mv.acc : "-") + (mv.prio ? " · 우선도 " + (mv.prio > 0 ? "+" : "") + mv.prio : "") +
          (mv.spread ? " · 범위" : "") + (mv.maxHits > 1 ? " · " + mv.minHits + "~" + mv.maxHits + "회" : "") + (mv.flags.indexOf("c") >= 0 ? " · 접촉" : "")), secText(mv.id) ? h("div", { class: "sub fx" }, "✦ " + secText(mv.id)) : null];
      if (r.error !== null) kids.push(h("div", { class: "dmg none" }, r.error));
      else if (T.hp <= 0) kids.push(h("div", { class: "dmg none" }, "상대가 쓰러져 있음"));
      else {
        var lo = Math.max(0, T.hp - r.maxTotal), hi = Math.max(0, T.hp - r.minTotal);
        kids.push(h("div", { class: "dmg" }, r.minTotal + "~" + r.maxTotal + " 피해 (" + pctOf(r.minTotal, r.maxHp) + "~" + pctOf(r.maxTotal, r.maxHp) + ")"));
        kids.push(h("div", { class: "left" }, "남는 HP " + (lo === hi ? lo : lo + "~" + hi) + " · " + r.ko));
      }
      btn = h("button", { class: "cdl-mv" + (eff ? " " + eff : "") + (r.error === null && r.minTotal >= T.hp ? " ko" : ""), style: "--t:" + TYPE_COLOR[mv.type] }, kids);
      btn.disabled = S.hp <= 0 || T.hp <= 0 || this.busy || this.seq || botSide || !!this.why(S, k, mo);
    } else {
      var ty = statusMoveType(mo.ko);
      btn = h("button", { class: "cdl-mv st", style: "--t:" + TYPE_COLOR[ty] }, [
        h("div", { class: "top" }, [h("b", null, mo.ko), typeChip(ty), h("span", { class: "cls" }, "변화")]),
        h("div", { class: "left" }, describeStatusMove(mo.ko))]);
      btn.disabled = S.hp <= 0 || this.busy || this.seq || botSide || !!this.why(S, k, mo);
    }
    var nw = S.hp > 0 ? this.why(S, k, mo) : "";
    if (nw && nw !== "이번 턴 행동 끝" && nw !== "상대 교체 대기") { btn.title = nw; btn.appendChild(h("div", { class: "left" }, "🔒 " + nw)); }
    (function (kk, rr) {
      btn.addEventListener("click", function () { self.clickMove(S, kk); });
      btn.addEventListener("mouseenter", function () { self.preview(T, rr); });
      btn.addEventListener("focus", function () { self.preview(T, rr); });
      btn.addEventListener("mouseleave", function () { self.preview(T, null); });
      btn.addEventListener("blur", function () { self.preview(T, null); });
    })(k, r);
    S.moveBox.appendChild(btn);
  }
};
BattleTab.prototype.render = function () {
  if (!this.ready || !this.sides[0].form || !this.sides[1].form) return;
  var self = this, w = this.weatherSel.value, t = this.terrainSel.value;
  this.stage.className = "cdl-stage" + (w ? " w-" + w : "") + (t ? " t-" + t : "");
  clear(this.tags);
  var tm = this.tm, left = function (n) { return n ? " " + n + "턴" : ""; };
  [this.turn + "턴째", w ? WEATHER_KO[w] + left(tm.w && tm.w.v === w ? tm.w.n : 0) : "", t ? TERRAIN_KO[t] + left(tm.t && tm.t.v === t ? tm.t.n : 0) : "",
    this.trChk.checked ? "트릭룸" + left(tm.tr) : "", this.fmtSel.value === "D" ? "더블" : "싱글"].filter(Boolean)
    .forEach(function (x) { self.tags.appendChild(h("span", null, x)); });
  this.sides.forEach(function (S) { self.renderBox(S); self.renderTeam(S); self.renderMoves(S); });
  this.renderOver();
  var A0 = this.sides[0], bot = this.botLevel() > 0;
  var stuckA = A0.hp > 0 && !this.acted[0] && [0, 1, 2, 3].every(function (q) { var mo = self.getMove(A0, q); return !mo || self.why(A0, q, mo); });
  this.skipBtn.style.display = !bot || stuckA ? "" : "none";
  this.skipBtn.textContent = bot ? "⏭ 쓸 기술이 없음 — 턴 넘기기" : "⏭ 턴 넘기기";
  if (bot && !this.seq && !this.busy && !this.resumeFn && !this.followT && this.sides[1].hp <= 0 && this.aliveCount(this.sides[1]) > 0) this.botFollow();
  var A = this.sides[0], B = this.sides[1], sa = this.speed(A), sb = this.speed(B), tr = this.trChk.checked;
  var first = sa === sb ? null : ((sa > sb) !== tr ? A : B);
  this.speedLine.textContent = "스피드 " + A.form.name + " " + sa + " vs 상대 " + B.form.name + " " + sb + (tr ? " (트릭룸)" : "") + " → " +
    (first ? jo(this.label(first), "이/가") + " 먼저 행동" : "동속이라 무작위") + " · 우선도 기술은 따로";
};

// ───────────── 조립 ─────────────
function mount() {
  var host = document.getElementById("cdl-app");
  if (!host) {
    host = document.createElement("div"); host.id = "cdl-app";
    var sc = document.currentScript;
    if (sc && sc.parentNode) sc.parentNode.insertBefore(host, sc); else document.body.appendChild(host);
  }
  if (host.getAttribute("data-cdl")) return;
  host.setAttribute("data-cdl", "1");
  if (!document.getElementById("cdl-style")) { var st = document.createElement("style"); st.id = "cdl-style"; st.textContent = CSS; document.head.appendChild(st); }
  var root = h("div", { class: "cdl" });
  App.root = root;
  function hchip(ic, t) { return h("span", { class: "c" }, [h("i", null, ic), t]); }
  // ── 다크 모드: 처음엔 기기 설정을 따르고, 버튼으로 바꾸면 그 선택을 기억 ──
  var THEME_KEY = "cdl-theme", sysDark = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function savedTheme() { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } }
  var themeBtn = h("button", { class: "cdl-theme", type: "button", onclick: function () {
    var dark = !document.documentElement.classList.contains("cdl-dark");
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (e) { }
    applyTheme(dark);
  } });
  function applyTheme(dark) {
    document.documentElement.classList.toggle("cdl-dark", dark);
    themeBtn.textContent = dark ? "☀️ 라이트" : "🌙 다크";
    themeBtn.title = dark ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기";
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
  }
  var st0 = savedTheme();
  applyTheme(st0 ? st0 === "dark" : !!(sysDark && sysDark.matches));
  if (sysDark) { var onSys = function () { if (!savedTheme()) applyTheme(sysDark.matches); }; if (sysDark.addEventListener) sysDark.addEventListener("change", onSys); else if (sysDark.addListener) sysDark.addListener(onSys); }
  App.setTheme = function (dark) { applyTheme(!!dark); };
  root.appendChild(h("div", { class: "cdl-head" }, [
    themeBtn,
    h("div", { class: "cdl-head-t" }, [h("span", { class: "cdl-logo" }, "CDL"), h("div", null, [
      h("div", { class: "cdl-head-row" }, [h("h1", null, "Champions Deck Lab"), h("span", { class: "cdl-badge" }, "팬 메이드")]),
      h("p", { class: "cdl-sub" }, "포켓몬 챔피언스 싱글·더블 배틀 파티 연구소")])]),
    h("div", { class: "cdl-chips" }, [hchip("🏆", "시즌 " + META.season), hchip("📜", "레귤레이션 " + META.regulation), hchip("📅", "데이터 " + META.dataDate + (META.dataTime ? " " + META.dataTime : "") + " 기준 · 자동 갱신"),
      hchip("📋", "참가 가능 " + Data.roster.length + "종(공식 목록)"), hchip("🚫", "테라스탈 등 본가 전용 시스템 제외")])
  ]));
  var tabBar = h("div", { class: "cdl-tabs", role: "tablist" }), panes = h("div");
  root.appendChild(h("div", { class: "cdl-tabwrap" }, tabBar)); root.appendChild(panes);
  var defs = [["deck", "파티 메이커", "🧩"], ["S", "싱글 배틀 데이터", "📊"], ["D", "더블 배틀 데이터", "👥"], ["calc", "데미지 계산기", "🧮"], ["battle", "배틀 시뮬레이터", "⚔️"]];
  var btns = {}, paneEls = {};
  defs.forEach(function (d) {
    btns[d[0]] = tabBar.appendChild(h("button", { class: "cdl-tab", role: "tab", type: "button", onclick: function () { App.show(d[0]); } }, [h("span", { class: "ic" }, d[2]), h("span", null, d[1])]));
    paneEls[d[0]] = panes.appendChild(h("div", { style: "display:none" }));
  });
  function ensure(k) {
    if (App.tabs[k]) return App.tabs[k];
    var t = k === "deck" ? DeckTab() : k === "calc" ? new CalcTab() : k === "battle" ? new BattleTab() : UsageTab(k);
    App.tabs[k] = t; paneEls[k].appendChild(t.root);
    if (k === "calc" || k === "battle") t.open(null, null, "S");
    return t;
  }
  App.openBattle = function (a, d, fmt) {
    var t = ensure("battle"); App.show("battle"); t.open(a, d, fmt);
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
  };
  App.editDeck = function (d) { App.show("deck"); App.tabs.deck.showBuilder(d); if (App.root.getBoundingClientRect().top < 0) App.root.scrollIntoView({ block: "start" }); };
  App.openBattleDeck = function (mine, foe) {
    var t = ensure("battle"); App.show("battle"); t.openDeck(mine, foe);
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
  };
  App.openBattleFromCalc = function () {
    var c = ensure("calc"), t = ensure("battle"); App.show("battle"); t.openFrom(c);
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
  };
  App.show = function (k) {
    ensure(k);
    defs.forEach(function (d) { btns[d[0]].className = "cdl-tab" + (d[0] === k ? " on" : ""); btns[d[0]].setAttribute("aria-selected", d[0] === k ? "true" : "false"); paneEls[d[0]].style.display = d[0] === k ? "" : "none"; });
    var tb = btns[k]; if (tabBar.scrollWidth > tabBar.clientWidth) tabBar.scrollLeft = Math.max(0, tb.offsetLeft - (tabBar.clientWidth - tb.offsetWidth) / 2);
  };
  App.openCalc = function (a, d, fmt) {
    var t = ensure("calc"); App.show("calc"); t.open(a, d, fmt);
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
  };
  root.appendChild(h("details", { class: "cdl-foot" }, [
    h("summary", null, [h("span", { class: "hd" }, "ⓘ 출처·안내"), h("span", { class: "cr" }, [h("a", { href: META.battleDataUrl, target: "_blank", rel: "noopener" }, META.attribution), " · 공식 공지 ",
      h("a", { href: META.official1, target: "_blank", rel: "noopener" }, "884"), " · ", h("a", { href: META.official2, target: "_blank", rel: "noopener" }, "878")]), h("span", { class: "ar" }, "▾")]),
    h("div", { class: "bd" }, [
    "공식 공지: ", h("a", { href: META.official1, target: "_blank", rel: "noopener" }, META.official1), " · ",
    h("a", { href: META.official2, target: "_blank", rel: "noopener" }, META.official2), h("br"),
    "사용 순위·세트·채용률 데이터(" + META.dataDate + " 집계, 비공식): ", h("a", { href: META.battleDataUrl, target: "_blank", rel: "noopener" }, META.attribution), h("br"),
    "기술·특성·도구 이름과 설명, 포켓몬·도구 그림: ", h("a", { href: "https://pokeapi.co", target: "_blank", rel: "noopener" }, "PokeAPI"), h("br"),
    TopTeams.meta ? h("span", null, ["현시점 최강 파티(레귤레이션 " + TopTeams.meta.reg + " 실제 대회 파티·성적, " + TopTeams.meta.fetched + " 기준): ", h("a", { href: "https://play.limitlesstcg.com", target: "_blank", rel: "noopener" }, "Limitless"), h("br")]) : null,
    "사용 순위·대회 파티는 3시간마다 원본을 확인해 바뀌었으면 자동으로 업데이트됩니다(날짜·시각은 한국 시간).", h("br"),
    "이 페이지는 비공식 팬 메이드 도구입니다. 세트는 사용률 상위 항목을 묶은 예시이며 공식 파티가 아닙니다. Pokémon 및 관련 명칭의 권리는 각 권리자에게 있습니다."
  ])]));
  clear(host).appendChild(root);
  // 블로그 테마의 overflow:hidden 은 탭 고정(sticky)을 막음 → 똑같이 잘라 주는 clip 으로 (스크롤 영역을 만들지 않음)
  // (테마 CSS가 늦게 적용될 수 있어 페이지 로드 뒤에도 한 번 더)
  // (테마가 글을 늦게 옮기거나 CSS를 늦게 적용할 수 있어 로드 뒤·스크롤할 때도 확인하고, 적용되면 그만)
  // (테마가 글을 감싼 요소를 새로 만들어 바꿔 끼울 수 있어, 표시한 요소가 더 이상 앱을 감싸지 않으면 다시 찾음)
  var clipEls = [], clipNext = 0, canClip = !!(window.CSS && window.CSS.supports && window.CSS.supports("overflow", "clip")); // (CSS 는 이 파일의 스타일 문자열 이름이라 window.CSS 로)
  function unclip() {
    if (!canClip || !root.isConnected) return;
    if (clipEls.length && clipEls.every(function (e) { return e.contains(root) && e.hasAttribute("data-cdl-clip"); })) return;
    if (!clipEls.length && Date.now() < clipNext) return;
    clipNext = Date.now() + 700;
    clipEls = [];
    for (var an = root.parentElement; an && an !== document.body && an !== document.documentElement; an = an.parentElement) {
      if (an.hasAttribute("data-cdl-clip")) { clipEls.push(an); continue; }
      var cs = getComputedStyle(an);
      if (cs.overflowY === "hidden" && cs.overflowX === "hidden") { an.setAttribute("data-cdl-clip", ""); clipEls.push(an); }
    }
  }
  unclip();
  if (document.readyState !== "complete") window.addEventListener("load", unclip);
  window.addEventListener("scroll", unclip, { passive: true });
  setTimeout(unclip, 1500); setTimeout(unclip, 5000);
  App.show("deck");
}

// ───────────── 자체 시험 (브라우저 콘솔: CDL.selfTest()) ─────────────
function selfTest() {
  var log = [], fail = 0;
  function bad(msg) { log.push("FAIL " + msg); fail++; }
  if (Data.roster.length !== META.officialCount) bad("로스터 수 " + Data.roster.length);
  if (Object.keys(Data.byId).length !== Data.roster.length) bad("로스터 ID 중복");
  var allSets = [];
  Data.roster.forEach(function (s) {
    if (!s.sets.length) bad("세트 없음 " + s.name);
    s.sets.forEach(function (m) { var e = Validator.validateSet(m); if (e.length) bad(s.name + ": " + e.join("/")); });
    allSets.push.apply(allSets, s.sets.concat(s.dSets));
    if (!DATA.use.S[s.id] || !DATA.use.D[s.id]) bad("배틀 데이터 없음 " + s.name);
  });
  var rs = Data.roster.filter(function (s) { return rankOf(s, "S") > 0; }).length, rd = Data.roster.filter(function (s) { return rankOf(s, "D") > 0; }).length;
  log.push("ok   로스터 " + Data.roster.length + "종 · 세트 " + allSets.length + "개 · 싱글 순위 " + rs + "종 · 더블 순위 " + rd + "종");
  ["S", "D"].forEach(function (fmt) {
    var b = new DeckBuilder(fmt), prev = null, inv = 0, rep = 0, aces = new Set(), dupH = 0, dupG = 0;
    for (var i = 0; i < 1000; i++) {
      var d = b.next(), e = Validator.validate(d);
      if (d.picks[1] !== d.ace.name || d.picks.length !== (fmt === "D" ? 4 : 3) || d.team.some(function (m) { return m.format !== fmt; })) e.push("선출 형식");
      if (e.length) { inv++; if (inv <= 2) log.push("     예: " + e.join(" / ")); }
      if (d.key === prev) rep++;
      prev = d.key; aces.add(d.ace.speciesId);
      // 한 번만 깔리는 설치기(스텔스록 등)를 선출 2마리가 같이 "설치" 역할로 맡으면 안 됨
      var hz = d.team.filter(function (m) { return Roles.ONCE.has(m.keyMoves.H); }).map(function (m) { return m.keyMoves.H; });
      // (에이스의 '설치 겸용'은 같은 포켓몬이 소개·역할 줄에 두 번 나오는 것이라 세지 않음)
      var HZ = ["스텔스록 설치", "끈적끈적네트 설치"], twice = function (txt) { txt = txt.split("설치 겸용").join(""); return HZ.some(function (x) { return txt.split(x).length > 2; }); };
      var roles = d.team.map(function (m) { return Roles.describe(m, Roles.order(d)); });
      var dupRole = HZ.some(function (x) { return roles.filter(function (r) { return r === x; }).length > 1; }) || twice(d.plan) || / 설치$/.test(Roles.describe(d.ace, Roles.order(d)));  // 에이스는 설치 요원으로 부르지 않음
      if (hz.length !== new Set(hz).size) {
        dupH++;
        if (dupG++ < 30) { var gt = Explain.deckGuide(d); if (twice(gt.split("[상대별 선출")[0]) || gt.indexOf("먼저 깖") < 0) dupRole = true; }
      }
      if (dupRole) { inv++; if (inv <= 2) log.push("     예: 설치 역할 중복 " + d.title); }
    }
    if (inv || rep) bad(fmt + " 파티 위반 " + inv + " · 연속 동일 " + rep); else log.push("ok   " + (fmt === "D" ? "더블" : "싱글") + " 랜덤 파티 1000개 규칙 위반 0 · 연속 동일 0 · 에이스 " + aces.size + "종" + (fmt === "S" ? " · 같은 설치기 2마리 " + dupH + "개(역할 중복 0)" : ""));
  });
  var expBad = 0;
  allSets.forEach(function (m) {
    var t = Explain.detail(m);
    if (t.indexOf("설명 미등록") >= 0 || t.indexOf("데이터 없음") >= 0 || t.indexOf("[사용법]") < 0 || t.indexOf("[SP·성격 설정 이유]") < 0 || m.moves.some(function (x) { return t.indexOf("• " + x) < 0; })) { expBad++; if (expBad <= 3) log.push("     설명 불완전: " + m.name); }
    if (Explain.usage(m).length < 2) expBad++;
  });
  var gb = { S: new DeckBuilder("S"), D: new DeckBuilder("D") };
  for (var gi = 0; gi < 100; gi++) {
    var gd = gb[gi % 2 ? "D" : "S"].next(), g = Explain.deckGuide(gd);
    if (g.length < 1500 || g.indexOf("[상대별 선출") < 0 || g.indexOf("[상대 유형별 선출]") < 0 || g.indexOf("설명 미등록") >= 0 || gd.team.some(function (m) { return g.indexOf("■ " + m.name + " [") < 0; })) { expBad++; log.push("     가이드 불완전: " + gd.title); break; }
  }
  if (expBad) bad("설명·가이드 " + expBad + "건"); else log.push("ok   설명 " + allSets.length + "개 · 운영 가이드 100개 정상");
  // 데미지 손계산 (데스크톱판과 같은 기대값)
  var cbefore = fail;
  function tform(types, stats) { return { key: "t", name: "시험", baseKey: "t", types: types, stats: stats, abilities: [], moveIdx: [], weightKg: 50 }; }
  var att = new CalcSide(); att.form = tform([8], [150, 150, 100, 100, 100, 100]); att.sp[1] = 32;
  var dfn = new CalcSide(); dfn.form = tform([0], [175, 100, 115, 100, 100, 100]);
  var eq = { id: "test", ko: "시험기", type: 8, power: 100, cls: 2, acc: 100, target: 10, flags: "", minHits: 1, maxHits: 1, secondary: false, spread: false };
  function chk(r, lo, hi, what) {
    var mn = r.hitRolls.length ? Math.min.apply(null, r.hitRolls[0]) : -1, mx = r.hitRolls.length ? Math.max.apply(null, r.hitRolls[0]) : -1;
    if (r.error !== null || mn !== lo || mx !== hi) bad("데미지 " + what + ": " + (r.error || mn + "~" + mx) + " (기대 " + lo + "~" + hi + ")");
  }
  if (att.stat(1) !== 182 || dfn.stat(2) !== 115) bad("계산기 실수치");
  chk(DamageCalc.run(att, dfn, eq, new CalcField()), 90, 106, "기본");
  var rock = new CalcSide(); rock.form = tform([12], dfn.form.stats);
  chk(DamageCalc.run(att, rock, eq, new CalcField()), 180, 212, "2배");
  att.status = "brn"; chk(DamageCalc.run(att, dfn, eq, new CalcField()), 45, 53, "화상"); att.status = "";
  att.item = "choiceband"; chk(DamageCalc.run(att, dfn, eq, new CalcField()), 135, 159, "구애머리띠"); att.item = "";
  chk(DamageCalc.run(att, dfn, eq, new CalcField({ crit: true })), 135, 159, "급소");
  att.ability = "toxicboost"; att.status = "tox"; chk(DamageCalc.run(att, dfn, eq, new CalcField()), 178, 211, "독폭주 2배"); att.status = ""; chk(DamageCalc.run(att, dfn, eq, new CalcField()), 90, 106, "독 아닐 때 독폭주"); att.ability = "";
  // 챔피언스에서 본가와 다른 기술 값이 들어갔는지 (champions.json)
  [["스톤샤워", "acc", 95], ["강철날개", "acc", 100], ["얼음숨결", "acc", 100], ["만나자마자", "power", 100], ["베어가르기", "power", 80], ["골드러시", "acc", 95]].forEach(function (x) { var m = CalcData.moveByKo[x[0]]; if (!m || m[x[1]] !== x[2]) bad("챔피언스 기술 값: " + x[0] + " " + (m && m[x[1]]) + " (기대 " + x[2] + ")"); });
  // 최근 세대 기술의 분류(접촉·펀치·베기·소리)가 채워졌는지 — 특성 배율까지
  [["웨이브태클", "c"], ["아쿠아스텝", "c"], ["제트펀치", "p"], ["분노의주먹", "p"], ["도각참", "k"], ["플레어송", "s"]].forEach(function (x) { var m = CalcData.moveByKo[x[0]]; if (!m || m.flags.indexOf(x[1]) < 0) bad("기술 분류 없음: " + x[0] + " " + x[1]); });
  [["toughclaws", "웨이브태클", 1.3], ["ironfist", "제트펀치", 1.2], ["sharpness", "도각참", 1.5], ["punkrock", "플레어송", 1.3]].forEach(function (x) {
    var m = CalcData.moveByKo[x[1]], p0 = DamageCalc.run(att, dfn, m, new CalcField()).maxTotal; att.ability = x[0]; var p1 = DamageCalc.run(att, dfn, m, new CalcField()).maxTotal; att.ability = "";
    if (Math.abs(p1 / p0 - x[2]) > 0.06) bad("분류 특성 배율: " + x[0] + " " + x[1] + " " + p0 + "→" + p1);
  });
  if (BS_SEC.rockslide[2] !== 20 || BS_SEC.ironhead[2] !== 20 || BS_SEC.moonblast[3] !== 10 || BS_SEC.direclaw[1] !== 30) bad("챔피언스 추가 효과 확률");
  att.boost[1] = 2; chk(DamageCalc.run(att, dfn, eq, new CalcField()), 178, 211, "공격+2"); att.boost[1] = 0;
  var fly = new CalcSide(); fly.form = tform([9], dfn.form.stats);
  var imm = DamageCalc.run(att, fly, eq, new CalcField()); if (imm.error === null || imm.eff !== 0) bad("땅→비행 무효");
  var spreadMv = Object.assign({}, eq, { id: "test2", target: 9, spread: true });
  chk(DamageCalc.run(att, dfn, spreadMv, new CalcField({ doubles: true })), 67, 79, "범위기");
  var multi = Object.assign({}, eq, { id: "test3", power: 25, minHits: 2, maxHits: 5 });
  if (DamageCalc.run(att, dfn, multi, new CalcField()).hitRolls.length !== 3) bad("연속기 3회");
  att.ability = "skilllink"; if (DamageCalc.run(att, dfn, multi, new CalcField()).hitRolls.length !== 5) bad("스킬링크"); att.ability = "";
  var ko = DamageCalc.run(att, dfn, eq, new CalcField()); if (ko.ko !== "확정 2타") bad("확정 타수 " + ko.ko);
  var noForm = allSets.filter(function (m) { var f = CalcData.formFor(m); return !f || f.isMega !== m.isMega; }).length;
  var noSprite = CalcData.forms.filter(function (f) { return !CalcData.hasSprite(f.spriteId); }).length;
  var megaNoStone = CalcData.forms.filter(function (f) { return f.isMega && !CalcData.stoneFor(f); }).length;
  var noIcon = CalcData.items.filter(function (it) { return !CalcData.hasIcon(it[0]); }).length;
  if (noForm || noSprite || megaNoStone || noIcon) bad("계산기 데이터: 폼 연결 " + noForm + " · 그림 " + noSprite + " · 메가스톤 " + megaNoStone + " · 도구 그림 " + noIcon);
  var gch = CalcData.formByKey.garchomp;
  if (CalcData.megaFor(gch, "garchompite") !== CalcData.formByKey.garchompmega || CalcData.megaFor(gch, "garchompitez") !== CalcData.formByKey.garchompmegaz || CalcData.megaFor(gch, "kangaskhanite") !== null) bad("한카리아스 메가스톤");
  var runs = 0, errs = 0, meta = Explain.metaTop("S").slice(0, 4).concat(Explain.metaTop("D").slice(0, 4));
  allSets.forEach(function (m) {
    var a = sideOf(m);
    m.moves.forEach(function (k) {
      var mv = CalcData.moveByKo[k]; if (!mv) return;
      meta.forEach(function (t) { var r = DamageCalc.run(a, sideOf(t), mv, new CalcField({ doubles: m.format === "D" })); runs++; if (r.error === null && (!r.hitRolls.length || r.minTotal < 1 || r.maxTotal < r.minTotal || !r.ko)) errs++; });
    });
  });
  if (errs) bad("계산 결과 이상 " + errs + "/" + runs);
  var p = new SidePanel("시험", true, null);
  p.setForm(gch); p.natSel.selectedIndex = 3; p.spIn[1].value = 32; p.spIn[5].value = 32; p.boostIn[1].value = 1;
  selectValue(p.itemSel, "garchompitez"); p.itemChanged();
  var after = p.toSide(), okMega = p.form.key === "garchompmegaz" && p.itemSel.disabled && after.item === "garchompitez" && after.nature === 3 && after.sp[1] === 32 && after.boost[1] === 1;
  p.unMega.click();
  var back = p.toSide(), okBack = p.form.key === "garchomp" && !p.itemSel.disabled && back.item === "" && back.nature === 3 && back.boost[1] === 1;
  selectValue(p.itemSel, "kangaskhanite"); p.itemChanged();
  var okOther = p.form.key === "garchomp";
  p.setForm(CalcData.formByKey.kangaskhanmega);
  var okLock = p.itemSel.disabled && p.toSide().item === "kangaskhanite";
  // 포켓몬 고르기 창: 전체 목록·초성/이름/타입 검색·누르면 반영
  var pk = openFormPicker(null, function (fm) { p.setForm(fm); });
  var shown = function () { return pk.rows().filter(function (r) { return r[1].style.display !== "none"; }).map(function (r) { return r[0].fm.key; }); };
  var nAll = shown().length;
  pk.input.value = "ㅎㅋㄹ"; pk.filter(); var byCho = shown();
  pk.input.value = "레지아이"; pk.filter(); var byName = shown();
  pk.input.value = "얼음"; pk.filter(); var byType = shown().length;
  pk.input.value = "레지기가스"; pk.filter(); pk.rows().filter(function (r) { return r[1].style.display !== "none"; })[0][1].click();
  if (!(nAll === CalcData.forms.length && byCho.indexOf("garchomp") >= 0 && byName.indexOf("regice") >= 0 && byType > 5 && p.form.key === "regigigas" && p.pokeName.textContent === p.form.name))
    bad("포켓몬 고르기: 전체 " + nAll + " · 초성 " + byCho.length + " · 이름 " + byName.join(",") + " · 타입 " + byType + " · 선택 " + p.form.key);
  if (!(okMega && okBack && okOther && okLock)) bad("메가진화 동작: 자동 " + okMega + " · 해제 " + okBack + " · 남의 스톤 " + okOther + " · 고정 " + okLock);
  if (fail === cbefore) log.push("ok   데미지 계산기 손계산 일치 · 세트 기술 × 메타 " + runs + "회 정상 · 메가진화·도구 고정 정상");
  // 운영 가이드 화면: 구역 나눔·상대별 카드 12장·포켓몬 6마리
  var gvBad = 0;
  for (var gv = 0; gv < 40; gv++) {
    var gdk = gb[gv % 2 ? "D" : "S"].next(), view = guideView(gdk);
    var nThreat = view.querySelectorAll(".cdl-gcard.threat").length, nMon = view.querySelectorAll(".cdl-gmon").length, nImg = view.querySelectorAll(".cdl-gcard.threat img").length;
    if (view.sections < 5 || nThreat !== 12 || nMon !== 6 || nImg < 10 || !deckHero(gdk).querySelector(".cdl-guide-cta")) { gvBad++; if (gvBad === 1) log.push("  가이드 화면 이상: 구역 " + view.sections + " · 상대 " + nThreat + " · 그림 " + nImg + " · 포켓몬 " + nMon); }
  }
  if (gvBad) bad("운영 가이드 화면 " + gvBad + "/40");
  // 현시점 최강 파티: 실제 대회 파티가 모두 앱에서 읽히고(폼·기술·도구·성격) 승률 조건을 지키는지
  var tb = fail, tops = TopTeams.all(), raw = (DATA.tourn && DATA.tourn.teams.length) || 0;
  if (tops.length < 20 || tops.length < raw * 0.8) bad("최강 파티: " + tops.length + "/" + raw + "개만 읽힘");
  tops.forEach(function (d, i) {
    var r = d.real, wr = r.w / Math.max(1, r.w + r.l), nm = d.title;
    if (d.format !== "D" || d.team.length !== 6 || d.picks.length !== 4 || wr < 0.65 || r.w + r.l < 5) bad("최강 파티 조건: " + nm);
    d.team.forEach(function (m) {
      if (!CalcData.formFor(m)) bad("최강 파티 폼 없음: " + m.name);
      if (m.moves.length !== m.infos.length || !m.moves.length || m.infos.some(function (x, j) { return x.cls !== 1 && !CalcData.moveByKo[m.moves[j]]; })) bad("최강 파티 기술: " + m.name + " " + m.moves.join(","));
      if (m.item && !CalcData.itemByKo[m.item]) bad("최강 파티 도구: " + m.name + " " + m.item);
      if (NATURES.indexOf(m.nature) < 0) bad("최강 파티 성격: " + m.name + " " + m.nature);
      if (m.isMega && m.name.indexOf("메가") !== 0) bad("최강 파티 메가 이름: " + m.name);
    });
    if (i < 10) {
      var hero = deckHero(d), gv2 = guideView(d);
      if (!hero.querySelector(".cdl-real") || gv2.sections < 5 || gv2.querySelectorAll(".cdl-gmon").length !== 6) bad("최강 파티 화면: " + nm);
    }
  });
  var seenTop = {}; for (var tq = 0; tq < 60; tq++) { var td = TopTeams.next("D"); seenTop[td.key] = 1; if (tops.indexOf(td) >= 30) bad("최강 파티: 상위 30 밖에서 뽑힘"); }
  // 파티 저장: 세트 문자열 왕복이 똑같은지(모든 세트), 저장→목록→다시 열기→삭제 (사용자 저장분은 건드리지 않게 다른 키로)
  var rtBad = 0, rtN = 0;
  Data.roster.forEach(function (s) { s.sets.concat(s.dSets).forEach(function (m) { var a = []; Data.parseSets(monStr(m), s, m.format, a); rtN++; if (monStr(a[0]) !== monStr(m) || a[0].name !== m.name || a[0].final(5) !== m.final(5)) rtBad++; }); });
  tops.forEach(function (d) { d.team.forEach(function (m) { var a = []; Data.parseSets(monStr(m), Data.byId[m.speciesId], "D", a); rtN++; if (monStr(a[0]) !== monStr(m)) rtBad++; }); });
  if (rtBad) bad("파티 저장: 세트 왕복 불일치 " + rtBad + "/" + rtN);
  var realKey = Saved.KEY, realL = Saved.listeners; Saved.KEY = "cdl-saved-selftest"; Saved.listeners = [];
  try {
    localStorage.removeItem(Saved.KEY);
    var sv = [new DeckBuilder("S").next(), new DeckBuilder("D").next(), tops[0], TopTeams.next("S")];
    sv.forEach(function (d) { if (!Saved.add(d)) bad("파티 저장: 저장 실패 " + d.title); });
    var stored = Saved.list();
    if (stored.length !== 4 || !Saved.find(sv[2]) || Saved.find(new DeckBuilder("S").next())) bad("파티 저장: 목록·찾기");
    stored.forEach(function (e) {
      var d0 = sv.filter(function (x) { return Saved.sig(x) === e.sig; })[0], d = Saved.toDeck(e);
      if (!d0 || !d || Saved.sig(d) !== e.sig || d.ace.name !== d0.ace.name || d.picks.join() !== d0.picks.join() || TopTeams.errors(d).length || !!d.real !== !!d0.real || !!d.meta !== !!d0.meta) bad("파티 저장: 다시 열기 " + e.title);
      else if (!deckHero(d).querySelector(".cdl-savebtn.on") || guideView(d).querySelectorAll(".cdl-gmon").length !== 6) bad("파티 저장: 화면 " + e.title);
    });
    Saved.rename(stored[0].id, "내 파티"); if (Saved.toDeck(Saved.list()[0]).title !== "내 파티") bad("파티 저장: 이름 바꾸기");
    Saved.remove(stored[1].id); if (Saved.list().length !== 3) bad("파티 저장: 삭제");
    if (savedList(function () { return []; }).querySelectorAll(".cdl-saved").length !== 3) bad("파티 저장: 목록 화면");
    // txt 내보내기: 6마리 이름·도구·기술이 다 들어가고 빈 값이 없어야 함
    var txtBad = 0, txtWhy = "", txtDs = tops.concat(sv);
    txtDs.forEach(function (d) {
      var t = partyFileText([{ d: d, at: "2026-01-01 00:00" }]), w = /undefined|NaN|null/.exec(t);
      w = w ? w[0] + " @" + t.slice(Math.max(0, w.index - 30), w.index + 10) : t.indexOf("운영 가이드") < 0 ? "가이드 없음" : d.team.filter(function (m) { return t.indexOf(m.name + " @ " + m.item) < 0 || m.moves.some(function (mv) { return t.indexOf(mv) < 0; }); }).map(function (m) { return m.name; }).join(",");
      if (w) { txtBad++; if (!txtWhy) txtWhy = " (" + d.title + ": " + w + ")"; }
    });
    var allT = partyFileText(txtDs.map(function (d) { return { d: d }; }));
    if (txtBad || /undefined|NaN/.test(allT) || allT.split("====================").length - 1 !== txtDs.length * 2) bad("txt 내보내기: " + txtBad + "/" + txtDs.length + txtWhy);
    if (!deckHero(sv[0]).querySelector(".cdl-txtbtn")) bad("txt 내보내기: 버튼 없음");
  } catch (ex) { bad("파티 저장 오류: " + ex.message); }
  finally { localStorage.removeItem(Saved.KEY); Saved.KEY = realKey; Saved.listeners = realL; }
  if (fail === tb) log.push("ok   파티 저장: 세트 " + rtN + "개 왕복 일치 · 저장·다시 열기·이름·삭제 정상");
  // 내 파티 짜기: 데이터 세트를 그대로 다시 만들면 같은 세트 · 고친 세트도 저장 왕복 · 6칸 UI · SP 66 제한 · 도구 중복 막기
  var tb0 = fail, kitAll = [], kitBad = [];
  Data.roster.forEach(function (sp) { kitAll.push.apply(kitAll, sp.sets.concat(sp.dSets)); });
  kitAll.forEach(function (m) {
    var e = TeamKit.encode(TeamKit.fromMon(m), m.format), ts = function (x) { var a = []; x.tags.forEach(function (t) { a.push(t); }); return a.sort().join(","); };
    var ks = function (x) { return Object.keys(x.keyMoves).sort().map(function (k) { return k + "=" + x.keyMoves[k]; }).join(";"); };
    var is = function (x) { return x.infos.map(function (i) { return [i.type, i.power, i.acc, i.prio, i.cls].join(","); }).join("~"); };
    if (!e || e.name !== m.name || e.ability !== m.ability || e.isMega !== m.isMega || ts(e) !== ts(m) || ks(e) !== ks(m) || e.style !== m.style || is(e) !== is(m) ||
      String(e.formStats) !== String(m.formStats) || e.natUp !== m.natUp || e.natDown !== m.natDown || CalcData.formFor(e) !== CalcData.formFor(m)) kitBad.push(m.name);
  });
  if (kitBad.length) bad("내 파티 짜기: 세트 다시 만들기 불일치 " + kitBad.length + "개 (" + kitBad.slice(0, 5).join(", ") + ")");
  // 메가스톤 주인: 데이터·대회 세트의 메가진화가 계산기 규칙(그 종의 기본 폼 + 자기 스톤)과 같아야 함 (알로라 라이츄 + 라이츄나이트Y 같은 경우 방지)
  var stoneBad = [];
  kitAll.concat([].concat.apply([], tops.map(function (d) { return d.team; }))).forEach(function (m) {
    var b = CalcData.formByKey[m.speciesId], id = m.item ? CalcData.itemByKo[m.item] || "" : "", mg = b ? CalcData.megaFor(b, id) : null;
    if (m.isMega ? !mg || CalcData.formFor(m) !== mg : CalcData.stones[id]) stoneBad.push(m.name + "@" + m.item);
  });
  if (stoneBad.length) bad("메가스톤 주인 불일치 " + stoneBad.length + "개 (" + stoneBad.slice(0, 5).join(", ") + ")");
  var noLearn = Data.roster.filter(function (sp) { return !TeamKit.learnable(sp.id).length; });
  if (noLearn.length) bad("내 파티 짜기: 배울 기술 목록 없음 " + noLearn.map(function (x) { return x.name; }).slice(0, 5).join(", "));
  var kd = new DeckBuilder("D").next(), ks0 = kd.team.map(TeamKit.fromMon);
  ks0[0].moves[3] = ""; ks0[0].sp = [32, 32, 2, 0, 0, 0]; ks0[0].dirty = true;
  var kdeck = TeamKit.makeDeck(ks0, "D", 0, "내가 짠 파티"), kerr = TopTeams.errors(kdeck);
  if (kerr.length || kdeck.title !== "내가 짠 파티" || kdeck.picks.length !== 4 || kdeck.team[0].moves.length !== 3 || kdeck.team[0].sp[1] !== 32) bad("내 파티 짜기: 파티 만들기 " + kerr.join("/"));
  var krt = []; Data.parseSets(monStr(kdeck.team[0]), Data.byId[kdeck.team[0].speciesId], "D", krt);
  if (!krt[0] || monStr(krt[0]) !== monStr(kdeck.team[0])) bad("내 파티 짜기: 저장 왕복");
  if (!deckHero(kdeck).querySelector(".cdl-hero-btns") || Explain.deckGuide(kdeck).length < 200) bad("내 파티 짜기: 파티 화면·운영 가이드");
  var kshown = null, ktb = TeamBuilder({ onShow: function (x) { kshown = x; } });
  ktb.load(kdeck);
  var kst = ktb.state();
  if (kst.fmt !== "D" || kst.slots.filter(Boolean).length !== 6 || ktb.root.querySelectorAll(".cdl-tb-slot").length !== 6 || !ktb.root.querySelector(".cdl-tb-edit")) bad("내 파티 짜기: 6칸 불러오기");
  ktb.root.querySelectorAll(".cdl-sp").forEach(function (r) { r.value = 32; r.dispatchEvent(new Event("input")); });
  if (sum(kst.slots[0].sp) !== SP_TOTAL || kst.slots[0].sp.some(function (v) { return v > SP_PER_STAT; })) bad("내 파티 짜기: SP 합계 제한 " + kst.slots[0].sp);
  var kOther = kst.slots[1].item, kItSel = ktb.root.querySelectorAll(".cdl-tb-sel")[2], kOpt = kOther ? [].filter.call(kItSel.options, function (o) { return o.value === kOther; }) : [];
  if (kOther && !kOpt.every(function (o) { return o.disabled; })) bad("내 파티 짜기: 다른 포켓몬 도구를 고를 수 있음 " + kOther);
  ktb.select(5); ktb.root.querySelector(".cdl-tb-head .btns button:last-child").click();
  if (ktb.state().slots[5] || !ktb.root.querySelector(".cdl-tb-plist") || ktb.root.querySelector(".cdl-tb-act button.green").disabled !== true) bad("내 파티 짜기: 빼기·5마리면 완성 막기");
  var kpk = [].filter.call(ktb.root.querySelectorAll(".cdl-tb-pk"), function (b) { return !b.disabled; });
  var kdis = ktb.root.querySelectorAll(".cdl-tb-pk.used").length, kdex = kst.slots.filter(Boolean).map(function (x) { return Data.byId[x.sid].dex; });
  var kwant = Data.roster.filter(function (sp) { return kdex.indexOf(sp.dex) >= 0; }).length;  // 같은 도감 번호(로토무 폼 등)는 같은 포켓몬
  if (kdis !== kwant || kwant < 5) bad("내 파티 짜기: 이미 있는 포켓몬 막기 " + kdis + "/" + kwant);
  kpk[0].click();
  var kfin = ktb.root.querySelector(".cdl-tb-act button.green");
  if (kfin.disabled) bad("내 파티 짜기: 다시 6마리인데 완성 못 함 " + ktb.problems().join("/")); else { kfin.click(); if (!kshown || kshown.team.length !== 6 || TopTeams.errors(kshown).length) bad("내 파티 짜기: 완성 결과"); }
  if (fail === tb0) log.push("ok   내 파티 짜기: 세트 " + kitAll.length + "개 다시 만들기 일치 · " + Data.roster.length + "종 배울 기술 목록 · 파티 만들기·저장 왕복·운영 가이드 · 6칸 UI·SP 66 제한·도구/포켓몬 중복 막기 정상");
  // 배틀 데이터: 기술 정보 · 도구 설명 · 이 포켓몬 중심 파티
  var ud0 = fail, udN = 0, udMv = 0, udIt = 0, rnd0 = rnd;
  ["S", "D"].forEach(function (f) {
    var U = DATA.use[f];
    Object.keys(U).forEach(function (id) {
      U[id].mv.forEach(function (x) { udMv++; if (!moveDetail(x[0])) bad("배틀 데이터: 기술 정보 없음 " + x[0]); });
      U[id].it.forEach(function (x) { udIt++; if (!x[2] || CalcData.itemInfo(x[2]).split("\n").length < 2) bad("배틀 데이터: 도구 설명 없음 " + x[0]); });
    });
    Data.roster.filter(function (sp, k) { return k % 9 === 0; }).forEach(function (sp) {
      var b = deckAround(sp, f); if (!b) return;
      var d = null; try { d = b.next(); } catch (e) { d = null; }
      if (!d) { bad("배틀 데이터: " + sp.name + " 중심 파티 못 만듦 (" + f + ")"); return; }
      udN++;
      if (d.team[0].speciesId !== sp.id || d.ace !== d.team[0] || TopTeams.errors(d).length || d.team.length !== 6) bad("배틀 데이터: " + sp.name + " 중심 파티 규칙 " + TopTeams.errors(d).join("/"));
    });
  });
  if (rnd !== rnd0) bad("배틀 데이터: 난수 함수 복구 안 됨");
  if (fail === ud0) log.push("ok   배틀 데이터: 기술 " + udMv + "줄 분류·위력 · 도구 " + udIt + "줄 설명 · 포켓몬 중심 파티 " + udN + "개 규칙 정상");
  var rosterN0 = Data.roster.length;
  var sbest = {}; for (var sq = 0; sq < 40; sq++) { var sd = TopTeams.next("S"); sbest[sd.key] = 1;
    if (sd.format !== "S" || sd.picks.length !== 3 || !sd.meta || TopTeams.errors(sd).length || sd.team.some(function (m) { var s = Data.byId[m.speciesId]; return !(s.source === "S" && s.position > 0 && s.position <= TopTeams.TOP_S); }) || !deckHero(sd).querySelector(".cdl-real.s")) bad("싱글 최강 파티: " + sd.title); }
  if (Data.roster.length !== rosterN0) bad("싱글 최강 파티 뒤 로스터가 바뀜 " + Data.roster.length);
  if (fail === tb) log.push("ok   싱글 최강 파티 40개(사용 순위 " + TopTeams.TOP_S + "위 이내만) " + Object.keys(sbest).length + "종류 정상");
  if (fail === tb) log.push("ok   현시점 최강 파티 " + tops.length + "개(실제 대회 · 승률 65%↑) 읽기·검사 정상 · 뽑기 60회 중 " + Object.keys(seenTop).length + "종류" + (TopTeams.hidden().length ? " · 이상해서 숨긴 팀 " + TopTeams.hidden().length + "개" : ""));
  TopTeams.hidden().slice(0, 5).forEach(function (x) { log.push("info 숨긴 대회 팀: " + x); });
  // 운영 가이드 상식 검사: 메가진화 특성 날씨, 메가 여러 개, 트릭룸 중복, 반대 날씨, 첫 턴 전용 기술, 더블 용어
  var gb = fail, gN = 0, cy = Data.byId.charizard ? Data.setsFor(Data.byId.charizard, "D").filter(function (m) { return m.activeAbility() === "가뭄"; })[0] : null;
  if (cy && cy.weather() !== "sun") bad("가이드: 메가리자몽Y(가뭄)를 쾌청 담당으로 못 읽음");
  var gDecks = tops.concat((function () { var b = new DeckBuilder("D"), a = []; for (var i = 0; i < 60; i++) a.push(b.next()); return a; })());
  gDecks.forEach(function (d) {
    var why = guideProblemsD(d);
    if (why.length) { gN++; if (gN <= 3) bad("가이드: " + d.title + " — " + why.join(", ")); }
  });
  var sDecks = (function () { var b = new DeckBuilder("S"), a = []; for (var i = 0; i < 60; i++) a.push(b.next()); for (var j = 0; j < 30; j++) a.push(TopTeams.next("S")); return a; })(), sN = 0;
  sDecks.forEach(function (d) {
    var why = guideProblemsS(d);
    if (why.length) { sN++; if (sN <= 3) bad("싱글 가이드: " + d.title + " — " + why.join(", ")); }
  });
  var dupT = [{ name: "침바루" }, { name: "장침바루" }, { name: "라이츄 (알로라의 모습)" }], dupL = "◇ 물리 공격수가 많은 상대: 견제 ";
  if (sameBulkTwice(dupL + "장침바루(위협) + 물리 내구 1위 침바루(HP 1) 선출", dupT) || !sameBulkTwice(dupL + "장침바루(위협), 침바루(위협) + 물리 내구 1위 침바루(HP 1) 선출", dupT) || !sameBulkTwice(dupL + "라이츄 (알로라의 모습)(리플렉터) + 물리 내구 1위 라이츄 (알로라의 모습)(HP 1) 선출", dupT)) bad("싱글 가이드: 견제·내구 중복 검사가 이름을 잘못 비교");
  if (!sN) log.push("ok   싱글 운영 가이드 " + sDecks.length + "개(랜덤 60 + 최강 30) 에이스 역할·기합의띠 투입·날씨 동료·선공기·트릭룸 요원·중복 표기 정상");
  if (fail === gb) log.push("ok   더블 운영 가이드 " + gDecks.length + "개(대회 " + tops.length + " + 랜덤 60) 메가진화 날씨·메가 여러 개·트릭룸 예비·트릭룸 중 스피드 조절·반대 날씨·첫 턴 기술·에이스 역할 정상");
  // 배틀 시뮬레이터: 최저 난수로 쓰면 계산기 최저 피해만큼 정확히 줄어드는지, 변화기·초기화·자리 바꾸기
  var bbefore = fail, acts = 0;
  try {
    var bt = new BattleTab(), mt = Explain.metaTop("S"), BA = bt.sides[0], BB = bt.sides[1];
    bt.botSel.value = "";
    bt.open(mt[0], mt[1], "S"); bt.rollSel.value = "min";
    if (!(BA.max > 0 && BA.hp === BA.max && BB.hp === BB.max && BA.moveSels.filter(function (s) { return s.value; }).length === 4)) bad("배틀: 시작 상태");
    BB.panel.abilSel.value = ""; BB.panel.itemSel.selectedIndex = 0; BB.panel.statusSel.selectedIndex = 0;
    var slot = -1, rq = null;
    for (var q = 0; q < 4 && slot < 0; q++) { var mo = bt.getMove(BA, q); if (mo && mo.mv) { rq = DamageCalc.run(bt.calcSide(BA), bt.calcSide(BB), mo.mv, bt.field(BB)); if (rq.error === null) slot = q; } }
    if (slot < 0) bad("배틀: 쓸 수 있는 공격기 없음");
    else { var hb = BB.hp; bt.act(BA, slot); bt.busy = false; if (BB.hp !== Math.max(0, hb - rq.minTotal)) bad("배틀: 피해 " + (hb - BB.hp) + " ≠ 최저 " + rq.minTotal); }
    BB.hp = 7; if (bt.calcSide(BB).curHp() !== 7) bad("배틀: 남은 HP 전달");
    for (var bz = 1; bz < 6; bz++) BA.panel.boostIn[bz].value = 0;
    BA.panel.abilSel.value = ""; bt.terrainSel.value = "";
    bt.statusMove(BA, BB, "칼춤", "a", "b", []); if (BA.panel.boostIn[1].value != 2) bad("배틀: 칼춤 공격+2");
    bt.statusMove(BA, BB, "껍질깨기", "a", "b", []); if (!(BA.panel.boostIn[1].value == 4 && BA.panel.boostIn[2].value == -1 && BA.panel.boostIn[5].value == 2)) bad("배틀: 껍질깨기");
    BB.hp = BB.max; BB.protect = ""; BB.sub = 0; BB.panel.statusSel.selectedIndex = 0;
    bt.statusMove(BA, BB, "도깨비불", "a", "b", []);
    if ((BB.form.types.indexOf(1) >= 0) !== (BB.panel.statusSel.value === "")) bad("배틀: 도깨비불 화상");
    bt.reset(); if (!(BA.hp === BA.max && BB.hp === BB.max && BA.panel.boostIn[1].value == 0 && BB.panel.statusSel.value === "")) bad("배틀: 초기화");
    var na = BA.form.key, nb = BB.form.key; bt.swap(); if (!(BA.form.key === nb && BB.form.key === na)) bad("배틀: 자리 바꾸기");
    // 메타 상위끼리 모든 기술을 써 봐도 오류·음수 HP가 없는지
    var top = mt.slice(0, 6).concat(Explain.metaTop("D").slice(0, 6));
    for (var x = 0; x < top.length; x++) for (var y = 0; y < top.length; y++) {
      if (x === y) continue;
      bt.open(top[x], top[y], x < 6 ? "S" : "D"); bt.rollSel.value = "rand";
      for (var z = 0; z < 4; z++) { bt.busy = false; bt.act(bt.sides[z % 2], z); acts++; }
      bt.sides.forEach(function (X) { if (!(X.hp >= 0 && X.hp <= X.max)) bad("배틀: HP 범위 " + X.form.name + " " + X.hp); });
    }
    // 파티 배틀: 6마리 등록·교체 시 HP 유지·쓰러지면 교체 불가·초기화·상대 파티 랜덤·자리 바꾸기
    var dkA = new DeckBuilder("S").next(), dkB = new DeckBuilder("D").next();
    bt.busy = false; bt.openDeck(dkA, null);
    if (!(BA.team.length === 6 && BB.team.length === 6 && BA.deck === dkA && BB.deck.format === "S" && BA.team[0].m.name === dkA.picks[0] && BA.team[0].pick && bt.fmtSel.value === "S")) bad("파티 배틀: 등록");
    BA.hp = 5; bt.switchTo(BA, 1);
    if (!(BA.active === 1 && BA.team[0].snap.hp === 5 && BA.hp === BA.max && BA.form === startForm(BA.team[1].m))) bad("파티 배틀: 교체");
    bt.switchTo(BA, 0); if (BA.active !== 1) bad("턴: 이미 행동했는데 또 교체됨");
    bt.skipTurn(); bt.switchTo(BA, 0); if (!(BA.active === 0 && BA.hp === 5)) bad("파티 배틀: 돌아왔을 때 HP 유지");
    BA.hp = 0; bt.switchTo(BA, 2); bt.switchTo(BA, 0);
    if (!(BA.active === 2 && bt.aliveCount(BA) === 5)) bad("파티 배틀: 쓰러진 포켓몬 교체 막기");
    bt.reset(); bt.switchTo(BA, 0); if (!(BA.active === 0 && BA.hp === BA.max)) bad("파티 배틀: 초기화 후 벤치 HP");
    var oldFoe = BB.deck; bt.randomTeam(BB);
    if (!(BB.deck !== oldFoe && BB.team.length === 6 && BB.active === 0 && BA.deck === dkA)) bad("파티 배틀: 상대 파티 랜덤");
    var foeDeck = BB.deck; bt.swap(); if (!(BA.deck === foeDeck && BB.deck === dkA)) bad("파티 배틀: 자리 바꾸기");
    bt.openDeck(dkB, null); if (!(bt.fmtSel.value === "D" && BB.deck.format === "D" && BA.team.length === 6)) bad("파티 배틀: 더블");
    // 턴 진행: 양쪽 행동 → 턴 끝 / 턴 끝 처리 / 등장 특성 / 함정 / 구애 고정 / 잠듦 / 속이기 / 방어
    var tt = new BattleTab(), TA = tt.sides[0], TB = tt.sides[1], tmsg = [];
    tt.botSel.value = "";
    function pickForm(ab) { return CalcData.forms.filter(function (fm) { return fm.abilities.indexOf(ab) >= 0; })[0]; }
    function plain(X, fm) { X.panel.setForm(fm); tt.initSide(X, null); X.panel.abilSel.value = ""; X.panel.itemSel.selectedIndex = 0; X.panel.statusSel.selectedIndex = 0; for (var q2 = 1; q2 < 6; q2++) X.panel.boostIn[q2].value = 0; X.max = X.panel.toSide().maxHp(); X.hp = X.max; }
    function slotOf(X, ko) { var mv = CalcData.moveByKo[ko]; for (var q3 = 0; q3 < 4; q3++) if (mv ? X.moveSels[q3].value === "m:" + mv.idx : X.moveSels[q3].value === "s:" + ko) return q3; return -1; }
    function force(X, k, ko) { var mv = CalcData.moveByKo[ko]; var sl = X.moveSels[k]; if (!selectValue(sl, mv ? "m:" + mv.idx : "s:" + ko)) { opt(sl, ko, mv ? "m:" + mv.idx : "s:" + ko); selectValue(sl, mv ? "m:" + mv.idx : "s:" + ko); } }
    tt.open(mt[0], mt[1], "S"); tt.rollSel.value = "min";
    var fGar = CalcData.formByKey.garchomp, fDrought = pickForm("drought"), fIntim = pickForm("intimidate");
    plain(TA, fGar); plain(TB, fGar); tt.weatherSel.value = ""; tt.trChk.checked = false; tt.freshBattle();
    force(TA, 0, "지진"); force(TB, 0, "지진"); force(TA, 1, "방어"); force(TB, 1, "칼춤");
    tt.act(TA, 0); tt.busy = false; if (tt.turn !== 1 || !tt.acted[0]) bad("턴: 한쪽만 행동했는데 턴이 끝남");
    var hb0 = TB.hp; tt.act(TA, 0); tt.busy = false; if (TB.hp !== hb0) bad("턴: 같은 턴에 두 번 행동");
    tt.act(TB, 1); tt.busy = false; if (!(tt.turn === 2 && !tt.acted[0] && !tt.acted[1])) bad("턴: 양쪽 행동 후 턴 끝 " + tt.turn);
    tt.act(TA, 1); tt.busy = false; var ha0 = TA.hp; tt.act(TB, 0); tt.busy = false;
    if (TA.hp !== ha0) bad("턴: 방어가 공격을 못 막음");
    if (TA.protect !== "" || tt.turn !== 3) bad("턴: 방어가 턴 끝에 안 풀림");
    tt.act(TA, 1); tt.busy = false; if (TA.protect !== "") bad("턴: 방어 연속 사용 성공(확률 판정 끔)");
    tt.skipTurn();
    // 화상·먹다남은음식
    selectValue(TA.panel.statusSel, "brn"); TA.hp = TA.max; selectValue(TB.panel.itemSel, "leftovers"); TB.hp = TB.max - 50;
    tt.skipTurn();
    if (TA.hp !== TA.max - Math.max(1, Math.floor(TA.max / 16))) bad("턴 끝: 화상 피해 " + (TA.max - TA.hp));
    if (TB.hp !== TB.max - 50 + Math.floor(TB.max / 16)) bad("턴 끝: 먹다남은음식 회복");
    TA.panel.statusSel.selectedIndex = 0; TB.panel.itemSel.selectedIndex = 0;
    // 날씨 남은 턴
    force(TA, 2, "비바라기"); tt.act(TA, 2); tt.busy = false;
    if (!(tt.weatherSel.value === "rain" && tt.tm.w && tt.tm.w.n === 5)) bad("턴: 비바라기 5턴");
    for (var wt = 0; wt < 5; wt++) tt.skipTurn();
    if (tt.weatherSel.value !== "") bad("턴: 비가 5턴 뒤에 안 그침");
    // 잠듦: 확률 판정 끄면 2턴 못 움직이고 3번째에 깨어남
    tt.setStatus(TA, "slp", tmsg); var hz0 = TB.hp;
    tt.act(TA, 0); tt.busy = false; tt.skipTurn(); tt.act(TA, 0); tt.busy = false; tt.skipTurn();
    if (TB.hp !== hz0 || TA.panel.statusSel.value !== "slp") bad("턴: 잠든 포켓몬이 움직임");
    tt.act(TA, 0); tt.busy = false; tt.skipTurn();
    if (TB.hp >= hz0 || TA.panel.statusSel.value !== "") bad("턴: 3번째 행동에 안 깨어남");
    // 추가 효과 (따로 만든 배틀에서): 냉동빔 얼음 · 얼면 못 움직임 · 불꽃 기술에 녹음 · 오물폭탄 독(독 타입 면역) · 우격다짐이면 없음 · 풀죽음 · 혼란
    var t2 = new BattleTab(), XA = t2.sides[0], XB = t2.sides[1], xm = [], rnd0 = Math.random, sec0 = fail;
    t2.botSel.value = ""; t2.open(mt[0], mt[1], "S"); t2.rollSel.value = "min";
    function plain2(X, fm) { X.panel.setForm(fm); t2.initSide(X, null); X.panel.abilSel.value = ""; X.panel.itemSel.selectedIndex = 0; X.panel.statusSel.selectedIndex = 0; X.max = X.panel.toSide().maxHp(); X.hp = X.max; X.flinch = false; X.conf = 0; }
    function f2(ab) { return CalcData.forms.filter(function (fm) { return fm.abilities.indexOf(ab) >= 0 && fm.types.indexOf(7) < 0 && fm.types.indexOf(5) < 0 && fm.types.indexOf(1) < 0; })[0]; }
    try {
      var mIce = CalcData.moveByKo["냉동빔"], mSlg = CalcData.moveByKo["오물폭탄"], mFang = CalcData.moveByKo["불꽃엄니"], mPulse = CalcData.moveByKo["물의파동"];
      // 타오르는불꽃: 불꽃 기술을 맞으면 내 불꽃 기술 1.5배, 메가진화용 저장·복원에도 유지, 교체(초기화)하면 사라짐 · 굳건한신념: 대타 무시
      var fFl = CalcData.forms.filter(function (fm) { return fm.abilities.indexOf("flashfire") >= 0; })[0], fSt = CalcData.forms.filter(function (fm) { return fm.abilities.indexOf("stalwart") >= 0; })[0];
      plain2(XA, fGar); plain2(XB, fFl); XB.panel.abilSel.value = "flashfire"; t2.freshBattle(); t2.accChk.checked = false; t2.weatherSel.value = ""; t2.terrainSel.value = "";
      var ff0 = DamageCalc.run(t2.calcSide(XB), t2.calcSide(XA), mFang, t2.field(XA)).maxTotal;
      t2.hitMove(XA, XB, mFang, "나", "상대", xm); t2.restore(XB, t2.snap(XB));
      var ff1 = DamageCalc.run(t2.calcSide(XB), t2.calcSide(XA), mFang, t2.field(XA)).maxTotal;
      if (!XB.flash || XB.hp !== XB.max || ff1 < ff0 * 1.4 || ff1 > ff0 * 1.6) bad("타오르는불꽃 발동 " + ff0 + "→" + ff1);
      clearVol(XB); if (XB.flash) bad("타오르는불꽃: 교체해도 남음");
      plain2(XA, fSt); plain2(XB, fGar); XB.sub = 40; XB.hp = XB.max; t2.hitMove(XA, XB, mIce, "나", "상대", xm); if (XB.sub >= 40 || XB.hp < XB.max) bad("대타가 공격을 안 막음");
      XA.panel.abilSel.value = "stalwart"; XB.sub = 40; XB.hp = XB.max; t2.hitMove(XA, XB, mIce, "나", "상대", xm); if (XB.sub !== 40 || XB.hp >= XB.max) bad("굳건한신념이 대타를 무시 안 함");
      plain2(XA, fGar); plain2(XB, fGar); t2.weatherSel.value = ""; t2.terrainSel.value = ""; t2.freshBattle(); t2.accChk.checked = true;
      Math.random = function () { return 0; };
      t2.secondary(XA, XB, mIce, "상대", xm); if (XB.panel.statusSel.value !== "frz") bad("추가 효과: 냉동빔 얼음");
      force(XB, 0, "지진"); Math.random = function () { return 0.99; };
      var hx = XA.hp; t2.act(XB, 0); t2.busy = false; if (XA.hp !== hx || XB.panel.statusSel.value !== "frz") bad("추가 효과: 언 포켓몬이 움직임");
      t2.skipTurn(); Math.random = function () { return 0.5; };
      t2.hitMove(XA, XB, mFang, "나", "상대", xm); if (XB.panel.statusSel.value !== "") bad("추가 효과: 불꽃 기술에 얼음이 안 녹음");
      Math.random = function () { return 0; }; XB.hp = XB.max;
      t2.secondary(XA, XB, mSlg, "상대", xm); if (XB.panel.statusSel.value !== "psn") bad("추가 효과: 오물폭탄 독");
      XB.panel.statusSel.selectedIndex = 0; t2.acted[1] = false;
      t2.secondary(XA, XB, mFang, "상대", xm); if (!XB.flinch || XB.panel.statusSel.value !== "brn") bad("추가 효과: 불꽃엄니 화상·풀죽음");
      XB.panel.statusSel.selectedIndex = 0; XB.flinch = false;
      t2.secondary(XA, XB, mPulse, "상대", xm); if (!(XB.conf >= 2)) bad("추가 효과: 물의파동 혼란");
      var hc = XB.hp; force(XB, 0, "지진"); t2.acted[1] = false; t2.act(XB, 0); t2.busy = false; if (!(XB.hp < hc)) bad("추가 효과: 혼란 자해");
      var fPsn = CalcData.forms.filter(function (fm) { return fm.types.indexOf(7) >= 0; })[0], fSF = f2("sheerforce");
      plain2(XB, fPsn); t2.secondary(XA, XB, mSlg, "상대", xm); if (XB.panel.statusSel.value !== "") bad("추가 효과: 독 타입이 독에 걸림");
      plain2(XB, fGar); if (fSF) { plain2(XA, fSF); selectValue(XA.panel.abilSel, "sheerforce"); t2.secondary(XA, XB, mIce, "상대", xm); if (XB.panel.statusSel.value !== "") bad("추가 효과: 우격다짐인데 걸림"); }
      t2.accChk.checked = false; XB.panel.statusSel.selectedIndex = 0; plain2(XA, fGar);
      t2.secondary(XA, XB, mIce, "상대", xm); if (XB.panel.statusSel.value !== "") bad("추가 효과: 확률 반영을 껐는데 10% 효과가 걸림");
      if (!BS_SEC.icebeam || !BS_THAW.scald || secText("sludgebomb").indexOf("30%") < 0) bad("추가 효과 데이터");
      var mMoon = CalcData.moveByKo["문포스"], mWind = CalcData.moveByKo["얼다바람"], mAnc = CalcData.moveByKo["원시의힘"];
      function bst(X, i) { return +X.panel.boostIn[i].value || 0; }
      function zero(X) { for (var q4 = 1; q4 < 6; q4++) X.panel.boostIn[q4].value = 0; }
      zero(XA); zero(XB);
      if (mWind) { t2.secondary(XA, XB, mWind, "상대", xm); if (bst(XB, 5) !== -1) bad("추가 효과: 얼다바람 스피드 −1 (100%)"); }
      zero(XB); t2.accChk.checked = true; Math.random = function () { return 0.99; };
      if (mMoon) { t2.secondary(XA, XB, mMoon, "상대", xm); if (bst(XB, 3) !== 0) bad("추가 효과: 문포스가 30%인데 걸림"); Math.random = function () { return 0; }; t2.secondary(XA, XB, mMoon, "상대", xm); if (bst(XB, 3) !== -1) bad("추가 효과: 문포스 특공 −1"); }
      zero(XB); XB.hp = 0; Math.random = function () { return 0; };
      if (mAnc) { t2.secondary(XA, XB, mAnc, "상대", xm); if ([1, 2, 3, 4, 5].some(function (q5) { return bst(XA, q5) !== 1; })) bad("추가 효과: 원시의힘 자신 +1 (상대가 쓰러져도)"); }
      XB.hp = XB.max; zero(XA); zero(XB);
      if (secText("moonblast").indexOf("10% 확률로 상대 특공 −1") < 0 || secText("dracometeor").indexOf("자신 특공 −2") < 0) bad("추가 효과: 능력치 설명 " + secText("moonblast"));
    } finally { Math.random = rnd0; }
    if (fail === sec0) log.push("ok   추가 효과: 기술 " + Object.keys(BS_SEC).length + "개 (얼음·독·화상·마비·혼란·풀죽음·능력치 변화) · 얼음 녹음 · 타입 면역 · 우격다짐 · 혼란 자해 정상");
    // 구애 고정
    TB.hp = TB.max; selectValue(TA.panel.itemSel, "choicescarf"); tt.act(TA, 0); tt.busy = false;
    if (tt.why(TA, 1, tt.getMove(TA, 1)) !== "이번 턴 행동 끝") bad("턴: 행동 끝 표시"); tt.skipTurn();
    if (tt.why(TA, 1, tt.getMove(TA, 1)) !== "구애 고정" || tt.why(TA, 0, tt.getMove(TA, 0)) !== "") bad("턴: 구애 고정");
    TA.panel.itemSel.selectedIndex = 0; if (tt.why(TA, 1, tt.getMove(TA, 1)) !== "") bad("턴: 도구가 없는데 고정");
    // 속이기: 나온 첫 턴에만
    force(TA, 3, "속이기"); TB.hp = TB.max; clearVol(TA);
    tt.act(TA, 3); tt.busy = false;
    if (!(TB.hp < TB.max && TB.flinch)) bad("턴: 속이기 첫 턴");
    tt.act(TB, 0); tt.busy = false; if (TB.flinch || tt.turn < 2) bad("턴: 풀죽음 처리");
    var hfb = TB.hp; tt.act(TA, 3); tt.busy = false; if (TB.hp !== hfb) bad("턴: 속이기가 두 번째 턴에도 맞음");
    tt.skipTurn();
    // 파괴광선: 다음 행동은 반동으로 못 움직임
    if (CalcData.moveByKo["파괴광선"]) {
      force(TA, 2, "파괴광선"); TB.hp = TB.max; tt.act(TA, 2); tt.busy = false; tt.skipTurn();
      var hr = TB.hp; tt.act(TA, 0); tt.busy = false; tt.skipTurn();
      if (TB.hp !== hr || TA.recharge) bad("턴: 파괴광선 반동 턴");
    }
    // 등장 특성: 가뭄 → 쾌청 5턴, 위협 → 공격-1
    if (fDrought) { plain(TA, fDrought); selectValue(TA.panel.abilSel, "drought"); tt.weatherSel.value = ""; tt.enter(TA, tmsg); if (!(tt.weatherSel.value === "sun" && tt.tm.w.n === (TA.panel.itemSel.value === "heatrock" ? 8 : 5))) bad("등장: 가뭄"); }
    if (fIntim) { plain(TA, fIntim); selectValue(TA.panel.abilSel, "intimidate"); plain(TB, fGar); tt.enter(TA, tmsg); if (+TB.panel.boostIn[1].value !== -1) bad("등장: 위협"); }
    // 파티 배틀: 스텔스록을 깔고 교체해 들어오면 상성만큼 피해
    tt.openDeck(new DeckBuilder("S").next(), new DeckBuilder("S").next());
    TB.fx.rocks = true; var nk = 1, before0 = tt.memberHp(TB, nk)[1];
    tt.switchTo(TB, nk);
    var re = TB.form.types.reduce(function (p, x) { return p * eff(12, x); }, 1);
    if (TB.panel.abilSel.value !== "magicguard" && tt.log.firstChild.textContent.indexOf("뾰족한 바위에 찔려 " + Math.max(1, Math.floor(TB.max * re / 8)) + " 피해") < 0) bad("함정: 스텔스록 피해 " + tt.log.firstChild.textContent);
    if (!tt.acted[1]) bad("턴: 살아 있는 상태에서 교체는 행동");
    // 봇: 고른 기술은 항상 쓸 수 있는 것 · 교체 대상은 살아 있는 벤치 · 확정 KO가 있으면 공격 · 행동 순서
    var botBad = 0, botN = 0;
    ["1", "2", "3"].forEach(function (lv) {
      tt.botSel.value = lv;
      for (var bi = 0; bi < 20; bi++) {
        var fX = bi % 2 ? "D" : "S", dX = new DeckBuilder(fX).next(), dY = new DeckBuilder(fX).next(), nP = tt.pickCount(fX), pY = tt.botSelect(dY, dX, nP);
        if (pY.length !== nP || pY.some(function (m, i) { return dY.team.indexOf(m) < 0 || pY.indexOf(m) !== i; })) botBad++;
        tt.beginPicked(dX, dX.team.slice(0, nP), dY, pY, fX); tt.accChk.checked = false;
        if (!(TA.team.length === nP && TB.team.length === nP && TB.team[0].m === pY[0] && TB.team[0].seen && !TB.team[1].seen)) botBad++;
        var fresh = tt.memberSide(TB, 1); if (fresh.curHp() !== fresh.maxHp()) botBad++;
        for (var bj = 0; bj < 6; bj++) {
          var ch = tt.botChoice(); botN++;
          if (ch.sw != null) { if (ch.sw === TB.active || tt.memberHp(TB, ch.sw)[0] <= 0) botBad++; }
          else if (!ch.skip && tt.why(TB, ch.k, tt.getMove(TB, ch.k))) botBad++;
          var pk = tt.botPick(); if (pk >= 0 && (pk === TB.active || tt.memberHp(TB, pk)[0] <= 0)) botBad++;
          tt.busy = false; tt.act(TB, ch.k != null ? ch.k : 0); tt.busy = false; tt.act(TA, bj % 4); tt.busy = false;
          if (TA.hp <= 0 || TB.hp <= 0) break;
        }
      }
    });
    if (botBad) bad("봇: 못 쓰는 기술·교체를 고름 " + botBad + "/" + botN);
    // 메가진화: 메가진화 전 모습으로 나옴 · 버튼으로 1번만 · 교체해도 유지 · 초기화하면 원래대로 · 봇도 메가진화
    var dM = null, bM = new DeckBuilder("S"), megs = [];
    for (var qi = 0; qi < 80 && megs.length < 2; qi++) bM.next().team.forEach(function (m) { if (m.isMega && megs.length < 2 && !megs.some(function (x) { return x.dex === m.dex; })) megs.push(m); });
    if (megs.length === 2) { var dq = bM.next(); dM = { title: dq.title, format: "S", picks: [], team: megs.concat(dq.team.filter(function (m) { return !m.isMega && megs.every(function (x) { return x.dex !== m.dex; }); })).slice(0, 6) }; }
    if (!dM) bad("메가: 메가 세트 없음"); else {
      var mm = dM.team.filter(function (m) { return m.isMega; }), mOrder = mm.concat(dM.team.filter(function (m) { return !m.isMega; })).slice(0, 3), dF = new DeckBuilder("S").next();
      tt.botSel.value = ""; tt.beginPicked(dM, mOrder, dF, dF.team.slice(0, 3), "S"); tt.accChk.checked = false;
      var mf0 = CalcData.formFor(mm[0]), okStart = TA.form === megaBase(mm[0]) && TA.panel.itemSel.value === "" && tt.canMega(TA) && TA.team[0].m.moves.every(function (ko, q) { var g = tt.getMove(TA, q); return g && g.ko === ko; });
      var spBase = tt.speed(TA); TA.megaOn = true; var spPre = tt.speed(TA), hp0 = TA.hp, mmsg = [];
      var okEvo = tt.megaEvolve(TA, mmsg) && TA.form === mf0 && TA.panel.itemSel.value === CalcData.stoneFor(mf0) && TA.panel.abilSel.value === CalcData.abilityByKo[mm[0].activeAbility()] &&
        TA.fx.megaDone && !tt.canMega(TA) && !TA.megaOn && TA.hp === hp0 && tt.speed(TA) === spPre && mmsg[0].indexOf("메가진화했다") > 0 && TA.team[0].m.moves.every(function (ko, q) { var g = tt.getMove(TA, q); return g && g.ko === ko; });
      tt.busy = false; tt.acted = [false, false]; tt.switchTo(TA, 1);
      var okOne = TA.form === megaBase(mm[1]) && !tt.canMega(TA) && TA.mega;
      tt.busy = false; tt.acted = [false, false]; tt.switchTo(TA, 0);
      var okKeep = TA.form === mf0;
      tt.reset();
      var okReset = TA.form === megaBase(mm[0]) && tt.canMega(TA) && !TA.fx.megaDone && TA.panel.itemSel.value === "";
      tt.botSel.value = "2"; tt.beginPicked(dF, dF.team.slice(0, 3), dM, mOrder, "S"); var bc = tt.botChoice();
      var okBot = bc.k != null && TB.megaOn && tt.calcSide(TB, true).form === mf0 && tt.calcSide(TB).form === megaBase(mm[0]);
      if (!(okStart && okEvo && okOne && okKeep && okReset && okBot)) bad("메가진화: 시작 " + okStart + " · 진화 " + okEvo + " · 1번만 " + okOne + " · 유지 " + okKeep + " · 초기화 " + okReset + " · 봇 " + okBot + " (" + spBase + "→" + spPre + ")");
      TB.megaOn = false; tt.botSel.value = "";
    }
    tt.botSel.value = "3"; tt.open(mt[0], mt[1], "S");
    var killer = [0, 1, 2, 3].filter(function (q) { var mo = tt.getMove(TB, q); return mo && mo.mv && DamageCalc.run(tt.calcSide(TB), tt.calcSide(TA), mo.mv, tt.field(TA)).error === null; });
    if (killer.length) { TA.hp = 1; var kc = tt.botChoice(); var km = kc.k != null ? tt.getMove(TB, kc.k) : null; if (!(km && km.mv)) bad("봇 상: 확정 KO인데 공격 안 함 " + JSON.stringify(kc)); TA.hp = TA.max; }
    plain(TA, fGar); plain(TB, fGar); force(TA, 0, "지진"); force(TB, 0, "지진"); force(TB, 1, "방어"); force(TA, 2, "신속");
    var eA = { S: TA, c: { k: 0 } }, eB = { S: TB, c: { k: 1 } };
    if (tt.turnOrder([eA, eB])[0] !== eB) bad("순서: 방어(+4)가 먼저");
    if (tt.turnOrder([{ S: TB, c: { k: 0 } }, { S: TA, c: { sw: 1 } }])[0].S !== TA) bad("순서: 교체가 먼저");
    TA.panel.spIn[5].value = 32; TB.panel.spIn[5].value = 0; tt.trChk.checked = false;
    if (tt.turnOrder([{ S: TB, c: { k: 0 } }, { S: TA, c: { k: 0 } }])[0].S !== TA) bad("순서: 빠른 쪽이 먼저");
    tt.trChk.checked = true;
    if (tt.turnOrder([{ S: TA, c: { k: 0 } }, { S: TB, c: { k: 0 } }])[0].S !== TB) bad("순서: 트릭룸이면 느린 쪽이 먼저");
    if (CalcData.moveByKo["신속"] && tt.turnOrder([{ S: TB, c: { k: 0 } }, { S: TA, c: { k: 2 } }])[0].S !== TA) bad("순서: 신속(+2)이 먼저");
    tt.trChk.checked = false; tt.botSel.value = "";
    // 고른 뒤 앙코르·도발을 당해도 턴이 멈추지 않음
    tt.freshBattle(); plain(TA, fGar); plain(TB, fGar); force(TA, 0, "지진"); force(TA, 1, "칼춤");
    TA.lastK = 0; TA.enc = { k: 0, n: 3 }; var he = TB.hp; tt.act(TA, 1, true); tt.busy = false;
    if (!(tt.acted[0] && TB.hp < he)) bad("턴: 앙코르 당한 뒤 고른 기술 대신 앙코르 기술");
    tt.skipTurn(); TA.enc = null; TA.taunt = 2; tt.act(TA, 1, true); tt.busy = false;
    if (!(tt.acted[0] && +TA.panel.boostIn[1].value === 0)) bad("턴: 도발 당한 뒤 변화기는 실패로 행동 소모");
    tt.skipTurn(); TA.taunt = 0;
    for (var g = 0; g < 120; g++) {
      bt.busy = false;
      var X = bt.sides[g % 2];
      if (g % 5 === 4 || X.hp <= 0) bt.switchTo(X, Math.floor(Math.random() * 6)); else bt.act(X, g % 4);
      acts++;
      bt.sides.forEach(function (Y) { for (var k = 0; k < Y.team.length; k++) { var hp = bt.memberHp(Y, k); if (!(hp[0] >= 0 && hp[0] <= hp[1])) bad("파티 배틀: HP 범위 " + k + " " + hp); } });
    }
    bt.busy = false;
  } catch (e) { bad("배틀 오류: " + e.message); }
  if (fail === bbefore) log.push("ok   배틀 시뮬레이터 최저 난수 = 계산기 최저 피해 · 변화기·초기화·자리 바꾸기 정상 · 파티 배틀(교체·상대 파티 랜덤) 정상 · 턴 진행(턴 끝 화상·먹다남은음식·날씨 5턴·방어·잠듦·구애 고정·속이기·가뭄·위협·스텔스록) 정상 · 봇(하·중·상) 선출·선택·교체·행동 순서 정상 · 메가진화(진화 전 등장·1번만·유지·초기화·봇) · 행동 " + acts + "회");
  log.push(fail ? "[self-test] FAIL " + fail + "건" : "[self-test] PASS");
  return log.join("\n");
}

window.CDL = { selfTest: selfTest, TeamKit: TeamKit, Data: Data, Explain: Explain, DamageCalc: DamageCalc, CalcData: CalcData, App: App, sideOf: sideOf, CalcField: CalcField, DeckBuilder: DeckBuilder, TopTeams: TopTeams, Roles: Roles, guideProblemsD: guideProblemsD, guideProblemsS: guideProblemsS };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
