// ============================================================
// 화면 구성: 14개 장. 모든 시각은 내레이션 줄 id 기준(timeline.json)
// ============================================================
const FINAL_Q1 = '완벽하지 않은 인간들이 운영하는 국가에,';
const FINAL_Q2 = '우리는 어디까지 권력을 허용할 것인가.';
const FINAL_Q3 = '그리고 그 결정이 틀렸을 때, 그 대가는 누가 치러야 하는가.';

// ---------- 공통 조립 도구 ----------
// 가려진 '마지막 질문' 띠: 장 표지마다 화면 아래에 깔린다
function redactStrip(K, at, { x = 120, y = 860, size = 26, d = 0.6 } = {}) {
  K.tag('마지막 질문 · 비공개', { at, d, x, y: y - 46, size: 20, fill: C.red, color: C.cream });
  let cx = x;
  for (const w of (FINAL_Q1 + ' ' + FINAL_Q2).split(' ')) {
    const ww = measure(w, size, F.sans, 900);
    K.redact({ at, d: d + 0.05, x: cx, y: y - size * 0.85, w: ww, h: size * 1.1 });
    cx += ww + size * 0.45;
  }
}
// 장 표지
function chapter(n, short, title, at, sub, extra, opt = {}) {
  card(at, { chapter: n, short, lead: opt.lead ?? 1.9, mode: opt.mode || 'paper', push: 0.04 }, (g, K) => {
    K.bg({ dot: opt.dot, glow: opt.dot === C.teal ? C.tealL : C.mustL, gx: 1500, gy: 430, gR: 720 });
    const t0 = at2t(at, -(opt.lead ?? 1.9) + 0.25);
    K.num(String(n).padStart(2, '0'), { at: t0, x: 1840, y: 700, size: 560, anchor: 'end', fill: opt.dot === C.teal ? C.teal : C.must, dot: K.ink });
    K.tag('FILE ' + String(n).padStart(2, '0'), { at: t0, d: 0.1, x: 124, y: 300, size: 30, fill: C.red });
    const lines = title.split('\n');
    const hs0 = lines.length > 1 ? 118 : 132, hw = Math.max(...lines.map(ln => measure(ln, hs0, F.serif, 900)));
    const hsz = Math.min(hs0, hs0 * 880 / hw);
    lines.forEach((ln, i) => K.head(ln, { at: t0, d: 0.25 + i * 0.3, x: 120, y: 450 + i * 140, size: hsz, shadow: opt.dot === C.teal ? C.teal : C.must }));
    if (sub) K.text(sub, { at: t0, d: 0.9, x: 124, y: 450 + lines.length * 140 - 20, size: 40, weight: 700, fill: K.dark ? C.mustL : C.ink2, maxW: 1100 });
    if (n < 14 && !opt.noStrip) redactStrip(K, t0, { d: 1.0 });
    if (extra) extra(K);
  });
}
// 증거물 머리: 코드 태그 + 주장(따옴표)
function exhibit(at, code, claim, side, build, spec = {}) {
  card(at, { push: 0.03, ...spec }, (g, K) => {
    const col = side === 'pro' ? C.must : C.teal;
    K.bg({ dot: col, glow: side === 'pro' ? C.mustL : C.tealL, gx: 1650, gy: 250, gR: 600 });
    K.tag('증거물 ' + code, { at, x: 120, y: 205, size: 30, fill: col, color: C.ink });
    K.tag(side === 'pro' ? '찬성 측 주장' : '반대 측 주장', { at, d: 0.1, x: 120 + measure('증거물 ' + code, 30, F.sans) + 60, y: 205, size: 30, fill: K.ink });
    K.head('“' + claim + '”', { at, d: 0.15, x: 120, y: 330, size: claim.length > 16 ? 76 : 92, shadow: col, stagger: 0.03 });
    build(K, col);
  });
}
function plain(at, build, spec = {}) {
  card(at, { push: 0.03, ...spec }, (g, K) => { K.bg({ dot: spec.dot, glow: spec.glow, f: spec.f }); build(K); });
}
function dark(at, build, spec = {}) {
  card(at, { push: 0.04, mode: 'dark', ...spec }, (g, K) => { K.bg({ cx: spec.cx, cy: spec.cy }); build(K); });
}
// 목록: rows = [[text, at, mark?]], mark: 'o' | 'x' | 'q'
function rows(K, list, { x = 140, y = 430, gap = 92, size = 50, maxW = 1500, num = true, col = C.must } = {}) {
  list.forEach(([s, at, mark, d = 0], i) => {
    const yy = y + i * gap;
    if (num) K.tag(String(i + 1), { at, d, x, y: yy, size: 30, fill: col, color: C.ink });
    K.text(s, { at, d: d + 0.05, x: x + (num ? 80 : 0), y: yy, size, weight: 900, maxW });
    if (mark === 'x') K.stamp('✕', { at, d: d + 0.5, x: x + (num ? 80 : 0) + Math.min(maxW, measure(s, size, F.sans, 900)) + 70, y: yy - 16, size: 52, rot: 6, shake: 4 });
  });
}
// 상자 + 제목 + 본문
function panel(K, { at, d = 0, x, y, w, h, title, body, col = C.must, tsize = 46, bsize = 36, fill, tfill }) {
  K.box({ at, d, x, y, w, h, fill });
  if (title) K.text(title, { at, d: d + 0.12, x: x + 34, y: y + 34 + tsize * 0.9, size: tsize, weight: 900, maxW: w - 68, fill: tfill || K.ink, family: F.sans });
  if (body) K.text(body, { at, d: d + 0.25, x: x + 34, y: y + 34 + tsize * 0.9 + 26 + bsize * 1.1, size: bsize, weight: 700, maxW: w - 68, fill: K.dark ? C.cream : C.ink2, lh: 1.35 });
}
// 집행 명령서(가상)
function docSheet(K, { at, d = 0, x = 980, y = 150, s = 1, rot = -2.5, pen = true, penAt, highlight = [], hideNote = false }) {
  const dg = el('g', {}, K.g);
  const W = 760, H = 900;
  el('rect', { x: 16, y: 18, width: W, height: H, fill: C.tealL, class: 'mul' }, dg);
  el('rect', { x: 0, y: 0, width: W, height: H, fill: C.cream, stroke: C.ink, 'stroke-width': 6 }, dg);
  halftone(dg, { x0: 0, y0: 0, w: W, h: H, step: 20, angle: 20, color: C.mustL, f: (px, py) => 0.18 + 0.25 * clamp(py / H), maxK: 0.55 }).setAttribute('class', 'mul');
  txt(dg, '사 형 집 행 명 령 서', { x: W / 2, y: 120, 'font-size': 58, 'font-family': F.serif, 'font-weight': 900, 'text-anchor': 'middle', fill: C.ink });
  el('line', { x1: 60, y1: 160, x2: W - 60, y2: 160, stroke: C.ink, 'stroke-width': 4 }, dg);
  const fields = [['사건번호', '2026-0001'], ['성　　명', ''], ['형　　명', '사형 (확정)'], ['재판 상태', '종결']];
  const hls = [];
  fields.forEach(([a, b], i) => {
    const yy = 250 + i * 92;
    txt(dg, a, { x: 70, y: yy, 'font-size': 36, 'font-family': F.sans, 'font-weight': 700, fill: C.ink2 });
    if (i === 1) el('rect', { x: 260, y: yy - 36, width: 260, height: 44, fill: C.ink }, dg);
    else txt(dg, b, { x: 260, y: yy, 'font-size': 38, 'font-family': F.sans, 'font-weight': 900, fill: C.ink });
    el('line', { x1: 60, y1: yy + 26, x2: W - 60, y2: yy + 26, stroke: C.dim, 'stroke-width': 2 }, dg);
    const hr = el('rect', { x: 250, y: yy - 44, width: 300, height: 60, fill: C.must, class: 'mul', opacity: 0 }, dg);
    hls.push(hr);
  });
  txt(dg, '위 사람에 대한 확정된 형의 집행을 명함.', { x: 70, y: 660, 'font-size': 32, 'font-family': F.sans, 'font-weight': 700, fill: C.ink2 });
  txt(dg, '서명', { x: 70, y: 800, 'font-size': 40, 'font-family': F.sans, 'font-weight': 900, fill: C.ink });
  const signLine = el('line', { x1: 170, y1: 808, x2: W - 80, y2: 808, stroke: C.ink, 'stroke-width': 5 }, dg);
  const signHL = el('rect', { x: 160, y: 740, width: W - 230, height: 90, fill: C.mustL, class: 'mul', opacity: 0 }, dg);
  if (!hideNote) txt(dg, '※ 이해를 돕기 위한 가상의 서류', { x: W - 40, y: H - 28, 'font-size': 22, 'font-family': F.sans, 'font-weight': 700, fill: C.dim, 'text-anchor': 'end' });
  // 펜
  const pg = el('g', {}, dg);
  el('rect', { x: -14, y: -300, width: 28, height: 260, rx: 12, fill: C.ink }, pg);
  el('rect', { x: -14, y: -300, width: 28, height: 70, rx: 12, fill: C.red }, pg);
  el('path', { d: 'M-14 -40 L14 -40 L3 0 L-3 0 Z', fill: C.must, stroke: C.ink, 'stroke-width': 3 }, pg);
  pg.setAttribute('filter', 'url(#boil)');
  const t0 = at2t(at, d), tp = penAt ? at2t(penAt) : Infinity;
  if (penAt && pen) K.ev(penAt, 'pen');
  K.up(t => {
    if (t < t0) { op(dg, 0); return; }
    op(dg, 1);
    const p = seg(t, t0, t0 + 0.5);
    dg.setAttribute('transform', `translate(${x} ${y + 300 * (1 - E.out(p))}) rotate(${rot}) scale(${s})`);
    for (const [i, a] of highlight) if (i !== 'sign') op(hls[i], seg(t, at2t(a), at2t(a) + 0.3) * 0.85);
    const hs = highlight.find(h => h[0] === 'sign');
    if (hs) op(signHL, seg(t, at2t(hs[1]), at2t(hs[1]) + 0.3) * 0.9);
    const pp = penAt ? E.out(seg(t, tp, tp + 0.8)) : 0;
    show(pg, pen && t >= tp);
    tf(pg, lerp(W + 200, W - 160, pp), lerp(560, 770, pp) + Math.sin(t * 1.7) * 6, 1, 28 + Math.sin(t * 1.3) * 2);
  });
  return dg;
}
// 순환 고리 다이어그램: nodes 원형 배치, 화살표 순서대로
function loop(K, items, { cx = 1260, cy = 560, R = 270, col = C.red, size = 34 } = {}) {
  const n = items.length;
  const pts = items.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
  items.forEach(([label, at, d = 0], i) => {
    const [x, y] = pts[i];
    const w = Math.max(...wrap(label, size, F.sans, 900, 300).map(s => measure(s, size, F.sans, 900))) + 50;
    const lines = wrap(label, size, F.sans, 900, 300);
    const h = lines.length * size * 1.3 + 36;
    K.box({ at, d, x: x - w / 2, y: y - h / 2, w, h, fill: C.cream, r: 12 });
    K.text(label, { at, d: d + 0.1, x, y: y - h / 2 + 18 + size, size, weight: 900, maxW: 300, anchor: 'middle', lh: 1.3 });
  });
  items.forEach(([, at, d = 0], i) => {
    const a0 = -Math.PI / 2 + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
    const am = (a0 + a1) / 2, R2 = R * 1.22;
    const p0 = [cx + R * Math.cos(a0 + 0.42), cy + R * Math.sin(a0 + 0.42)];
    const p1 = [cx + R * Math.cos(a1 - 0.42), cy + R * Math.sin(a1 - 0.42)];
    const nx = items[(i + 1) % n];
    K.line({ at: nx[1], d: (nx[2] || 0) - 0.3, pts: [p0, [cx + R2 * Math.cos(am), cy + R2 * Math.sin(am)], p1], curve: true, color: col, width: 7, arrow: true, dur: 0.5 });
  });
}
const X = (K, at, x, y, d = 0, size = 64) => K.stamp('✕', { at, d, x, y, size, rot: 4, shake: 5 });
const O = (K, at, x, y, d = 0, size = 64) => K.stamp('○', { at, d, x, y, size, rot: -4, shake: 5, color: C.teal });

