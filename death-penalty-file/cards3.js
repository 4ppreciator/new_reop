// FILE 10 – 14
function buildCards3() {
  // ================= FILE 10 그 서명은 누구의 몫인가 =================
  chapter(10, '이해관계자', '그 서명은\n누구의 몫인가', 's10_001', '서명 하나에 얽힌 사람들');
  card('s10_003', { push: 0.0, cam: [['s10_003', 0, 1.2, 560, 360, 1.3], ['s10_004', 0, 1.2, 1380, 330, 1.3], ['s10_006', 0, 1.2, 1380, 600, 1.3], ['s10_007', 0, 1.2, 560, 640, 1.3], ['s10_009', 0, 1.2, 1100, 720, 1.25], ['s10_011', 0, 1.6, 960, 540, 1.0]] }, (g, K) => {
    K.bg({ field: true });
    K.box({ at: 's10_003', d: -0.2, x: 760, y: 420, w: 400, h: 190, fill: C.cream });
    K.text('서명', { at: 's10_003', d: -0.1, x: 800, y: 490, size: 40, weight: 900 });
    K.line({ at: 's10_003', d: -0.1, pts: [[800, 570], [1120, 570]], width: 5, dur: 0.3 });
    const N = [
      ['대통령 · 정부', '사면 같은 권한, 정치적 책임', 's10_003', 120, 200, C.must],
      ['교정시설 직원', '몸과 마음에 남는 부담', 's10_004', 1300, 160, C.must],
      ['확정자와 가족', '생명 그 자체', 's10_005', 1300, 330, C.red],
      ['유족', '기다림의 끝, 혹은 원치 않은 결말', 's10_006', 1300, 500, C.teal],
      ['변호인', '부족한 정보와 자원', 's10_007', 120, 420, C.teal],
      ['수사기관 · 법원', '혹시 모를 오류의 무게', 's10_008', 120, 640, C.dim],
      ['시민 · 언론 · 시민단체 · 국제기구', '지켜보며 국가를 평가', 's10_009', 600, 700, C.dim],
      ['국제 인권 규범 · 사법 협력', '관계 속에 얽혀 있다', 's10_010', 1300, 670, C.dim],
    ];
    N.forEach(([a, b, at, x, y, col]) => {
      const w = Math.max(measure(a, 36, F.sans, 900), measure(b, 28, F.sans, 700)) + 60;
      const ax = x + w / 2 < 760 ? x + w : (x > 1160 ? x : x + w / 2), ay = y + 65;
      K.line({ at, d: 0.1, pts: [[960, 515], [ax, ay]], color: C.red, width: 4, dash: '10 10', dur: 0.3 });
      K.box({ at, x, y, w, h: 130, fill: C.cream, r: 10 });
      K.dots({ color: col, step: 12, angle: 0, x0: x - 10, y0: y - 10, w: 40, h: 40, f: radial(x + 10, y + 10, 18, 0.2), maxK: 0.7, mul: false });
      K.text(a, { at, d: 0.1, x: x + 30, y: y + 56, size: 36, weight: 900 });
      K.text(b, { at, d: 0.2, x: x + 30, y: y + 102, size: 28, weight: 700, fill: C.ink2 });
    });
    K.tag('수출 영향? → 경로와 근거 필요', { at: 's10_011', d: 0.5, x: 700, y: 330, size: 30, fill: C.ink });
    K.stamp('미검증', { at: 's10_011', d: 3.0, x: 1060, y: 250, size: 56, rot: -6, shake: 6 });
  });
  plain('s10_012', K => {
    K.head('결정하는 사람', { at: 's10_013', x: 120, y: 420, size: 110 });
    K.text('≠', { at: 's10_013', d: 1.0, x: 960, y: 590, size: 140, weight: 900, anchor: 'middle', fill: C.red });
    K.head('위험을 짊어지는 사람', { at: 's10_013', d: 1.4, x: 1800, y: 760, size: 110, anchor: 'end', shadow: C.teal });
  });
  card('s10_014', { push: 0.03 }, (g, K) => {
    K.bg({});
    K.head('집행하지 않는 쪽의 무게', { at: 's10_014', x: 120, y: 260, size: 80 });
    // 탱크
    K.box({ at: 's10_016', x: 760, y: 380, w: 400, h: 420, fill: C.cream, r: 20 });
    K.custom(g2 => {
      const lvl = el('rect', { x: 772, y: 0, width: 376, height: 0, fill: C.mustL }, g2);
      const t0 = T('s10_016'), t1 = T('s10_025');
      return t => { op(lvl, t >= t0 ? 1 : 0); const p = E.io(seg(t, T('s10_017'), t1)); const h = lerp(60, 330, p); lvl.setAttribute('y', 788 - h); lvl.setAttribute('height', h); };
    });
    K.text('사형 확정자', { at: 's10_016', d: 0.2, x: 960, y: 450, size: 40, weight: 900, anchor: 'middle' });
    K.line({ at: 's10_017', pts: [[400, 460], [740, 460]], width: 12, arrow: true, dur: 0.5, color: C.ink });
    K.text('새 확정', { at: 's10_017', x: 400, y: 430, size: 38, weight: 900 });
    const outs = [['집행', 470], ['감형 · 사면', 600], ['수용 중 사망', 730]];
    outs.forEach(([s, y], i) => { K.line({ at: 's10_018', d: i * 0.8, pts: [[1180, y], [1500, y]], width: 12, arrow: true, dur: 0.4 }); K.text(s, { at: 's10_018', d: i * 0.8, x: 1530, y: y + 14, size: 38, weight: 900 }); });
    K.stamp('닫힘', { at: 's10_019', d: 0.6, x: 1330, y: 470, size: 70, rot: -8 });
    ['교정 인력', '시설', '의료', '내부 안전'].forEach((s, i) => K.tag(s, { at: 's10_022', d: i * 0.5, x: 140 + i * 260, y: 900, size: 34, fill: C.red }));
    K.text('불확실한 대기', { at: 's10_024', d: 0.8, x: 960, y: 640, size: 40, weight: 900, anchor: 'middle', fill: C.red });
  });
  plain('s10_025', K => {
    K.head('멈춰 있는 것도,', { at: 's10_025', x: 960, y: 440, size: 120, anchor: 'middle' });
    K.head('공짜가 아니다.', { at: 's10_025', d: 0.7, x: 960, y: 620, size: 140, anchor: 'middle', shadow: C.red });
  }, { push: 0.05 });

  // ================= FILE 11 네 가지 길 =================
  chapter(11, '선택지', '테이블 위의\n네 가지 길', 's11_001', '찬성과 반대라는 두 칸에서 벗어나 보기');
  plain('s11_003', K => {
    K.head('생각보다 많은 걸 함께 원한다', { at: 's11_004', x: 120, y: 260, size: 80 });
    K.custom(g => {
      const vg = el('g', {}, g);
      el('circle', { cx: 790, cy: 580, r: 290, fill: C.mustL, stroke: C.ink, 'stroke-width': 6, class: 'mul' }, vg);
      el('circle', { cx: 1130, cy: 580, r: 290, fill: C.tealL, stroke: C.ink, 'stroke-width': 6, class: 'mul' }, vg);
      txt(vg, '찬성', { x: 640, y: 420, 'font-size': 40, 'font-family': F.sans, 'font-weight': 900, 'text-anchor': 'middle', fill: C.ink });
      txt(vg, '반대', { x: 1280, y: 420, 'font-size': 40, 'font-family': F.sans, 'font-weight': 900, 'text-anchor': 'middle', fill: C.ink });
      const t0 = T('s11_004');
      return t => { op(vg, t >= t0 ? 1 : 0); const p = E.back(seg(t, t0, t0 + 0.5)); vg.setAttribute('transform', `translate(960 580) scale(${p}) translate(-960 -580)`); };
    });
    ['범죄 예방', '피해 회복', '억울한 판결 ↓'].forEach((s, i) => K.text(s, { at: 's11_005', d: i * 1.2, x: 960, y: 530 + i * 62, size: 34, weight: 900, anchor: 'middle' }));
    K.stamp('입장과 무관하게', { at: 's11_006', d: 0.4, x: 1560, y: 830, size: 60, rot: -6, color: C.teal });
  });
  plain('s11_007', K => {
    K.head('사형을 유지하든 폐지하든 고칠 수 있는 것', { at: 's11_007', d: -0.1, x: 120, y: 260, size: 70 });
    const P = ['범죄 예방', '교정시설 안전과 인력', '피해자 · 유족 지원', '정보 접근', '증거 보존', '방어권 보장', '재심 문턱 낮추기', '결정 과정 투명화', '제도 정기 점검'];
    P.forEach((s, i) => K.tag(s, { at: i < 4 ? 's11_007' : 's11_008', d: (i < 4 ? i : i - 4) * 0.9, x: 140 + (i % 3) * 560, y: 400 + Math.floor(i / 3) * 130, size: 42, fill: i < 4 ? C.must : C.teal, color: C.ink }));
  });
  plain('s11_010', K => {
    K.tag('흥미로운 점', { at: 's11_010', x: 120, y: 250, size: 34, fill: C.red });
    K.text('재검토 · 감독 ↑', { at: 's11_011', x: 140, y: 420, size: 64, weight: 900 });
    K.line({ at: 's11_011', d: 1.2, pts: [[700, 400], [1000, 400]], width: 10, arrow: true, dur: 0.4 });
    K.text('숨은 오류 발견 ↑', { at: 's11_011', d: 1.6, x: 1040, y: 420, size: 64, weight: 900, fill: C.teal });
    K.head('재심이 늘었다 ≠ 오류가 늘었다', { at: 's11_012', x: 960, y: 650, size: 90, anchor: 'middle', shadow: C.red });
    K.text('제도가 제대로 들여다보기 시작했다는 신호일 수도', { at: 's11_012', d: 3.0, x: 960, y: 780, size: 44, weight: 900, anchor: 'middle', fill: C.ink2, maxW: 1700 });
  });
  dark('s11_013', K => {
    K.text('끝까지 타협이 안 되는 지점', { at: 's11_013', x: 140, y: 280, size: 50, weight: 900, fill: C.mustL });
    K.head('국가가 형벌로 생명을 빼앗을 수 있는가', { at: 's11_014', x: 140, y: 470, size: 80, fill: C.cream, shadow: C.teal });
    K.head('사형이 비례적인 책임에 꼭 필요한가', { at: 's11_015', x: 140, y: 620, size: 80, fill: C.cream, shadow: C.must });
    K.stamp('어떤 대안도 둘 다 만족 ✕', { at: 's11_016', d: 0.4, x: 1200, y: 800, size: 60, rot: -6 });
  });
  const ROADS = [['1', '현상 유지', C.dim], ['2', '유예 명문화', C.teal], ['3', '폐지', C.tealL], ['4', '집행 재개', C.must]];
  plain('s11_018', K => {
    K.head('네 가지 길', { at: 's11_018', x: 120, y: 270, size: 100 });
    ROADS.forEach(([n, s, col], i) => {
      K.box({ at: 's11_018', d: 0.5 + i * 0.3, x: 140 + i * 430, y: 380, w: 390, h: 440, fill: C.cream });
      K.num(n, { at: 's11_018', d: 0.6 + i * 0.3, x: 335 + i * 430, y: 640, size: 260, anchor: 'middle', fill: col === C.dim ? C.cream : col });
      K.text(s, { at: 's11_018', d: 0.7 + i * 0.3, x: 335 + i * 430, y: 760, size: 46, weight: 900, anchor: 'middle' });
    });
  });
  const roadHead = (K, i, at) => {
    const [n, s, col] = ROADS[i];
    K.tag('길 ' + n, { at, x: 120, y: 230, size: 34, fill: C.red });
    K.head(s, { at, d: 0.1, x: 120, y: 350, size: 100, shadow: col === C.dim ? C.mustL : col });
  };
  plain('s11_019', K => {
    roadHead(K, 0, 's11_019');
    panel(K, { at: 's11_020', x: 140, y: 420, w: 760, h: 220, title: '장점', body: '되돌릴 수 없는 결정을 미룬다', tsize: 44, fill: C.tealL });
    panel(K, { at: 's11_021', x: 1020, y: 420, w: 760, h: 220, title: '대가', body: '법과 현실의 틈 · 확정자 처지의 불확실 · 흩어진 책임', tsize: 44, fill: C.mustL });
    K.stamp('중립 아님', { at: 's11_022', d: 0.5, x: 1500, y: 300, size: 90, rot: -8, big: true });
    K.text('비용을 계속 감수하겠다는 정책적 선택', { at: 's11_023', x: 140, y: 760, size: 46, weight: 900 });
    K.text('+ 정보를 더 모을 시간을 버는 가치', { at: 's11_024', x: 140, y: 850, size: 40, weight: 900, fill: C.teal });
  });
  plain('s11_025', K => {
    panel(K, { at: 's11_025', x: 140, y: 300, w: 760, h: 200, title: '합리적인 판단 유예', tsize: 54, fill: C.tealL });
    K.text('vs', { at: 's11_025', d: 1.0, x: 960, y: 420, size: 60, weight: 900, anchor: 'middle' });
    panel(K, { at: 's11_025', d: 1.2, x: 1020, y: 300, w: 760, h: 200, title: '결정을 피하는 것', tsize: 54 });
    K.text('정보가 부족해서인가?', { at: 's11_026', x: 960, y: 660, size: 66, weight: 900, anchor: 'middle', maxW: 1700 });
    K.text('아니면 아무도 책임지고 싶지 않아서인가?', { at: 's11_027', x: 960, y: 790, size: 66, weight: 900, anchor: 'middle', fill: C.red, maxW: 1700 });
  });
  plain('s11_028', K => {
    roadHead(K, 1, 's11_028');
    K.text('멈춤에, 이름을 붙인다', { at: 's11_028', d: 1.0, x: 740, y: 345, size: 46, weight: 900, fill: C.ink2 });
    panel(K, { at: 's11_029', x: 140, y: 420, w: 860, h: 230, title: '집행 유예 (법적 근거 · 책임 주체)', body: '애매한 장기 미집행 → 분명한 제도', tsize: 42, fill: C.tealL });
    K.tag('집행 시기 규정과 부딪히면 법 개정 먼저', { at: 's11_030', x: 1060, y: 470, size: 32, fill: C.ink });
    K.tag('독립 기구 · 정기 검토 · 결과 공개', { at: 's11_031', x: 1060, y: 560, size: 32, fill: C.ink });
    K.tag('개별 사건 · 개인정보 보호', { at: 's11_031', d: 2.5, x: 1060, y: 650, size: 32, fill: C.dim });
    K.text('한계', { at: 's11_033', x: 140, y: 760, size: 40, weight: 900, fill: C.red });
    K.text('집행을 정의로 보는 사람에겐 답이 아님 · 사형은 법에 남음', { at: 's11_033', d: 0.2, x: 260, y: 760, size: 36, weight: 900, maxW: 1500 });
    K.text('검토의 형식화 · 정권마다 뒤집힐 위험', { at: 's11_034', x: 260, y: 840, size: 36, weight: 900, maxW: 1500 });
  });
  plain('s11_035', K => {
    K.head('영원히 집행하지 않을 형벌을', { at: 's11_036', x: 120, y: 330, size: 86 });
    K.head('왜 계속 선고하나?', { at: 's11_036', d: 0.9, x: 120, y: 460, size: 86, shadow: C.red });
    panel(K, { at: 's11_038', x: 140, y: 560, w: 760, h: 200, title: '집행하지 않는 사형제', tsize: 48 });
    K.text('=?', { at: 's11_038', d: 1.2, x: 960, y: 690, size: 80, weight: 900, anchor: 'middle', fill: C.red });
    panel(K, { at: 's11_038', d: 1.6, x: 1020, y: 560, w: 760, h: 200, title: '폐지 + 엄중한 형벌', tsize: 48 });
  });
  plain('s11_039', K => {
    roadHead(K, 2, 's11_039');
    panel(K, { at: 's11_040', x: 140, y: 420, w: 760, h: 200, title: '사형 → 장기형 · 무기형', tsize: 46, fill: C.tealL });
    panel(K, { at: 's11_041', x: 1020, y: 420, w: 760, h: 200, title: '독립적 재검토 ≠ 자동 석방', tsize: 44 });
    K.tag('빈터 판결(2013): 종신형에도 실질적 재검토 기회', { at: 's11_042', x: 140, y: 720, size: 34, fill: C.ink });
    K.text('되돌릴 수 없음은 지우고, 엄중한 책임과 격리는 유지', { at: 's11_043', x: 140, y: 850, size: 46, weight: 900, fill: C.teal, maxW: 1700 });
  });
  plain('s11_044', K => {
    K.tag('길 3 · 폐지의 한계', { at: 's11_044', x: 120, y: 240, size: 34, fill: C.red });
    rows(K, [['사형만이 비례적이라고 믿는 사람은 만족하지 않는다', 's11_044'], ['장기 수용의 비용과 시설 안의 위험', 's11_045'], ['형벌의 순확대 위험', 's11_046'], ['재검토의 형식화, 또는 석방 압력', 's11_047']], { y: 340, gap: 92, size: 44, col: C.red });
    K.text('그래서 필요한 장치', { at: 's11_048', x: 140, y: 750, size: 38, weight: 900, fill: C.ink2 });
    ['적용 대상 명확화', '비례성 심사', '피해자 의견 청취', '이유를 밝히는 재검토', '적법한 절차'].forEach((s, i) => K.tag(s, { at: 's11_048', d: i * 1.0, x: 140 + (i % 3) * 560, y: 830 + Math.floor(i / 3) * 70, size: 30, fill: C.teal }));
  });
  plain('s11_049', K => {
    K.head('폐지하면 논쟁이 끝날까?', { at: 's11_049', x: 960, y: 440, size: 100, anchor: 'middle' });
    K.stamp('재도입 논쟁', { at: 's11_050', d: 1.4, x: 960, y: 650, size: 110, rot: -6, big: true });
  });
  plain('s11_051', K => {
    roadHead(K, 3, 's11_051');
    K.text('조용한 행정적 재개가 아니라, 먼저 따질 것들', { at: 's11_052', x: 140, y: 440, size: 40, weight: 900, fill: C.ink2, maxW: 1700 });
    ['법적 권한', '헌법적 쟁점', '방어권', '독립적 구제 절차', '누가 무엇을 책임지는가'].forEach((s, i) => { K.check({ at: 's11_052', d: 1.5 + i * 1.0, x: 140 + (i % 2) * 820, y: 560 + Math.floor(i / 2) * 90 }); K.text(s, { at: 's11_052', d: 1.5 + i * 1.0, x: 210 + (i % 2) * 820, y: 555 + Math.floor(i / 2) * 90, size: 42, weight: 900 }); });
    K.text('응보적 정당성을 믿는 입장: 확정된 형벌이 마침내 이행된다', { at: 's11_053', x: 140, y: 860, size: 40, weight: 900, fill: C.ink2, maxW: 1700 });
  });
  plain('s11_054', K => {
    K.text('솔깃한 제안', { at: 's11_054', x: 140, y: 290, size: 46, weight: 900, fill: C.ink2 });
    K.box({ at: 's11_055', x: 120, y: 340, w: 1680, h: 330, fill: C.cream, r: 40 });
    K.text('“일단 몇 건만 시범적으로 집행해 보고, 결과가 좋으면 늘리고 나쁘면 멈추자. 데이터로 판단하자.”', { at: 's11_055', d: 0.1, x: 180, y: 450, size: 58, weight: 900, maxW: 1560, family: F.serif });
    K.check({ at: 's11_056', x: 140, y: 820 });
    K.text('합리적으로 들린다', { at: 's11_056', x: 210, y: 815, size: 50, weight: 900 });
  });
  card('s11_057', { push: 0.06, silentCut: false }, (g, K) => {
    K.bg({ glow: '#e9b9aa', gx: 960, gy: 500, gR: 800 });
    K.stamp('불가', { at: 's11_057', d: 0.9, x: 1560, y: 320, size: 200, rot: -10, big: true, shake: 24 });
    K.flash('s11_057', 0.9, 0.5);
    K.head('치명적인 결함', { at: 's11_057', d: 0.1, x: 120, y: 330, size: 100, shadow: C.red });
    K.text('시범 사업이 의미 있는 조건: 결과가 나쁘면 되돌릴 수 있을 것', { at: 's11_058', x: 140, y: 560, size: 44, weight: 900, maxW: 1100 });
    K.text('집행은 되돌릴 수 없다', { at: 's11_059', x: 140, y: 690, size: 64, weight: 900, fill: C.red });
    K.head('되돌릴 수 없는 정책에 실험은 성립하지 않는다', { at: 's11_060', x: 960, y: 860, size: 66, anchor: 'middle', shadow: C.red });
  });
  plain('s11_061', K => {
    K.box({ at: 's11_062', x: 120, y: 250, w: 1680, h: 150, fill: C.cream, r: 30 });
    K.text('“범죄율이 오르거나 유족 만족도가 떨어지면, 그때 재개하자.”', { at: 's11_062', d: 0.1, x: 170, y: 345, size: 46, weight: 900, family: F.serif, maxW: 1640 });
    const bx = 160, by = 820;
    K.line({ at: 's11_063', pts: [[bx, 470], [bx, by], [1000, by]], width: 5, dur: 0.4 });
    K.line({ at: 's11_063', d: 0.4, pts: [[bx, 760], [400, 740], [600, 700], [800, 620], [980, 540]], width: 8, color: C.red, dur: 0.9 });
    K.text('원인이 정말 미집행인가?', { at: 's11_063', d: 1.4, x: 1060, y: 600, size: 52, weight: 900 });
    K.stamp('인과 입증 필요', { at: 's11_063', d: 3.0, x: 1400, y: 760, size: 70, rot: -6 });
    K.text('드문 사건은 전후 비교로 판단하기 어렵다', { at: 's11_064', x: 1060, y: 900, size: 36, weight: 900, fill: C.ink2 });
  });
  plain('s11_065', K => {
    K.head('“극히 예외적인 사건에만”', { at: 's11_065', x: 120, y: 290, size: 84, family: F.serif });
    K.text('노출되는 사람 수는 줄지만, 각 사건의 오류 가능성과 되돌릴 수 없음은 그대로', { at: 's11_067', x: 140, y: 400, size: 40, weight: 900, maxW: 1640 });
    K.text('극악함의 기준은 누가 정하나?', { at: 's11_068', x: 140, y: 530, size: 50, weight: 900, fill: C.red });
    ['피해의 크기', '범행 동기', '책임 능력', '사회적 파장'].forEach((s, i) => K.tag(s, { at: 's11_069', d: i * 0.7, x: 140 + i * 400, y: 650, size: 40, fill: C.ink }));
    K.line({ at: 's11_070', pts: [[140, 770], [1100, 770]], width: 10, color: C.red, arrow: true, dur: 1.2 });
    K.text('예외를 넓히라는 압력', { at: 's11_070', d: 0.6, x: 1140, y: 785, size: 42, weight: 900, fill: C.red });
    K.text('당신이 믿지 않는 정권도 공정하게 적용할까?', { at: 's11_071', x: 140, y: 890, size: 44, weight: 900 });
  });
  plain('s11_072', K => {
    K.text('절차 개선', { at: 's11_072', x: 140, y: 380, size: 56, weight: 900 });
    K.text('→ 오류 위험 ↓', { at: 's11_072', d: 1.0, x: 500, y: 380, size: 56, weight: 900, fill: C.teal });
    K.text('→ 되돌릴 수 없음: 그대로', { at: 's11_073', x: 500, y: 500, size: 56, weight: 900, fill: C.red });
    K.box({ at: 's11_074', x: 120, y: 620, w: 1680, h: 200, fill: C.tealL });
    K.text('생명권을 넘을 수 없는 선으로 보는 사람에게, 이 길은 처음부터 테이블에 없다', { at: 's11_074', d: 0.1, x: 170, y: 735, size: 44, weight: 900, maxW: 1600 });
  });
  plain('s11_075', K => {
    K.head('“폐지하는 대신 피해자 지원을”', { at: 's11_076', x: 120, y: 290, size: 76, family: F.serif });
    const cells = [['사형 유지', '지원 강화'], ['사형 폐지', '지원 방치'], ['사형 폐지', '지원 강화'], ['사형 유지', '지원 방치']];
    cells.forEach(([a, b], i) => { const x = 140 + (i % 2) * 560, y = 380 + Math.floor(i / 2) * 200; K.box({ at: 's11_078', d: i * 0.5, x, y, w: 520, h: 170, fill: i % 3 === 0 ? C.mustL : C.tealL }); K.text(a + ' + ' + b, { at: 's11_078', d: i * 0.5 + 0.1, x: x + 260, y: y + 100, size: 40, weight: 900, anchor: 'middle' }); });
    K.text('두 정책은 따로 움직인다', { at: 's11_077', x: 1300, y: 470, size: 44, weight: 900, maxW: 500 });
    K.text('묶음에 끼워 넣어도 효과가 커지지 않는다', { at: 's11_079', x: 1300, y: 620, size: 38, weight: 900, maxW: 500, fill: C.red });
    K.text('폐지에 반대하는 유족에게, 지원이 응보를 대신한다고 누가 결정하나?', { at: 's11_082', x: 140, y: 880, size: 40, weight: 900, maxW: 1640 });
  });
  plain('s11_084', K => {
    K.head('어느 길도 모두를 만족시키지 못한다', { at: 's11_084', x: 120, y: 260, size: 76 });
    const R = [['되돌릴 수 없는 위험을 줄이는 게 먼저라면', '유예 명문화 · 폐지 검토', 's11_085', C.teal], ['생명 박탈 없이 엄중한 처벌과 격리를 원하면', '장기형 + 재검토 설계가 핵심', 's11_086', C.tealL], ['사형만이 비례적인 책임이라고 믿는다면', '대신하기 어렵다 (제약은 남는다)', 's11_087', C.must]];
    R.forEach(([a, b, at, col], i) => {
      const y = 360 + i * 150;
      K.box({ at, x: 120, y, w: 960, h: 120, r: 10 });
      K.text(a, { at, d: 0.1, x: 150, y: y + 75, size: 38, weight: 900, maxW: 900 });
      K.line({ at, d: 0.8, pts: [[1090, y + 60], [1180, y + 60]], width: 8, arrow: true, dur: 0.3 });
      K.tag(b, { at, d: 1.2, x: 1200, y: y + 72, size: 34, fill: col, color: C.ink });
    });
    K.head('어떤 가치를 위해, 어떤 위험을 받아들이는가', { at: 's11_089', x: 960, y: 880, size: 66, anchor: 'middle', shadow: C.red });
  });

  // ================= FILE 12 살아남은 네 문장 =================
  chapter(12, '정리', '끝까지 살아남은\n네 문장', 's12_001', '모든 주장에 약점이 있다 ≠ 모든 주장이 틀렸다');
  plain('s12_002', K => {
    K.text('모든 주장에 약점이 있다', { at: 's12_003', x: 140, y: 360, size: 60, weight: 900 });
    K.text('≠ 모든 주장이 틀렸다', { at: 's12_003', d: 1.4, x: 140, y: 460, size: 60, weight: 900, fill: C.teal });
    K.text('≠ 모두 똑같이 약하다', { at: 's12_004', x: 140, y: 560, size: 60, weight: 900, fill: C.teal });
    K.head('군더더기를 걷어내면 남는 것', { at: 's12_005', x: 140, y: 760, size: 76, shadow: C.must });
  });
  card('s12_006', { push: 0.0, cam: [['s12_006', 0, 0.01, 960, 420, 1.25], ['s12_012', 0, 1.2, 960, 640, 1.25], ['s12_014', -1.2, 1.4, 960, 540, 1.0]] }, (g, K) => {
    K.bg({});
    const R = [['찬성론', '극단적인 범죄에는 비례하는 궁극적인 책임을', '왜 사형만이 비례적인가', 's12_006', 's12_007', C.must],
      ['반대론', '오류를 범하는 국가에 되돌릴 수 없는 권한은 안 된다', '국가가 감수할 위험의 한계는', 's12_008', 's12_009', C.teal],
      ['절충론', '생명을 빼앗지 않고도 엄중한 처벌과 격리는 가능하다', '대체 형벌 자체의 정당성과 부작용', 's12_010', 's12_011', C.tealL],
      ['현상 유지론', '불확실할 땐 되돌릴 수 없는 결정을 미룰 가치가 있다', '언제까지, 어떤 조건으로', 's12_012', 's12_013', C.dim]];
    K.text('핵심 문장', { at: 's12_006', d: -0.1, x: 480, y: 230, size: 32, weight: 900, fill: C.ink2 });
    K.text('남은 숙제', { at: 's12_007', d: -0.1, x: 1340, y: 230, size: 32, weight: 900, fill: C.red });
    R.forEach(([a, b, c2, at1, at2, col], i) => {
      const y = 260 + i * 160;
      K.box({ at: at1, x: 100, y, w: 1720, h: 140, r: 10 });
      K.tag(a, { at: at1, d: 0.1, x: 130, y: y + 82, size: 32, fill: col, color: C.ink });
      K.text(b, { at: at1, d: 0.2, x: 480, y: y + 82, size: 34, weight: 900, maxW: 820 });
      K.text(c2, { at: at2, x: 1340, y: y + 82, size: 32, weight: 900, maxW: 460, fill: C.red });
    });
  });
  plain('s12_014', K => {
    K.text('이 문장들이 무너지지 않는 이유', { at: 's12_014', x: 960, y: 320, size: 50, weight: 900, anchor: 'middle', fill: C.ink2, maxW: 1700 });
    K.head('데이터가 아니라, 가치 위에.', { at: 's12_015', x: 960, y: 520, size: 120, anchor: 'middle', shadow: C.must });
    K.text('어떤 가치를 앞에 둘지는 결국 사람이 정한다', { at: 's12_017', x: 960, y: 700, size: 52, weight: 900, anchor: 'middle', maxW: 1700 });
  }, { push: 0.05 });
  dark('s12_018', K => {
    K.text('FILE 03에서 품고 온 질문', { at: 's12_018', x: 140, y: 280, size: 44, weight: 900, fill: C.mustL });
    K.head('정의와 안전을 고민했나?', { at: 's12_019', x: 140, y: 460, size: 92, fill: C.cream, shadow: C.teal });
    K.head('결론에 맞는 근거를 모았나?', { at: 's12_019', d: 2.2, x: 140, y: 620, size: 92, fill: C.cream, shadow: C.red });
    K.text('깎여 나간 근거 상당수 = 결론을 꾸미는 명분', { at: 's12_020', x: 144, y: 790, size: 46, weight: 900, fill: C.mustL, maxW: 1700 });
  });
  plain('s12_021', K => {
    K.head('경계해야 할 태도', { at: 's12_021', x: 120, y: 250, size: 86, shadow: C.red });
    const R = [['정의를 말하며', '오류를 외면', 's12_022'], ['인권을 말하며', '남은 위험을 외면', 's12_023'], ['피해자를 위한다며', '서로 다른 목소리를 무시', 's12_024'], ['현실적 대안이라며', '부작용을 축소', 's12_025'], ['중립이라며', '가치 판단을 사실로 포장', 's12_026'], ['과학을 내세우며', '불리한 연구를 빼기', 's12_027']];
    R.forEach(([a, b, at], i) => { const x = 140 + (i % 2) * 860, y = 380 + Math.floor(i / 2) * 170; K.box({ at, x, y, w: 800, h: 140, r: 10 }); K.text(a, { at, d: 0.1, x: x + 30, y: y + 60, size: 34, weight: 900, fill: C.ink2 }); K.text(b, { at, d: 0.2, x: x + 30, y: y + 112, size: 42, weight: 900, fill: C.red }); });
  });

  // ================= FILE 13 다음 뉴스 =================
  chapter(13, '체크리스트', '다음에 이 뉴스를\n보게 된다면', 's13_001', '일곱 가지만 확인해 보세요');
  plain('s13_002', K => {
    K.box({ at: 's13_002', d: -0.2, x: 100, y: 170, w: 1720, h: 740, fill: C.cream, r: 6 });
    K.text('사형 집행 뉴스 읽기 체크리스트', { at: 's13_002', d: -0.1, x: 150, y: 250, size: 44, weight: 900, family: F.serif });
    const R = [['존치를 말하나, 집행을 말하나', 's13_002'], ['여론조사: 문구 · 시점 · 대안 제시', 's13_003'], ['사건 직후의 숫자인가, 긴 흐름인가', 's13_004'], ['헌법재판 · 법 개정 진행 상황, 법무부 공식 방침', 's13_005'], ['대체 형벌 · 가석방 심사 제도의 변화', 's13_006'], ['피해자 지원 예산 · 교정시설의 안전', 's13_007'], ['국제사회의 결의와 움직임', 's13_008']];
    R.forEach(([s, at], i) => { const y = 340 + i * 80; K.check({ at, d: 0.3, x: 160, y: y + 30 }); K.text(s, { at, x: 240, y: y + 24, size: 40, weight: 900, maxW: 1500 }); });
    K.stamp('다르게 읽힌다', { at: 's13_009', d: 0.8, x: 1500, y: 780, size: 70, rot: -8, color: C.teal });
  });

  // ================= FILE 14 다시, 그 서류 =================
  card('s14_001', { chapter: 14, short: '다시, 그 서류', lead: 1.9, push: 0.0, cam: [['s14_002', 0, 1.2, 1240, 720, 1.2], ['s14_004', 0, 1.2, 960, 540, 1.0]] }, (g, K) => {
    K.bg({ glow: C.mustL, gx: 1320, gy: 560, gR: 760 });
    K.tag('FILE 14', { at: 's14_001', d: -1.6, x: 124, y: 260, size: 30, fill: C.red });
    K.head('다시, 그 서류', { at: 's14_001', d: -1.4, x: 120, y: 400, size: 118 });
    docSheet(K, { at: 's14_001', d: -1.2, x: 920, y: 150, pen: false, highlight: [['sign', 's14_002'], [2, 's14_003'], [3, 's14_003']] });
    K.text('저 사람이 죽어 마땅한가?', { at: 's14_004', d: 0.6, x: 124, y: 560, size: 50, weight: 900, fill: C.dim });
  });
  card('s14_005', { push: 0.02 }, (g, K) => {
    K.bg({ glow: C.mustL, gx: 960, gy: 560, gR: 700 });
    docSheet(K, { at: 's14_005', d: -0.3, x: 640, y: 120, s: 0.82, rot: 0, pen: false, hideNote: true });
    K.text('이제 더 보이는 것', { at: 's14_005', x: 120, y: 230, size: 42, weight: 900, fill: C.ink2 });
    const N = [['틀렸을 가능성은 0이 아니다', 's14_006', 100, 420, -4], ['서명 후엔 되돌릴 수 없다', 's14_007', 1300, 380, 3], ['서명하지 않는 것도 공짜가 아니다', 's14_008', 100, 720, 2], ['펜을 쥔 사람이 늘 믿을 만한 사람은 아니다', 's14_009', 1290, 690, -3]];
    N.forEach(([s, at, x, y, r]) => { K.box({ at, x, y, w: 540, h: 190, fill: C.mustL, rot: r }); K.text(s, { at, d: 0.1, x: x + 30, y: y + 80, size: 40, weight: 900, maxW: 480 }); });
  });
  dark('s14_010', K => {
    K.text('찬성하는 사람도, 반대하는 사람도', { at: 's14_010', x: 140, y: 320, size: 50, weight: 900, fill: C.mustL });
    K.head('정의로운 사회를 원한다고 말한다', { at: 's14_010', d: 1.2, x: 140, y: 460, size: 86, fill: C.cream, shadow: C.teal });
    K.text('지지한 제도 때문에 무고한 사람이 피해를 입는다면', { at: 's14_011', x: 144, y: 620, size: 50, weight: 900, fill: C.cream, maxW: 1700 });
    K.head('그때도 정의로웠다고 말할 수 있을까', { at: 's14_012', x: 140, y: 790, size: 86, fill: C.cream, shadow: C.red });
  });
  dark('s14_013', K => {
    K.tag('마지막 질문 · 공개', { at: 's14_013', x: 140, y: 240, size: 34, fill: C.red });
    K.text('범죄자가 죽어 마땅한가, 만이 아니라', { at: 's14_014', x: 144, y: 340, size: 50, weight: 900, fill: C.dim });
    const lineY = [500, 640], QS = 72;
    [FINAL_Q1, FINAL_Q2].forEach((q, li) => {
      K.text(q, { at: 's14_013', d: 0.2, x: 140, y: lineY[li], size: QS, weight: 900, fill: C.cream, family: F.serif, maxW: 1700 });
      let cx = 140;
      q.split(' ').forEach(w => {
        const ww = measure(w, QS, F.serif, 900);
        K.redact({ at: 's14_013', d: 0.1, x: cx - 4, y: lineY[li] - QS * 0.9, w: ww + 8, h: QS * 1.15, lift: 's14_015', fill: C.ink2 });
        cx += ww + measure(' ', QS, F.serif, 900);
      });
    });
    K.text(FINAL_Q3, { at: 's14_016', x: 144, y: 820, size: 54, weight: 900, fill: C.mustL, maxW: 1640 });
  }, { push: 0.05, cx: 400, cy: 600 });
  card('s14_017', { push: 0.0, mode: 'paper', cam: [['s14_017', 0.6, 2.2, 1210, 940, 1.9]] }, (g, K) => {
    K.bg({ glow: C.mustL, gx: 1320, gy: 560, gR: 760 });
    docSheet(K, { at: 's14_017', d: -0.4, x: 920, y: 150, penAt: 's14_017', highlight: [['sign', 's14_018']] });
    K.head('서명하시겠습니까?', { at: 's14_018', d: 0.05, x: 1210, y: 1128, size: 64, anchor: 'middle', shadow: C.red, stagger: 0.05 });
  });
  FADE = [TL.dur - 2.2, TL.dur - 0.4];
}
