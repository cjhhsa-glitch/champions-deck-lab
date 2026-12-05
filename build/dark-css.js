// 다크 모드 CSS를 app.css에서 자동으로 만듦 (빌드 때 build-web.js가 불러 씀)
// 규칙: 밝은 배경 → 어두운 배경, 어두운 글자 → 밝은 글자, 밝은 테두리 → 어두운 테두리. 색상(hue)은 그대로 두고,
// 진한 색 배지(타입 칩 등)·흰 글자는 손대지 않음. 모든 규칙을 "html.cdl-dark 선택자"로 한 번 더 써서 원래 우선순위를 유지.
'use strict';

function parseColor(s) {
  let m = /^#([0-9a-f]{3,8})$/i.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('');
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = /^rgba?\(([^)]*)\)$/i.exec(s);
  if (m) { const p = m[1].split(',').map(x => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  return null;
}
function toHsl(c) {
  const r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return { h, s, l };
}
function fromHsl(h, s, l, a) {
  function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
  let r, g, b;
  if (s === 0) r = g = b = l;
  else { const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3); }
  const hx = x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0');
  return a < 1 ? 'rgba(' + [r, g, b].map(x => Math.round(x * 255)).join(',') + ',' + a + ')' : '#' + hx(r) + hx(g) + hx(b);
}
// kind: bg | text | border → 바꾼 색, 바꿀 필요 없으면 null
// (흰색·회색 계열은 살짝 푸른 슬레이트 톤으로)
function darken(c, kind) {
  let { h, s, l } = toHsl(c);
  if (s < 0.06) { h = 0.61; s = 0.12; }
  if (kind === 'bg') { if (l < 0.78 || c.a < 0.5) return null; return fromHsl(h, Math.min(0.5, s * 0.42), 0.13 + (1 - l) * 0.6, c.a); }
  if (kind === 'border') { if (l < 0.7 || c.a < 0.3) return null; return fromHsl(h, Math.min(0.45, s * 0.45), 0.22 + (1 - l) * 0.5, c.a); }
  if (kind === 'text') { if (l > 0.55 || c.a < 0.5) return null; return fromHsl(h, Math.min(s, 0.85), 0.93 - l * 0.45, c.a); }  // (회색 글자는 위에서 살짝 푸르게)
  return null;
}
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g, HAS_COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\(/;
function mapColors(v, kind) {
  let changed = false;
  const out = v.replace(COLOR_RE, m => { const c = parseColor(m); if (!c) return m; const d = darken(c, kind); if (d) { changed = true; return d; } return m; });
  return { v: out, changed };
}
function kindOf(prop) {
  if (/^background/.test(prop)) return 'bg';
  if (prop === 'color' || prop === '-webkit-text-fill-color') return 'text';
  if (/^border|^outline|^box-shadow$/.test(prop)) return 'border';
  return null;
}
// 루트 변수(색 팔레트)는 이름으로 종류를 정함
const VAR_KIND = { '--bg': 'bg', '--card': 'bg', '--pick': 'bg', '--line': 'border', '--ink': 'text', '--muted': 'text', '--pickInk': 'text', '--warn': 'text' };
// 배틀 화면 배경(하늘·땅·발판)은 낮 풍경 그대로
const SKIP_SEL = /cdl-stage|cdl-ground|cdl-plat\b/;

// ── 간단한 CSS 파서 (주석 제거 → 규칙 / @블록 중첩) ──
function parse(src) {
  src = src.replace(/\/\*[\s\S]*?\*\//g, '');
  let i = 0;
  function block() {
    const nodes = [];
    while (i < src.length) {
      while (i < src.length && /\s/.test(src[i])) i++;
      if (i >= src.length || src[i] === '}') { i++; return nodes; }
      const open = src.indexOf('{', i), semi = src.indexOf(';', i);
      if (src[i] === '@' && semi >= 0 && (open < 0 || semi < open)) { i = semi + 1; continue; }  // @import 같은 한 줄 규칙
      const head = src.slice(i, open).trim(); i = open + 1;
      if (head[0] === '@') nodes.push({ at: head, kids: /^@keyframes/.test(head) ? (skipBlock(), []) : block() });
      else { const close = src.indexOf('}', i); nodes.push({ sel: head, body: src.slice(i, close) }); i = close + 1; }
    }
    return nodes;
  }
  function skipBlock() { let d = 1; while (i < src.length && d) { if (src[i] === '{') d++; else if (src[i] === '}') d--; i++; } }
  return block();
}
function decls(body) {
  return body.split(';').map(x => x.trim()).filter(Boolean).map(x => { const k = x.indexOf(':'); return [x.slice(0, k).trim(), x.slice(k + 1).trim()]; });
}
function darkRule(r) {
  const ds = decls(r.body), out = [];
  const skip = SKIP_SEL.test(r.sel);
  // 이 규칙의 배경이 진한 색(바꾸지 않음)이면 글자색도 그대로 둠
  const bg = ds.filter(d => kindOf(d[0]) === 'bg' && HAS_COLOR.test(d[1]));
  const bgKept = bg.length > 0 && bg.every(d => !mapColors(d[1], 'bg').changed);
  for (const [p, v] of ds) {
    let kind = VAR_KIND[p] || kindOf(p);
    if (!kind) continue;
    if (!HAS_COLOR.test(v)) { if (!VAR_KIND[p]) out.push(p + ':' + v); continue; }  // 색이 없는 값도 그대로 다시 써서 우선순위 유지
    if (skip || (kind === 'text' && bgKept)) { out.push(p + ':' + v); continue; }
    out.push(p + ':' + mapColors(v, kind).v);
  }
  if (!out.length) return '';
  const sel = r.sel.split(',').map(s => 'html.cdl-dark ' + s.trim()).join(',');
  return sel + '{' + out.join(';') + '}';
}
function emit(nodes) {
  return nodes.map(n => n.at ? (/^@keyframes/.test(n.at) ? '' : (s => s ? n.at + '{' + s + '}' : '')(emit(n.kids))) : darkRule(n)).filter(Boolean).join('\n');
}
// 자동 변환 뒤에 덧붙이는 손질 (페이지 바탕은 카드보다 한 단계 어둡게 · 기본 입력칸도 어둡게)
const EXTRA = `
html.cdl-dark .cdl,html.cdl-dark .cdl-modal,html.cdl-dark .cdl-dd,html.cdl-dark .cdl-tip{color-scheme:dark;--bg:#101318;--track:#2a303b}
html.cdl-dark .cdl{background:#101318}
html.cdl-dark .cdl-tabwrap{background:#101318}
html.cdl-dark .cdl input,html.cdl-dark .cdl select,html.cdl-dark .cdl textarea{background-color:#1a1f27;color:var(--ink);border-color:#353c48}
html.cdl-dark .cdl img{image-rendering:pixelated}
html.cdl-dark .cdl ::placeholder{color:#7d8696}
`;
module.exports = function darkCss(css) { return '\n/* ── 다크 모드 (dark-css.js 자동 생성) ── */\n' + emit(parse(css)) + EXTRA; };