// ============================================================
function buildCards() {
  // ================= FILE 01 서류 한 장 =================
  card('s01_001', { chapter: 1, short: '서류 한 장', lead: 0.4, push: 0.0,
    cam: [['s01_002', 0, 1.2, 1240, 700, 1.25], ['s01_004', 0, 1.0, 1290, 470, 1.15], ['s01_006', 0, 1.0, 1300, 640, 1.2], ['s01_007', -0.05, 0.35, 1210, 940, 1.9]] }, (g, K) => {
    K.bg({ glow: C.mustL, gx: 1320, gy: 560, gR: 760 });
    K.head('서류 한 장.', { at: 's01_001', d: 0.1, x: 120, y: 420, size: 128, out: 's01_002' });
    docSheet(K, { at: 's01_001', d: -0.3, x: 920, y: 150, penAt: 's01_006', highlight: [['sign', 's01_002'], [2, 's01_004'], [3, 's01_005']] });
    K.head('서명하시겠습니까?', { at: 's01_007', d: 0.05, x: 1210, y: 1128, size: 64, anchor: 'middle', shadow: C.red, stagger: 0.04 });
  });
  dark('s01_008', K => {
    K.head('그 답을', { at: 's01_008', x: 140, y: 400, size: 130, shadow: C.red });
    K.head('기억해 두세요.', { at: 's01_008', d: 0.4, x: 140, y: 560, size: 130, shadow: C.red });
    K.box({ at: 's01_009', x: 1120, y: 250, w: 620, h: 470, fill: C.mustL, stroke: C.ink, rot: 3 });
    K.text('나의 처음 답', { at: 's01_009', d: 0.1, x: 1170, y: 340, size: 44, weight: 900, fill: C.ink });
    K.text('□  서명한다', { at: 's01_009', d: 0.25, x: 1180, y: 450, size: 46, weight: 900, fill: C.ink });
    K.text('□  서명하지 않는다', { at: 's01_009', d: 0.35, x: 1180, y: 540, size: 46, weight: 900, fill: C.ink });
    K.text('→ 영상 끝에서 다시 확인', { at: 's01_009', d: 0.6, x: 1180, y: 650, size: 34, weight: 700, fill: C.ink2 });
    K.text('같은 답이 나올까?', { at: 's01_010', x: 144, y: 700, size: 48, weight: 900, fill: C.mustL });
  }, { cx: 1400 });
  plain('s01_011', K => {
    K.head('법에는 있다. 그런데—', { at: 's01_011', x: 120, y: 290, size: 92 });
    rows(K, [['법에 사형이 있다', 's01_012'], ['법원은 사형을 선고하고, 확정해 왔다', 's01_013'], ['그런데 집행은 없다 (알려진 바)', 's01_014']], { x: 140, y: 450, gap: 110, size: 50, maxW: 900 });
    O(K, 's01_012', 1080, 430, 0.4); O(K, 's01_013', 1080, 540, 0.6);
    K.num('1997', { at: 's01_014', d: 0.9, x: 1840, y: 900, size: 380, anchor: 'end', fill: C.red });
    K.text('이후 집행 기록 없음', { at: 's01_014', d: 1.3, x: 1840, y: 600, size: 40, weight: 900, anchor: 'end', fill: C.red });
  }, { glow: C.mustL });
  plain('s01_015', K => {
    K.head('여러분이 살아온 시간 전부', { at: 's01_015', x: 120, y: 300, size: 92 });
    const y = 620;
    K.line({ at: 's01_015', d: 0.3, pts: [[160, y], [1760, y]], width: 10, dur: 1.2 });
    K.text('1997', { at: 's01_015', d: 0.3, x: 160, y: y + 80, size: 52, weight: 400, family: F.num, anchor: 'middle' });
    K.text('2026', { at: 's01_015', d: 1.3, x: 1760, y: y + 80, size: 52, weight: 400, family: F.num, anchor: 'middle' });
    K.box({ at: 's01_016', x: 560, y: y - 150, w: 1200, h: 110, fill: C.mustL, r: 10 });
    K.text('지금 이 영상을 보는 여러분의 인생', { at: 's01_016', d: 0.1, x: 1160, y: y - 80, size: 44, weight: 900, anchor: 'middle' });
    K.text('사형은 법전 안에만 있었다', { at: 's01_016', d: 0.8, x: 960, y: y + 210, size: 58, weight: 900, anchor: 'middle', fill: C.red });
  });
  plain('s01_017', K => {
    K.head('있는데, 쓰지 않는 형벌.', { at: 's01_017', x: 120, y: 440, size: 122 });
    K.head('선고는 되는데, 집행은 되지 않는 판결.', { at: 's01_018', x: 120, y: 640, size: 96, shadow: C.teal });
  }, { glow: C.tealL, push: 0.05 });
  plain('s01_019', K => {
    K.text('“사형제, 찬성이냐 반대냐”', { at: 's01_019', x: 960, y: 330, size: 70, weight: 900, anchor: 'middle', fill: C.dim });
    K.line({ at: 's01_019', d: 1.6, pts: [[500, 312], [1420, 312]], color: C.red, width: 10, dur: 0.4 });
    K.text('한 걸음 더', { at: 's01_019', d: 2.0, x: 960, y: 450, size: 44, weight: 900, anchor: 'middle', fill: C.red });
    K.head('국가는 이미 확정된 사형을,', { at: 's01_020', x: 960, y: 620, size: 96, anchor: 'middle' });
    K.head('실제로 집행해야 할까?', { at: 's01_020', d: 0.6, x: 960, y: 770, size: 112, anchor: 'middle', shadow: C.red });
  }, { push: 0.05 });
  plain('s01_021', K => {
    K.head('그리고, 더 근본적인 질문 하나', { at: 's01_021', x: 120, y: 330, size: 84 });
    K.box({ at: 's01_022', x: 120, y: 450, w: 1680, h: 300, fill: C.cream });
    K.tag('마지막 질문', { at: 's01_022', d: 0.1, x: 170, y: 530, size: 30, fill: C.red });
    let cx = 180;
    for (const w of FINAL_Q1.split(' ')) { const ww = measure(w, 56, F.sans, 900); K.redact({ at: 's01_022', d: 0.4, x: cx, y: 580, w: ww, h: 60 }); cx += ww + 22; }
    cx = 180;
    for (const w of FINAL_Q2.split(' ')) { const ww = measure(w, 56, F.sans, 900); K.redact({ at: 's01_022', d: 0.6, x: cx, y: 660, w: ww, h: 60 }); cx += ww + 22; }
    K.stamp('비공개', { at: 's01_023', d: 0.5, x: 1500, y: 640, size: 120, rot: -10 });
  });

  // ================= FILE 02 개념 =================
  chapter(2, '개념 정리', '찬성하는데\n반대할 수 있다', 's02_001', '“사형에 찬성하세요?”라는 질문 속에 숨은 네 개의 질문');
  plain('s02_003', K => {
    K.text('“사형에 찬성하세요?”', { at: 's02_003', x: 960, y: 260, size: 64, weight: 900, anchor: 'middle' });
    const steps = [['존치', '법에 형벌로 남겨둔다', 's02_004'], ['선고', '법원이 사건에 내린다', 's02_005'], ['확정', '불복 절차가 끝난다', 's02_006'], ['집행', '국가가 실제로 실행한다', 's02_007']];
    steps.forEach(([a, b, at], i) => {
      const x = 140 + i * 420, y = 760 - i * 110;
      K.box({ at, x, y, w: 380, h: 200 + i * 110, fill: i === 3 ? C.mustL : C.cream });
      K.text(a, { at, d: 0.1, x: x + 190, y: y + 90, size: 72, weight: 400, family: F.num, anchor: 'middle' });
      K.text(b, { at, d: 0.2, x: x + 190, y: y + 150, size: 30, weight: 700, anchor: 'middle', maxW: 340, fill: C.ink2 });
      if (i < 3) K.line({ at: steps[i + 1][2], d: -0.2, pts: [[x + 300, y - 30], [x + 420, y - 140]], color: C.ink, width: 6, arrow: true, dur: 0.3 });
    });
    K.stamp('멈춤', { at: 's02_008', d: 1.6, x: 1600, y: 470, size: 110, rot: -12 });
    K.tag('사실상 미집행', { at: 's02_009', d: 1.4, x: 1390, y: 330, size: 40, fill: C.red });
    K.text('≠ 법률상 폐지 (입법으로 제도 자체를 없앰)', { at: 's02_010', x: 140, y: 400, size: 38, weight: 900, fill: C.teal, maxW: 780 });
  }, { push: 0.02 });
  plain('s02_011', K => {
    K.head('이런 사람도 있을 수 있다', { at: 's02_011', x: 120, y: 280, size: 84 });
    K.person({ at: 's02_012', x: 330, y: 640, s: 1.6, fill: C.must });
    panel(K, { at: 's02_012', d: 0.2, x: 520, y: 380, w: 520, h: 230, title: '존치  ○', body: '실제 집행  ✕', tsize: 52, bsize: 52 });
    K.person({ at: 's02_013', x: 1180, y: 640, s: 1.6, fill: C.teal });
    panel(K, { at: 's02_013', d: 0.2, x: 1370, y: 380, w: 440, h: 230, title: '집행  ✕', body: '당장 폐지  △', tsize: 52, bsize: 52 });
    K.head('존치 찬성 ≠ 집행 찬성', { at: 's02_014', x: 960, y: 820, size: 100, anchor: 'middle', shadow: C.red });
  });
  plain('s02_015', K => {
    K.box({ at: 's02_015', x: 560, y: 260, w: 800, h: 480, fill: C.mustL, rot: -2 });
    K.text('메모', { at: 's02_015', d: 0.1, x: 640, y: 360, size: 40, weight: 900, fill: C.red });
    K.text('존치 찬성 ≠ 집행 찬성', { at: 's02_015', d: 0.2, x: 640, y: 480, size: 60, weight: 900 });
    K.text('→ 여론 이야기에서 다시 꺼낼 것', { at: 's02_015', d: 0.4, x: 640, y: 590, size: 42, weight: 700, fill: C.ink2 });
    K.dots({ color: C.red, step: 14, angle: 0, x0: 930, y0: 230, w: 60, h: 60, f: radial(960, 260, 30, 0.4), maxK: 0.7 });
  });

  // ================= FILE 03 구조 =================
  chapter(3, '구조', '누가 멈춰 세웠나', 's03_001', '법도, 판결도 있는데 왜 집행이 안 될까');
  plain('s03_004', K => {
    K.head('한 사람이 막고 있는 게 아니다', { at: 's03_005', x: 120, y: 260, size: 80 });
    const nodes = [['국회', '법을 만든다', 's03_007', 180], ['법원', '형을 선고한다', 's03_007', 760, 1.2], ['법무부', '집행 명령 권한', 's03_008', 1340]];
    nodes.forEach(([a, b, at, x, d = 0]) => {
      panel(K, { at, d, x, y: 380, w: 420, h: 230, title: a, body: b, tsize: 64, bsize: 38 });
      K.dots({ color: C.red, step: 12, angle: 0, x0: x + 190, y0: 360, w: 40, h: 40, f: radial(x + 210, 380, 20, 0.3), maxK: 0.7 });
    });
    K.line({ at: 's03_008', d: 0.4, pts: [[390, 380], [970, 360], [1550, 380]], color: C.red, width: 5, dur: 0.8, curve: true });
    panel(K, { at: 's03_009', x: 1080, y: 680, w: 720, h: 190, title: '형사소송법 465조 · 466조', body: '집행 명령과 그 시기를 정한다', tsize: 46, bsize: 36, fill: C.mustL });
  });
  plain('s03_010', K => {
    K.head('헌법은?', { at: 's03_010', x: 120, y: 290, size: 110 });
    panel(K, { at: 's03_011', x: 120, y: 380, w: 780, h: 230, title: '헌법 110조 4항', body: '사형 선고에 대한 언급이 있다', tsize: 56, bsize: 38 });
    K.num('2010', { at: 's03_012', x: 1800, y: 560, size: 300, anchor: 'end', fill: C.teal });
    K.text('헌법재판소: 형법의 사형 조항 합헌', { at: 's03_012', d: 0.5, x: 1800, y: 640, size: 42, weight: 900, anchor: 'end' });
    K.tag('주의', { at: 's03_013', x: 120, y: 720, size: 36, fill: C.red });
    K.text('언급 ≠ 반드시 유지하라는 명령', { at: 's03_014', x: 260, y: 735, size: 46, weight: 900, maxW: 1300 });
    K.text('합헌 결정 = 그 시점의 판단', { at: 's03_015', x: 260, y: 830, size: 46, weight: 900, maxW: 1300, fill: C.teal });
  });
  plain('s03_016', K => {
    K.head('책임이 흩어진다', { at: 's03_016', x: 120, y: 270, size: 100 });
    const nodes = [['만드는 곳', 300], ['내리는 곳', 960], ['실행하는 곳', 1620]];
    nodes.forEach(([a, x], i) => { K.box({ at: 's03_017', d: i * 0.25, x: x - 220, y: 470, w: 440, h: 150 }); K.text(a, { at: 's03_017', d: i * 0.25 + 0.1, x, y: 565, size: 54, weight: 900, anchor: 'middle' }); });
    K.tag('“그래서 집행할 거냐”', { at: 's03_018', x: 960, y: 400, size: 40, fill: C.red, anchor: 'middle' });
    nodes.forEach(([, x], i) => K.line({ at: 's03_018', d: 1.0 + i * 0.15, pts: [[960, 410], [x, 460]], color: C.red, width: 5, dash: '14 12', dur: 0.4 }));
    K.line({ at: 's03_019', pts: [[300, 700], [960, 780], [1620, 700]], curve: true, color: C.teal, width: 7, arrow: true, dur: 0.8 });
    K.text('비용과 책임이 옆으로 넘어간다', { at: 's03_019', d: 0.5, x: 960, y: 850, size: 42, weight: 900, anchor: 'middle', fill: C.teal });
  });
  plain('s03_020', K => {
    K.head('스스로 강화하는 고리', { at: 's03_023', x: 120, y: 280, size: 84 });
    K.text('시간이 흐를수록 생기는 힘', { at: 's03_020', x: 124, y: 400, size: 46, weight: 900, fill: C.ink2, maxW: 620 });
    loop(K, [['미집행 기간이 길어진다', 's03_021'], ['재개 부담이 커진다', 's03_021', 2.0], ['재개할 이유가 줄어든다', 's03_022']], { cx: 1250, cy: 580, R: 260 });
    K.stamp('가설', { at: 's03_024', d: 0.4, x: 400, y: 640, size: 130, rot: -8 });
    K.text('검증이 필요한 구조적 가설', { at: 's03_024', d: 0.8, x: 400, y: 790, size: 36, weight: 700, anchor: 'middle', fill: C.ink2 });
  });
  plain('s03_025', K => {
    K.head('주기적으로 흔들린다', { at: 's03_026', x: 120, y: 280, size: 84 });
    loop(K, [['끔찍한 범죄', 's03_027'], ['관심이 쏠린다', 's03_027', 1.3], ['처벌 요구', 's03_027', 2.6], ['정치권 반응', 's03_028'], ['이슈가 커진다', 's03_028', 1.4]], { cx: 600, cy: 610, R: 250, size: 32 });
    K.box({ at: 's03_030', x: 1080, y: 400, w: 720, h: 320, fill: C.cream, r: 40 });
    K.line({ at: 's03_030', pts: [[1140, 700], [1050, 790], [1210, 718]], width: 6, dur: 0.2 });
    K.text('“사형제가 있으면 뭐 하나, 집행을 해야지.”', { at: 's03_030', d: 0.1, x: 1140, y: 500, size: 56, weight: 900, maxW: 620, lh: 1.35 });
  });
  dark('s03_031', K => {
    K.text('뜯어보기 전에, 질문 하나', { at: 's03_031', x: 140, y: 300, size: 52, weight: 900, fill: C.mustL });
    K.head('정의와 안전을 고민하는가?', { at: 's03_033', x: 140, y: 500, size: 100, fill: C.cream, shadow: C.teal });
    K.head('결론에 맞는 근거를 모으는가?', { at: 's03_034', x: 140, y: 700, size: 100, fill: C.cream, shadow: C.red });
  });

  // ================= FILE 04 찬성론 =================
  chapter(4, '찬성론', '찬성론,\n껍질 벗기기', 's04_001', '흔히 나오는 다섯 가지 답', null, { dot: C.must });
  plain('s04_002', K => {
    K.head('찬성 측의 다섯 가지 답', { at: 's04_002', d: -0.4, x: 120, y: 270, size: 80, shadow: C.must });
    rows(K, [['범죄가 줄어든다', 's04_002'], ['흉악범을 평생 세금으로 먹여 살릴 수 없다', 's04_003'], ['국민 대다수가 원한다', 's04_004'], ['다시는 범죄를 못 저지르게 된다', 's04_005'], ['유족을 위한 일이다', 's04_006']], { y: 400, gap: 96, size: 50 });
    K.text('단단한 것  /  흔들리는 것', { at: 's04_008', x: 1800, y: 900, size: 42, weight: 900, anchor: 'end', fill: C.red });
  }, { glow: C.mustL });
  exhibit('s04_009', 'A-1', '사형이 범죄를 줄인다', 'pro', K => {
    K.num('2012', { at: 's04_011', x: 120, y: 700, size: 280, fill: C.must });
    K.text('미국 국가연구위원회의 연구 검토', { at: 's04_011', d: 0.5, x: 124, y: 780, size: 40, weight: 900 });
    const opts = [['줄인다?', '↓'], ['늘린다?', '↑'], ['영향 없다?', '→']];
    opts.forEach(([a, b], i) => { panel(K, { at: 's04_012', d: i * 0.5, x: 1000 + i * 280, y: 440, w: 250, h: 230, title: b, body: a, tsize: 90, bsize: 40 }); });
    K.text('방향조차 판단하기 어렵다', { at: 's04_013', x: 1420, y: 780, size: 48, weight: 900, anchor: 'middle', fill: C.red });
  });
  plain('s04_014', K => {
    K.head('비교 대상이 틀리면 답도 틀린다', { at: 's04_014', x: 120, y: 270, size: 80 });
    panel(K, { at: 's04_015', x: 140, y: 380, w: 760, h: 280, title: '사형  vs  아무 처벌 없음', body: '당연히 효과가 있어 보인다', tsize: 52 });
    X(K, 's04_015', 820, 400, 1.8, 80);
    panel(K, { at: 's04_016', x: 1020, y: 380, w: 760, h: 280, title: '사형  vs  무기징역', body: '현실의 선택지', tsize: 52, fill: C.mustL });
    K.head('무기징역보다 얼마나 더 막는가', { at: 's04_017', x: 960, y: 820, size: 76, anchor: 'middle', shadow: C.red });
  });
  plain('s04_018', K => {
    K.person({ at: 's04_018', x: 420, y: 820, s: 2.4, fill: C.dim });
    K.box({ at: 's04_019', x: 700, y: 230, w: 1100, h: 230, r: 40 });
    K.text('평생 갇히는 것도 두렵지 않은 사람이, 사형 때문에 멈출까?', { at: 's04_019', d: 0.1, x: 750, y: 320, size: 46, weight: 900, maxW: 1000 });
    const f = ['처벌의 무게', '잡힐 가능성', '범행 순간의 심리', '자기 미래에 대한 인식'];
    f.forEach((s, i) => K.tag(s, { at: 's04_020', d: i * 0.9, x: 740 + (i % 2) * 520, y: 600 + Math.floor(i / 2) * 120, size: 42, fill: i === 0 ? C.must : C.ink, color: i === 0 ? C.ink : C.cream }));
  });
  plain('s04_021', K => {
    K.head('나라끼리 비교하면?', { at: 's04_021', x: 120, y: 270, size: 90 });
    panel(K, { at: 's04_021', d: 0.6, x: 140, y: 360, w: 680, h: 220, title: '사형이 있는 나라', body: '범죄율 ?', tsize: 50 });
    panel(K, { at: 's04_021', d: 1.0, x: 1100, y: 360, w: 680, h: 220, title: '사형이 없는 나라', body: '범죄율 ?', tsize: 50 });
    K.text('≠', { at: 's04_022', x: 960, y: 510, size: 120, weight: 900, anchor: 'middle', fill: C.red });
    ['경제', '사회 조건', '제도'].forEach((s, i) => K.tag(s, { at: 's04_022', d: 0.8 + i * 0.4, x: 600 + i * 260, y: 700, size: 40, fill: C.teal }));
    K.stamp('미입증', { at: 's04_023', d: 0.6, x: 1500, y: 800, size: 120, rot: -9, big: true });
    K.text('억지 효과: 결정적 근거가 되기 어렵다', { at: 's04_023', d: 0.2, x: 140, y: 860, size: 44, weight: 900 });
  });
  exhibit('s04_024', 'A-2', '세금 낭비다', 'pro', K => {
    const items = ['수사', '재판', '변호', '재심', '집행 전 수용', '사법적 검증'];
    items.forEach((s, i) => K.tag(s, { at: 's04_027', d: i * 0.55, x: 140 + (i % 3) * 400, y: 480 + Math.floor(i / 3) * 120, size: 44, fill: C.ink }));
    K.text('사형의 비용 = 집행하는 순간만이 아니다', { at: 's04_026', x: 140, y: 420, size: 40, weight: 900, fill: C.ink2 });
    K.text('한국 자료 없음 → 절약 규모는 확정 불가', { at: 's04_028', x: 140, y: 790, size: 44, weight: 900, fill: C.teal });
  });
  plain('s04_029', K => {
    K.head('만약 사형이 더 비싸다면?', { at: 's04_030', x: 120, y: 360, size: 100 });
    K.text('그래도 사형에 찬성한다면, 비용은 처음부터 핵심 이유가 아니었다.', { at: 's04_031', x: 124, y: 500, size: 48, weight: 900, maxW: 1300 });
    K.stamp('곁들인 명분', { at: 's04_031', d: 2.2, x: 1300, y: 760, size: 120, rot: -7, big: true });
  });
  exhibit('s04_032', 'A-3', '국민 대다수가 원한다', 'pro', K => {
    const p = ['다수결', '기본권', '적법한 절차', '권력 분립'];
    p.forEach((s, i) => { const x = 160 + i * 420; K.box({ at: 's04_034', d: i * 0.5, x, y: 450, w: 340, h: 320, fill: i ? C.cream : C.mustL }); K.text(s, { at: 's04_034', d: i * 0.5 + 0.1, x: x + 170, y: 620, size: 46, weight: 900, anchor: 'middle' }); });
    K.text('민주주의를 이루는 기둥들', { at: 's04_034', d: 2, x: 960, y: 840, size: 42, weight: 900, anchor: 'middle', fill: C.ink2 });
    K.stamp('다수 ≠ 언제나 정당', { at: 's04_035', d: 0.3, x: 1320, y: 330, size: 70, rot: -6 });
  });
  plain('s04_036', K => {
    K.box({ at: 's04_036', x: 120, y: 200, w: 640, h: 210, fill: C.mustL, rot: -3 });
    K.text('메모: 존치 찬성 ≠ 집행 찬성', { at: 's04_036', d: 0.1, x: 160, y: 320, size: 40, weight: 900 });
    panel(K, { at: 's04_037', x: 860, y: 200, w: 920, h: 110, title: 'Q. 사형제 유지에 찬성하십니까?', tsize: 40 });
    panel(K, { at: 's04_037', d: 1.6, x: 860, y: 340, w: 920, h: 110, title: 'Q. 실제 집행 재개에 찬성하십니까?', tsize: 40 });
    const ck = ['질문을 어떻게 썼나', '누구에게, 언제 물었나', '대안(무기징역)을 보여줬나'];
    ck.forEach((s, i) => { K.check({ at: 's04_038', d: i * 0.9, x: 140, y: 590 + i * 90 }); K.text(s, { at: 's04_038', d: i * 0.9, x: 210, y: 585 + i * 90, size: 44, weight: 900 }); });
    // 여론: 사건 직후 치솟음 vs 긴 흐름
    const bx = 1080, by = 840;
    K.line({ at: 's04_039', pts: [[bx, by], [1780, by]], width: 4, dur: 0.3 });
    K.line({ at: 's04_039', d: 0.3, pts: [[bx, 740], [bx + 200, 740], [bx + 250, 560], [bx + 300, 740], [1780, 735]], color: C.red, width: 7, dur: 1.2 });
    K.text('사건 직후', { at: 's04_039', d: 1.0, x: bx + 250, y: 530, size: 30, weight: 900, anchor: 'middle', fill: C.red });
    K.text('긴 시간의 흐름', { at: 's04_039', d: 1.4, x: 1620, y: 700, size: 30, weight: 900, anchor: 'middle' });
  });
  exhibit('s04_040', 'A-4', '다시는 범죄를 못 저지른다', 'pro', K => {
    K.stamp('확실', { at: 's04_041', x: 1550, y: 300, size: 120, rot: -8, color: C.teal, big: true });
    panel(K, { at: 's04_042', x: 140, y: 420, w: 760, h: 200, title: '사형', body: '사회 밖 재범 차단', tsize: 54 });
    panel(K, { at: 's04_042', d: 1.2, x: 1020, y: 420, w: 760, h: 200, title: '영구 격리', body: '사회 밖 재범 차단', tsize: 54 });
    K.text('찬성 측이 보여줘야 할 것: 격리로는 감당할 수 없는 위험', { at: 's04_043', x: 140, y: 720, size: 42, weight: 900, maxW: 1640 });
    K.tag('시설 안 범죄', { at: 's04_044', x: 140, y: 830, size: 40, fill: C.red });
    K.tag('탈옥', { at: 's04_044', d: 0.6, x: 470, y: 830, size: 40, fill: C.red });
    K.text('→ 대체 형벌의 관리 수준에 달렸다', { at: 's04_045', x: 640, y: 845, size: 42, weight: 900, fill: C.teal });
  });
  exhibit('s04_046', 'A-5', '유족을 위한 일이다', 'pro', K => {
    K.text('책임이 실현됐다는 의미 · 사회의 공식적 인정', { at: 's04_047', x: 140, y: 440, size: 44, weight: 900, maxW: 1640 });
    const want = [1, 0, 1, 1, 0, 1, 0];
    want.forEach((w, i) => K.person({ at: 's04_050', d: i * 0.18, x: 220 + i * 150, y: 780, s: 1.0, fill: w ? C.must : C.teal }));
    K.tag('사형을 원함', { at: 's04_051', x: 1250, y: 610, size: 38, fill: C.must, color: C.ink });
    K.tag('원하지 않음', { at: 's04_051', d: 0.9, x: 1250, y: 700, size: 38, fill: C.teal });
    K.text('잠깐의 안도감  ≠  오랜 회복', { at: 's04_052', x: 960, y: 900, size: 52, weight: 900, anchor: 'middle', fill: C.red });
  });
  plain('s04_053', K => {
    K.head('명분이 한쪽으로만 쏠리면', { at: 's04_053', x: 120, y: 280, size: 86 });
    // 시소: 형벌 강화 ↓(무거움) / 피해자 지원 ↑(가벼움)
    K.custom(g => {
      const sg = el('g', {}, g);
      el('path', { d: 'M-60 0 L60 0 L0 -90 Z', fill: C.ink, transform: 'translate(960 760)' }, sg);
      const beam = el('g', {}, sg);
      el('rect', { x: -620, y: -14, width: 1240, height: 28, rx: 10, fill: C.ink }, beam);
      const l = el('g', { transform: 'translate(-470 -20)' }, beam); el('rect', { x: -170, y: -130, width: 340, height: 130, rx: 12, fill: C.must, stroke: C.ink, 'stroke-width': 6 }, l); txt(l, '형벌 강화', { x: 0, y: -50, 'font-size': 46, 'font-family': F.sans, 'font-weight': 900, 'text-anchor': 'middle', fill: C.ink });
      const r2 = el('g', { transform: 'translate(470 -20)' }, beam); el('rect', { x: -170, y: -130, width: 340, height: 130, rx: 12, fill: C.cream, stroke: C.ink, 'stroke-width': 6 }, r2); txt(r2, '피해자 지원', { x: 0, y: -50, 'font-size': 46, 'font-family': F.sans, 'font-weight': 900, 'text-anchor': 'middle', fill: C.ink });
      const t0 = T('s04_054');
      return t => { op(sg, t >= t0 ? 1 : 0); const p = E.back(seg(t, t0 + 0.6, t0 + 1.6)); beam.setAttribute('transform', `translate(960 670) rotate(${(-12 * p).toFixed(2)})`); };
    });
    K.text('피해자를 위한다는 명분', { at: 's04_054', x: 124, y: 390, size: 42, weight: 900, fill: C.ink2 });
    K.text('유족의 생계 · 심리 치료 · 법률 지원은?', { at: 's04_055', x: 1800, y: 900, size: 42, weight: 900, anchor: 'end', fill: C.red });
  });
  plain('s04_057', K => {
    K.head('같은 찬성 논거라도 무게가 다르다', { at: 's04_057', x: 120, y: 260, size: 78 });
    const R = [['집행된 사람은 다시 범죄를 저지를 수 없다', 's04_058', '확실', C.teal], ['집행하면 법에 대한 신뢰가 높아진다', 's04_059', '가설', C.must], ['일부 유족이 정의가 실현됐다고 느낀다', 's04_060', '가설', C.must], ['사회 전체의 범죄가 줄어든다', 's04_061', '미입증', C.red]];
    R.forEach(([s, at, st, col], i) => {
      const y = 380 + i * 130;
      K.box({ at, x: 120, y, w: 1680, h: 110, r: 10 });
      K.text(s, { at, d: 0.1, x: 160, y: y + 72, size: 46, weight: 900, maxW: 1200 });
      K.stamp(st, { at, d: 1.3, x: 1620, y: y + 55, size: 60, rot: -6, color: col, shake: 6 });
    });
  });
  plain('s04_062', K => {
    K.text('많이 깎여 나간 것처럼 보인다', { at: 's04_062', x: 960, y: 330, size: 56, weight: 900, anchor: 'middle', fill: C.dim });
    K.head('그러나 무너지지 않는다', { at: 's04_063', x: 960, y: 520, size: 120, anchor: 'middle', shadow: C.must });
    K.text('지금까지 깎아낸 것은 심장이 아니었다', { at: 's04_064', x: 960, y: 660, size: 52, weight: 900, anchor: 'middle' });
    K.tag('남는 문장', { at: 's04_065', x: 960, y: 820, size: 44, fill: C.red, anchor: 'middle' });
  });
  dark('s04_066', K => {
    K.tag('찬성론의 심장', { at: 's04_066', x: 140, y: 280, size: 34, fill: C.must, color: C.ink });
    K.head('극단적으로 중대한 범죄에는,', { at: 's04_066', d: 0.1, x: 140, y: 460, size: 96, fill: C.cream, shadow: C.must });
    K.head('그에 걸맞은 최고 수준의 책임을.', { at: 's04_066', d: 1.6, x: 140, y: 620, size: 96, fill: C.cream, shadow: C.must });
  }, { push: 0.06, cx: 400, cy: 500 });
  plain('s04_067', K => {
    K.head('응보적 정의', { at: 's04_067', x: 120, y: 290, size: 110, shadow: C.must });
    panel(K, { at: 's04_068', x: 140, y: 400, w: 760, h: 320, title: '복수', body: '개인이 직접, 사적으로', tsize: 70 });
    X(K, 's04_068', 820, 430, 0.8, 80);
    panel(K, { at: 's04_069', x: 1020, y: 400, w: 760, h: 320, title: '응보', body: '공동체가 정당한 절차를 거쳐, 공적으로 책임을 묻는다', tsize: 70, fill: C.mustL });
  });
  plain('s04_070', K => {
    K.head('법치의 논리', { at: 's04_070', x: 120, y: 280, size: 100, shadow: C.must });
    const P = [['법', 500, 420], ['판결', 900, 420], ['현실', 1300, 420]];
    P.forEach(([s, x, y], i) => { K.box({ at: 's04_071', d: i * 0.7, x: x - 160, y, w: 320, h: 160 }); K.text(s, { at: 's04_071', d: i * 0.7 + 0.1, x, y: y + 105, size: 72, weight: 400, family: F.num, anchor: 'middle' }); });
    K.line({ at: 's04_072', pts: [[1080, 400], [1100, 470], [1080, 530], [1105, 600]], color: C.red, width: 9, dur: 0.4 });
    K.text('틈', { at: 's04_072', d: 0.4, x: 1150, y: 380, size: 60, weight: 900, fill: C.red });
    K.text('정당하게 확정된 형벌의 이행 = 책임을 피하지 않는다는 메시지', { at: 's04_073', x: 140, y: 720, size: 42, weight: 900, maxW: 1640 });
    K.tag('일종의 사회계약', { at: 's04_074', x: 140, y: 830, size: 40, fill: C.must, color: C.ink });
    K.stamp('검증 필요', { at: 's04_075', d: 1.0, x: 1500, y: 830, size: 80, rot: -8 });
  });
  plain('s04_076', K => {
    K.check({ at: 's04_076', x: 140, y: 380 }); K.text('억지 효과가 없어도 성립', { at: 's04_076', x: 210, y: 375, size: 52, weight: 900 });
    K.check({ at: 's04_077', x: 140, y: 480 }); K.text('비용이 더 들어도 성립', { at: 's04_077', x: 210, y: 475, size: 52, weight: 900 });
    K.head('그게 정의이기 때문에', { at: 's04_078', d: 0.8, x: 1800, y: 450, size: 92, anchor: 'end', shadow: C.must });
    K.text('찬성론이 서 있는 바닥', { at: 's04_080', x: 140, y: 640, size: 40, weight: 900, fill: C.ink2 });
    ['적법한 절차', '충분한 방어권', '믿을 수 있는 사실 판단', '오류 구제 절차'].forEach((s, i) => { K.box({ at: 's04_081', d: i * 0.8, x: 140 + i * 420, y: 690, w: 390, h: 130, fill: C.mustL, r: 4 }); K.text(s, { at: 's04_081', d: i * 0.8 + 0.1, x: 335 + i * 420, y: 770, size: 36, weight: 900, anchor: 'middle' }); });
    K.text('이 조건이 갖춰져도 오류 가능성은 0이 되지 않는다', { at: 's04_082', x: 960, y: 900, size: 40, weight: 900, anchor: 'middle', fill: C.red });
  });
  plain('s04_083', K => {
    K.head('남는 질문', { at: 's04_083', x: 120, y: 260, size: 90 });
    const R = [['방화범', '집을 불태우지 않는다', 's04_084'], ['폭행범', '똑같은 상처를 입히지 않는다', 's04_085'], ['살인범', '죽음이라는 같은 결과가 꼭 필요할까?', 's04_086']];
    R.forEach(([a, b, at], i) => {
      const y = 360 + i * 140;
      K.tag(a, { at, x: 140, y: y + 70, size: 44, fill: i === 2 ? C.red : C.ink });
      K.text(b, { at, d: 0.2, x: 420, y: y + 85, size: 50, weight: 900, maxW: 1300, fill: i === 2 ? C.red : C.ink });
    });
  });
  plain('s04_087', K => {
    K.head('건너가려면 다리가 하나 더 필요하다', { at: 's04_087', x: 120, y: 270, size: 74 });
    panel(K, { at: 's04_087', d: 0.6, x: 120, y: 420, w: 520, h: 200, title: '엄중한 처벌이 필요하다', tsize: 46 });
    panel(K, { at: 's04_088', d: 0.4, x: 1280, y: 420, w: 520, h: 200, title: '그러니까 사형이어야 한다', tsize: 46 });
    K.line({ at: 's04_088', d: 1.0, pts: [[660, 520], [1260, 520]], color: C.red, width: 8, dash: '22 16', dur: 0.5 });
    K.text('사형만이 유일하게 비례적이라는 논증', { at: 's04_088', d: 1.6, x: 960, y: 480, size: 36, weight: 900, anchor: 'middle', fill: C.red });
    K.text('통계나 실험으로 증명되는 영역이 아니다', { at: 's04_089', x: 960, y: 740, size: 50, weight: 900, anchor: 'middle' });
    K.stamp('가치의 영역', { at: 's04_089', d: 2.2, x: 960, y: 860, size: 80, rot: -5 });
  });
  dark('s04_090', K => {
    K.text('정의란', { at: 's04_090', x: 960, y: 300, size: 60, weight: 900, anchor: 'middle', fill: C.mustL });
    panel(K, { at: 's04_090', d: 0.3, x: 140, y: 400, w: 780, h: 300, title: '범죄자가 저지른 만큼 고통받는 것', tsize: 54, tfill: C.cream });
    panel(K, { at: 's04_091', x: 1000, y: 400, w: 780, h: 300, title: '사회가 정당한 한계 안에서 책임을 묻는 것', tsize: 54, tfill: C.cream });
    K.text('?', { at: 's04_091', d: 1.2, x: 960, y: 590, size: 120, weight: 900, anchor: 'middle', fill: C.red });
    K.tag('잠시 열어두고 → 반대편으로', { at: 's04_092', x: 960, y: 850, size: 40, fill: C.teal, anchor: 'middle' });
  });

  buildCards2();
}
