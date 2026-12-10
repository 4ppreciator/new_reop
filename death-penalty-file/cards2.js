// FILE 05 – 09
function buildCards2() {
  // ================= FILE 05 반대론 =================
  chapter(5, '반대론', '반대론,\n같은 칼로', 's05_001', '반대 측에서 자주 나오는 다섯 가지 말', null, { dot: C.teal });
  plain('s05_002', K => {
    K.head('반대 측의 다섯 가지 말', { at: 's05_002', d: -0.4, x: 120, y: 270, size: 80, shadow: C.teal });
    rows(K, [['사형은 범죄 예방 효과가 없다', 's05_002'], ['사형 폐지는 세계적인 추세다', 's05_003'], ['국가가 사람을 죽이는 건 살인과 다르지 않다', 's05_004'], ['누구에게나 교화될 가능성이 있다', 's05_005'], ['생명은 절대적으로 존엄하다', 's05_006']], { y: 400, gap: 96, size: 50, col: C.teal });
    K.text('공정하게, 같은 칼을 댄다', { at: 's05_007', x: 1800, y: 900, size: 42, weight: 900, anchor: 'end', fill: C.red });
  }, { dot: C.teal, glow: C.tealL });
  exhibit('s05_008', 'B-1', '사형은 예방 효과가 없다', 'con', K => {
    K.tag('2012 검토의 결론: 방향을 판단할 수 없다', { at: 's05_009', x: 140, y: 440, size: 38, fill: C.ink });
    K.text('효과가 없다고 증명한 것이 아니다', { at: 's05_010', d: 1.4, x: 140, y: 540, size: 48, weight: 900, fill: C.red });
    const R = [['찬성 측의 과장', '“효과가 있다”'], ['반대 측의 과장', '“효과가 전혀 없다”'], ['신중한 해석', '무기징역보다 더 막는지는 아직 믿을 만하게 입증되지 않았다']];
    R.forEach(([a, b], i) => {
      const at = i < 2 ? 's05_012' : 's05_013', d = i === 1 ? 1.8 : 0;
      const y = 600 + i * 100;
      K.tag(a, { at, d, x: 140, y: y + 40, size: 34, fill: i === 2 ? C.teal : C.dim });
      K.text(b, { at, d: d + 0.1, x: 520, y: y + 52, size: 42, weight: 900, maxW: 1250 });
      if (i < 2) K.stamp('과장', { at, d: d + 0.6, x: 1700, y: y + 36, size: 54, rot: -8, shake: 5 });
    });
  });
  plain('s05_014', K => {
    K.head('만약 효과가 확인된다면?', { at: 's05_015', x: 120, y: 330, size: 96, shadow: C.teal });
    K.text('그래도 반대한다면, 억지 효과는 진짜 이유가 아니다', { at: 's05_016', x: 124, y: 460, size: 46, weight: 900, maxW: 1600 });
    K.box({ at: 's05_017', x: 120, y: 560, w: 1680, h: 260, fill: C.tealL });
    K.text('이 불확실성이 힘을 갖는 형태', { at: 's05_017', d: 0.1, x: 170, y: 640, size: 38, weight: 900, fill: C.ink2 });
    K.text('효과가 불확실한데 되돌릴 수 없는 수단을 쓰려면, 그만큼 높은 입증 기준을 넘어야 한다', { at: 's05_018', x: 170, y: 730, size: 50, weight: 900, maxW: 1580 });
  }, { dot: C.teal });
  exhibit('s05_019', 'B-2', '사형 폐지는 세계적인 추세다', 'con', K => {
    const G = [['폐지한 나라들', C.teal], ['계속 집행하는 나라들', C.red], ['오래 멈춘 나라들', C.must]];
    G.forEach(([s, col], i) => { K.box({ at: 's05_020', d: i * 1.2, x: 140 + i * 560, y: 410, w: 520, h: 150, fill: col === C.must ? C.mustL : col === C.teal ? C.tealL : '#e9b9aa' }); K.text(s, { at: 's05_020', d: i * 1.2 + 0.1, x: 400 + i * 560, y: 500, size: 44, weight: 900, anchor: 'middle' }); });
    K.text('선택한 나라의 수 ≠ 도덕적 정답의 증명', { at: 's05_021', x: 140, y: 660, size: 50, weight: 900, fill: C.red });
    ['사법제도 신뢰도', '범죄 구조', '교정시설 환경', '정치 체제'].forEach((s, i) => K.tag(s, { at: 's05_022', d: i * 0.6, x: 140 + i * 400, y: 770, size: 38, fill: C.ink }));
    K.stamp('보조 근거', { at: 's05_024', x: 1500, y: 880, size: 80, rot: -7, big: true });
  });
  exhibit('s05_025', 'B-3', '국가의 사형은 살인과 같다', 'con', K => {
    const R = [['징역형', '불법 감금', 's05_026'], ['세금', '절도', 's05_027']];
    R.forEach(([a, b, at], i) => { const y = 420 + i * 110; K.text(a, { at, x: 140, y: y + 50, size: 52, weight: 900 }); K.text('≠', { at, d: 0.3, x: 470, y: y + 50, size: 60, weight: 900, fill: C.red }); K.text(b, { at, d: 0.5, x: 560, y: y + 50, size: 52, weight: 900 }); });
    ['법적 권한', '공적인 목적', '적법한 절차'].forEach((s, i) => K.tag(s, { at: 's05_028', d: i * 0.6, x: 1060, y: 430 + i * 90, size: 40, fill: C.teal }));
    K.text('그래도 자동으로 정당해지지는 않는다', { at: 's05_029', x: 1060, y: 720, size: 38, weight: 900, fill: C.red, maxW: 760 });
    K.text('강제력 그 자체가 문제인가, 생명 박탈만은 어떤 절차로도 안 되는가', { at: 's05_031', x: 140, y: 820, size: 44, weight: 900, maxW: 1640 });
  });
  exhibit('s05_032', 'B-4', '누구에게나 교화될 가능성이 있다', 'con', K => {
    panel(K, { at: 's05_033', x: 140, y: 400, w: 600, h: 170, title: '가능성이 있다', tsize: 50 });
    K.text('≠', { at: 's05_033', d: 0.6, x: 800, y: 510, size: 80, weight: 900, fill: C.red });
    panel(K, { at: 's05_033', d: 0.9, x: 880, y: 400, w: 600, h: 170, title: '충분히 높다', tsize: 50 });
    ['교화되었나?', '돌아와도 되나?', '과거의 책임은?'].forEach((s, i) => K.tag(s, { at: 's05_035', d: i * 0.8, x: 140 + i * 420, y: 680, size: 38, fill: C.ink }));
    K.text('실패하면 위험은 누가?', { at: 's05_036', x: 140, y: 800, size: 46, weight: 900, fill: C.red });
    K.person({ at: 's05_037', x: 1250, y: 900, s: 1.1, fill: C.dim });
    K.person({ at: 's05_037', d: 1.0, x: 1520, y: 900, s: 1.1, fill: C.must });
    K.text('잠재적 피해자', { at: 's05_037', d: 0.2, x: 1250, y: 940, size: 26, weight: 900, anchor: 'middle' });
    K.text('교정시설 직원', { at: 's05_037', d: 1.2, x: 1520, y: 940, size: 26, weight: 900, anchor: 'middle' });
  });
  exhibit('s05_039', 'B-5', '생명은 절대적으로 존엄하다', 'con', K => {
    K.tag('또 하나의 철학적 주장', { at: 's05_041', d: 1.5, x: 140, y: 440, size: 38, fill: C.ink });
    ['정당방위', '전쟁'].forEach((s, i) => K.tag('예외: ' + s, { at: 's05_042', d: 1.2 + i * 0.6, x: 700 + i * 380, y: 440, size: 38, fill: C.red }));
    panel(K, { at: 's05_044', x: 140, y: 530, w: 760, h: 200, title: '눈앞의 위협을 멈춤', tsize: 50 });
    K.text('≠', { at: 's05_044', d: 1.5, x: 960, y: 650, size: 80, weight: 900, anchor: 'middle', fill: C.red });
    panel(K, { at: 's05_044', d: 1.5, x: 1020, y: 530, w: 760, h: 200, title: '제압된 사람을 처벌로', tsize: 50 });
    K.text('왜 처벌 목적의 생명 박탈만은 특별히 허용될 수 없는가', { at: 's05_046', x: 960, y: 840, size: 48, weight: 900, anchor: 'middle', fill: C.teal });
  });
  plain('s05_047', K => {
    K.text('많이 깎였다', { at: 's05_047', x: 960, y: 215, size: 56, weight: 900, anchor: 'middle', fill: C.dim });
    // 뒤집히는 카드
    K.custom(g => {
      const cg = el('g', {}, g);
      const back = el('g', {}, cg);
      el('rect', { x: -260, y: -340, width: 520, height: 680, rx: 24, fill: C.teal, stroke: C.ink, 'stroke-width': 8 }, back);
      halftone(back, { x0: -260, y0: -340, w: 520, h: 680, step: 22, angle: 45, color: C.ink, f: () => 0.35, maxK: 0.6 });
      const front = el('g', {}, cg);
      el('rect', { x: -260, y: -340, width: 520, height: 680, rx: 24, fill: C.cream, stroke: C.ink, 'stroke-width': 8 }, front);
      txt(front, '오판', { x: 0, y: 70, 'font-size': 200, 'font-family': F.serif, 'font-weight': 900, 'text-anchor': 'middle', fill: C.red });
      txt(front, '반대론의 마지막 카드', { x: 0, y: 220, 'font-size': 34, 'font-family': F.sans, 'font-weight': 900, 'text-anchor': 'middle', fill: C.ink });
      const t0 = T('s05_048'), tf2 = T('s05_049', -0.15);
      return t => {
        op(cg, t >= t0 ? 1 : 0);
        const p = E.back(seg(t, t0, t0 + 0.45));
        const f = seg(t, tf2, tf2 + 0.22);
        const sx = Math.abs(Math.cos(f * Math.PI));
        show(back, f < 0.5); show(front, f >= 0.5);
        cg.setAttribute('transform', `translate(960 ${lerp(1300, 560, p)}) scale(${(0.8 * sx * (1 + 0.1 * f)).toFixed(3)} ${0.8 * (1 + 0.1 * f)})`);
      };
    });
    K.flash('s05_049', -0.04, 0.5);
    K.ev('s05_049', 'stamp', -0.04, { big: true });
  });

  // ================= FILE 06 되돌릴 수 없음 =================
  chapter(6, '오판', '되돌릴 수 없음', 's06_001', '“명백하게 유죄인 사람만 사형시키면 되잖아요.”', null, { dot: C.teal });
  plain('s06_003', K => {
    K.head('오판은', { at: 's06_003', x: 120, y: 380, size: 120 });
    K.head('틀렸다는 걸 모르기 때문에', { at: 's06_003', d: 0.8, x: 120, y: 560, size: 120, shadow: C.red });
    K.head('일어난다.', { at: 's06_003', d: 1.8, x: 120, y: 740, size: 120 });
  }, { push: 0.05 });
  card('s06_005', { push: 0.0, cam: [['s06_007', 3.0, 0.5, 1300, 470, 1.45], ['s06_008', -0.2, 0.6, 960, 540, 1.0]] }, (g, K) => {
    K.bg({ glow: C.tealL, gx: 1300, gy: 450, gR: 800, dot: C.teal });
    K.tag('2014 · 미국 · 그로스 연구팀', { at: 's06_006', x: 120, y: 260, size: 34, fill: C.ink });
    K.text('사형 선고 상태가 계속된다고 가정하면, 적어도', { at: 's06_007', x: 124, y: 360, size: 40, weight: 900, maxW: 1000 });
    K.num('4.1%', { at: 's06_007', d: 2.9, x: 1300, y: 700, size: 440, anchor: 'middle', fill: C.red });
    K.flash('s06_007', 2.9, 0.45);
    K.text('는 결국 무죄로 인정될 것이라는 추정', { at: 's06_007', d: 3.6, x: 1300, y: 790, size: 40, weight: 900, anchor: 'middle' });
    // 100칸 격자
    K.custom(g2 => {
      const gg = el('g', {}, g2);
      const cells = [];
      for (let i = 0; i < 100; i++) {
        const x = 130 + (i % 10) * 52, y = 400 + Math.floor(i / 10) * 52;
        const fill = i < 4 ? C.red : (i === 4 ? 'url(#none)' : C.cream);
        const r = el('rect', { x, y, width: 44, height: 44, rx: 4, fill: i < 4 ? C.red : C.cream, stroke: C.ink, 'stroke-width': 3 }, gg);
        if (i === 4) el('rect', { x, y, width: 4.4, height: 44, fill: C.red }, gg);
        cells.push(r);
      }
      const t0 = T('s06_008');
      return t => { op(gg, t >= t0 ? 1 : 0); cells.forEach((c, i) => op(c, seg(t, t0 + i * 0.008, t0 + i * 0.008 + 0.1))); };
    });
    K.text('백 명 중 네 명 남짓', { at: 's06_008', d: 0.6, x: 1300, y: 880, size: 48, weight: 900, anchor: 'middle', fill: C.red });
  });
  plain('s06_009', K => {
    K.head('스물네 명 중 한 명꼴', { at: 's06_009', x: 960, y: 300, size: 96, anchor: 'middle', shadow: C.red });
    for (let i = 0; i < 24; i++) K.person({ at: 's06_009', d: 0.3 + i * 0.03, x: 230 + (i % 12) * 133, y: 560 + Math.floor(i / 12) * 260, s: 0.9, fill: i === 17 ? C.red : C.dim, still: true });
  });
  plain('s06_010', K => {
    K.stamp('주의', { at: 's06_010', d: 0.2, x: 1560, y: 300, size: 110, rot: -10 });
    K.head('이 숫자를 그대로 쓰면 안 된다', { at: 's06_010', x: 120, y: 290, size: 80 });
    rows(K, [['미국의 연구, 특정 가정 아래의 추정치', 's06_011'], ['한국의 오판율이 아니다', 's06_012', 'x'], ['실제로 무고한 사람이 집행된 비율도 아니다', 's06_012', 'x', 1.6]], { y: 430, gap: 110, size: 48, maxW: 1200, col: C.teal });
    K.head('말해주는 것: 오류는 0이 아니다', { at: 's06_014', x: 960, y: 860, size: 80, anchor: 'middle', shadow: C.red });
  });
  plain('s06_015', K => {
    ['DNA', '영상', '자백'].forEach((s, i) => K.tag(s, { at: 's06_015', d: i * 0.6, x: 140 + i * 230, y: 300, size: 50, fill: C.teal }));
    K.text('→ 확실하지 않나?', { at: 's06_015', d: 1.8, x: 860, y: 312, size: 52, weight: 900 });
    ['증거를 어떻게 해석했나', '책임 능력이 있었나', '공범 관계는 어땠나', '수사 과정에 문제는 없었나'].forEach((s, i) => {
      K.text('?', { at: 's06_016', d: i * 1.1, x: 150, y: 470 + i * 100, size: 60, weight: 900, fill: C.red });
      K.text(s, { at: 's06_016', d: i * 1.1, x: 220, y: 465 + i * 100, size: 48, weight: 900 });
    });
    K.box({ at: 's06_017', x: 1180, y: 440, w: 600, h: 360, rot: 3 });
    K.text('확실하다고 믿었던 판결', { at: 's06_017', d: 0.1, x: 1230, y: 540, size: 40, weight: 900 });
    K.stamp('일부는 뒤집힘', { at: 's06_017', d: 2.6, x: 1480, y: 680, size: 70, rot: -10 });
  });
  plain('s06_019', K => {
    K.tag('반대론도 시험대에', { at: 's06_019', x: 120, y: 260, size: 36, fill: C.teal });
    K.head('징역형도 마찬가지 아닌가?', { at: 's06_020', x: 120, y: 400, size: 96 });
    K.line({ at: 's06_021', pts: [[160, 600], [1760, 600]], width: 30, color: C.dim, dur: 1.4 });
    K.text('감옥에서 보낸 30년', { at: 's06_021', d: 0.4, x: 960, y: 560, size: 44, weight: 900, anchor: 'middle' });
    K.text('돌려줄 수 없다', { at: 's06_021', d: 1.5, x: 960, y: 690, size: 52, weight: 900, anchor: 'middle', fill: C.red });
    K.head('핵심: 오판을 발견했을 때, 얼마나 되돌릴 수 있나', { at: 's06_024', x: 960, y: 860, size: 64, anchor: 'middle', shadow: C.teal });
  });
  plain('s06_025', K => {
    K.text('30년 수감', { at: 's06_025', x: 140, y: 400, size: 56, weight: 900 });
    K.line({ at: 's06_025', d: 0.3, pts: [[480, 380], [1500, 380]], width: 10, arrow: true, dur: 1.6 });
    K.tag('살아서 걸어 나온다', { at: 's06_025', d: 1.9, x: 1530, y: 400, size: 36, fill: C.teal });
    K.text('억울함을 풀고, 이름을 되찾는다', { at: 's06_026', x: 960, y: 500, size: 42, weight: 900, anchor: 'middle', fill: C.teal });
    K.text('집행', { at: 's06_027', x: 140, y: 720, size: 56, weight: 900 });
    K.line({ at: 's06_027', d: 0.2, pts: [[480, 700], [720, 700]], width: 10, dur: 0.5 });
    K.stamp('기회 없음', { at: 's06_027', d: 1.2, x: 1000, y: 700, size: 110, rot: -6, big: true });
  });
  plain('s06_028', K => {
    K.head('한 번의 오판, 그다음', { at: 's06_028', x: 120, y: 270, size: 84 });
    loop(K, [['사법 오류가 드러난다', 's06_029'], ['제도 불신이 커진다', 's06_029', 1.6], ['수사 협조가 줄어든다', 's06_029', 3.2], ['오류 위험이 높아진다', 's06_029', 4.8]], { cx: 1220, cy: 600, R: 270, size: 30 });
    K.stamp('가설', { at: 's06_029', d: 6.2, x: 380, y: 620, size: 120, rot: -8 });
  });
  plain('s06_030', K => {
    K.head('반대 측이 지키려는 또 다른 가치', { at: 's06_030', x: 120, y: 270, size: 74, shadow: C.teal });
    const B = [['자원이 많은 피고인', 0.9], ['자원이 적은 피고인', 0.35]];
    B.forEach(([s, w], i) => { const y = 400 + i * 120; K.text(s, { at: 's06_031', d: i * 0.6, x: 140, y: y + 50, size: 40, weight: 900 }); K.line({ at: 's06_031', d: i * 0.6 + 0.2, pts: [[600, y + 36], [600 + 1100 * w, y + 36]], width: 46, color: i ? C.red : C.teal, dur: 0.8 }); });
    K.text('불평등이 되돌릴 수 없는 결과로 굳는다', { at: 's06_031', d: 3.5, x: 140, y: 690, size: 44, weight: 900, fill: C.red });
    K.tag('정권과 운영자가 바뀌면?', { at: 's06_032', x: 140, y: 800, size: 38, fill: C.ink });
    K.stamp('한국 수준은 검증 필요', { at: 's06_033', d: 1.2, x: 1420, y: 800, size: 60, rot: -6 });
  });
  dark('s06_034', K => {
    K.tag('반대론의 심장', { at: 's06_034', x: 140, y: 280, size: 34, fill: C.teal });
    K.head('오류를 저지를 수 있는 국가에게,', { at: 's06_035', x: 140, y: 450, size: 90, fill: C.cream, shadow: C.teal });
    K.head('되돌릴 수 없는 권한을 줘서는 안 된다.', { at: 's06_035', d: 1.5, x: 140, y: 600, size: 90, fill: C.cream, shadow: C.teal });
    K.text('사법 시스템은 실수를 바로잡을 가능성을 남겨둬야 한다', { at: 's06_036', x: 144, y: 760, size: 46, weight: 900, fill: C.tealL });
  }, { push: 0.06, cx: 400, cy: 500 });
  plain('s06_037', K => {
    panel(K, { at: 's06_037', x: 140, y: 260, w: 760, h: 200, title: '엄중하게 책임을 묻는 것', tsize: 50 });
    panel(K, { at: 's06_038', x: 1020, y: 260, w: 760, h: 200, title: '생명을 빼앗을 권한', tsize: 50, fill: C.tealL });
    K.text('별개의 문제', { at: 's06_038', d: 1.5, x: 960, y: 560, size: 60, weight: 900, anchor: 'middle', fill: C.red });
    K.text('오판 위험을 낮춰도 남는 질문: 국가가 처벌로 생명을 빼앗을 수 있는가', { at: 's06_040', x: 960, y: 680, size: 42, weight: 900, anchor: 'middle', maxW: 1700 });
    K.head('국가는 어디까지의 위험을 감수할 수 있는가', { at: 's06_042', x: 960, y: 860, size: 70, anchor: 'middle', shadow: C.teal });
  });

  // ================= FILE 07 종신형 =================
  chapter(7, '종신형', '“종신형이면\n되잖아”의 함정', 's07_001', '안전도 지키고, 생명도 지키고?', null, { dot: C.teal });
  plain('s07_004', K => {
    K.num('2013', { at: 's07_004', x: 120, y: 520, size: 300, fill: C.teal });
    K.text('유럽인권재판소 · 빈터 사건', { at: 's07_004', d: 0.6, x: 124, y: 610, size: 44, weight: 900 });
    K.box({ at: 's07_005', x: 920, y: 260, w: 880, h: 360, fill: C.cream });
    K.text('다시 심사받을 기회가 전혀 없는 종신형은 인권의 관점에서 문제가 된다', { at: 's07_005', d: 0.1, x: 970, y: 360, size: 50, weight: 900, maxW: 780 });
    K.tag('한국에 직접 적용 ✕ · 비교법적 참고', { at: 's07_006', x: 124, y: 800, size: 36, fill: C.ink });
  }, { dot: C.teal });
  plain('s07_007', K => {
    panel(K, { at: 's07_007', x: 140, y: 300, w: 760, h: 280, title: '인간은 변할 수 있다', body: '→ 그래서 사형에 반대', tsize: 52, bsize: 42 });
    panel(K, { at: 's07_008', x: 1020, y: 300, w: 760, h: 280, title: '아무리 변해도', body: '→ 절대 돌아올 수 없는 형벌에는 찬성', tsize: 52, bsize: 42 });
    K.head('일관된 걸까?', { at: 's07_009', x: 960, y: 800, size: 110, anchor: 'middle', shadow: C.red });
  });
  plain('s07_010', K => {
    K.head('형벌의 순확대', { at: 's07_015', d: 2.0, x: 120, y: 270, size: 90, shadow: C.red });
    K.text('가석방 없는 무기징역을 새로 도입하면', { at: 's07_011', x: 124, y: 270, size: 40, weight: 900, out: 's07_015' });
    // 사람들
    const P = [];
    for (let i = 0; i < 30; i++) { const x = 700 + (i % 10) * 105, y = 450 + Math.floor(i / 10) * 135; P.push([x, y]); }
    P.forEach(([x, y], i) => K.person({ at: 's07_011', d: 0.2 + i * 0.02, x, y: y + 60, s: 0.6, fill: [3, 4, 13].includes(i) ? C.red : C.dim, still: true }));
    // 그물 원: 작게 → 크게
    K.custom(g => {
      const net = el('g', {}, g);
      const circ = el('ellipse', { cx: 0, cy: 0, rx: 100, ry: 100, fill: 'none', stroke: C.red, 'stroke-width': 8, 'stroke-dasharray': '18 12' }, net);
      const t0 = T('s07_012'), t1 = T('s07_014');
      return t => {
        op(net, t >= t0 ? 1 : 0);
        const p = E.io(seg(t, t1, t1 + 2.0));
        circ.setAttribute('cx', lerp(1040, 1170, p)); circ.setAttribute('cy', lerp(540, 590, p));
        circ.setAttribute('rx', lerp(230, 600, p)); circ.setAttribute('ry', lerp(120, 270, p));
      };
    });
    K.text('원래 사형 대상', { at: 's07_012', d: 0.5, x: 140, y: 480, size: 40, weight: 900, fill: C.red });
    K.text('→ 가석방이 가능했을 사람들까지', { at: 's07_014', d: 0.5, x: 140, y: 570, size: 40, weight: 900, maxW: 520 });
  });
  plain('s07_016', K => {
    K.text('소수의 사형 위험을 없애는 대신', { at: 's07_016', x: 140, y: 300, size: 48, weight: 900 });
    K.text('훨씬 많은 사람의 사회 복귀 가능성이 사라질 수도', { at: 's07_016', d: 1.5, x: 140, y: 380, size: 48, weight: 900, fill: C.red, maxW: 1600 });
    ['고령 수용자 관리', '시설 내부 안전', '의료 비용'].forEach((s, i) => K.tag(s, { at: 's07_017', d: i * 0.8, x: 140 + i * 420, y: 540, size: 42, fill: C.ink }));
    K.tag('나갈 희망이 없는 사람이 교정 프로그램에 참여할 이유는?', { at: 's07_018', x: 140, y: 660, size: 40, fill: C.teal });
    K.head('그걸 인권의 발전이라 부를 수 있을까', { at: 's07_020', x: 960, y: 860, size: 76, anchor: 'middle', shadow: C.red });
  });
  plain('s07_021', K => {
    panel(K, { at: 's07_021', x: 200, y: 340, w: 640, h: 220, title: '재검토의 기회', tsize: 60, fill: C.tealL });
    K.text('≠', { at: 's07_021', d: 1.0, x: 960, y: 490, size: 120, weight: 900, anchor: 'middle', fill: C.red });
    panel(K, { at: 's07_021', d: 1.0, x: 1080, y: 340, w: 640, h: 220, title: '자동 석방', tsize: 60 });
    K.tag('→ FILE 11에서 이어서', { at: 's07_022', d: 2.0, x: 960, y: 760, size: 38, fill: C.ink, anchor: 'middle' });
  });

  // ================= FILE 08 사고실험 (기밀 모드) =================
  chapter(8, '사고실험', '잠깐,\n당신을 시험해 볼 시간', 's08_001', '현실의 통계가 아닌 가정 · 점수 없음', K => {
    ['그렇다', '아니다', '모르겠다'].forEach((s, i) => K.tag(s, { at: 's08_005', d: i * 0.5, x: 124 + i * 260, y: 860, size: 40, fill: [C.must, C.teal, C.dim][i], color: C.ink }));
  }, { mode: 'dark', noStrip: true });
  const Q = [['s08_007', 's08_008', '사법 시스템이 완벽해서 오판 가능성이 0%라면, 사형 집행에 찬성하는가?'],
    ['s08_009', 's08_010', '사형이 무기징역보다 범죄 예방에 전혀 효과가 없다고 입증되더라도, 찬성하는가?'],
    ['s08_011', 's08_012', '사형이 무기징역보다 훨씬 많은 무고한 생명을 지킨다고 입증된다면, 그래도 반대하는가?'],
    ['s08_013', 's08_014', '사형을 원하지 않는 유족의 목소리도, 원하는 유족의 목소리만큼 존중받아야 하는가?'],
    ['s08_015', 's08_016', '당신이 가장 믿지 않는 정부가 집행 권한을 쥐고 있다면, 그래도 이 제도를 지지하는가?'],
    ['s08_017', 's08_018', '충분히 교화되었더라도, 죽을 때까지 가둬두는 형벌에 찬성하는가?']];
  Q.forEach(([a, b, q], i) => {
    dark(a, K => {
      K.num(String(i + 1), { at: a, x: 1820, y: 640, size: 560, anchor: 'end', fill: C.ink2, dot: C.cream });
      K.tag('질문 ' + (i + 1) + ' / 6', { at: a, x: 140, y: 260, size: 34, fill: C.red });
      K.text(q, { at: b, x: 140, y: 400, size: 66, weight: 900, maxW: 1300, fill: C.cream, family: F.serif, lh: 1.35 });
      ['그렇다', '아니다', '모르겠다'].forEach((s, j) => {
        K.box({ at: b, d: 1.2 + j * 0.15, x: 140 + j * 380, y: 720, w: 340, h: 120, fill: C.ink2, stroke: C.cream });
        K.text(s, { at: b, d: 1.3 + j * 0.15, x: 310 + j * 380, y: 800, size: 46, weight: 900, anchor: 'middle', fill: [C.must, C.tealL, C.cream][j] });
      });
    }, { push: 0.05, cx: 1500 });
  });
  dark('s08_019', K => {
    K.head('어떻게 답했나요?', { at: 's08_019', x: 140, y: 250, size: 80, fill: C.cream, shadow: C.red });
    const R = [['1 “그렇다”', '반대 이유가 생명 박탈 자체보다 오판에 가깝다', 's08_020'], ['2 “그렇다”', '찬성의 이유가 안전보다 응보적 정의에 가깝다', 's08_021'],
      ['3', '결과로 더 많은 생명을 지키기 vs 국가가 생명을 빼앗지 않는다는 원칙', 's08_022'], ['4', '피해자 중심이라는 말은 모든 피해자의 뜻을 존중하는가', 's08_023'],
      ['5', '믿는 것이 제도 자체인가, 지금의 특정 정부인가', 's08_024'], ['6', '교화 · 응보 · 사회 복귀 · 인간 존엄의 우선순위', 's08_025']];
    R.forEach(([a, b, at], i) => { const y = 360 + i * 95; K.tag(a, { at, x: 140, y: y + 30, size: 32, fill: C.must, color: C.ink }); K.text(b, { at, d: 0.1, x: 420, y: y + 42, size: 40, weight: 900, maxW: 1400, fill: C.cream }); });
  });
  dark('s08_026', K => {
    K.head('답들이 조금씩 어긋났나요?', { at: 's08_026', x: 960, y: 420, size: 96, anchor: 'middle', fill: C.cream, shadow: C.teal });
    K.text('이상한 게 아닙니다. 대부분 그렇습니다.', { at: 's08_027', x: 960, y: 560, size: 54, weight: 900, anchor: 'middle', fill: C.mustL });
    K.text('이 논쟁이 어려운 이유', { at: 's08_028', x: 960, y: 700, size: 54, weight: 900, anchor: 'middle', fill: C.cream });
  });

  // ================= FILE 09 사각지대 =================
  chapter(9, '사각지대', '양쪽 모두의\n사각지대', 's09_001', '찬성과 반대가 함께 빠지기 쉬운 네 가지 함정');
  plain('s09_003', K => {
    K.tag('함정 1', { at: 's09_003', x: 120, y: 240, size: 34, fill: C.red });
    K.head('자기가 믿는 국가를 전제로 생각한다', { at: 's09_003', x: 120, y: 350, size: 74 });
    panel(K, { at: 's09_004', x: 140, y: 420, w: 760, h: 300, title: '찬성 측이 떠올리는 국가', body: '공정한 수사기관 · 유능한 판사 · 책임감 있는 정부', tsize: 44, bsize: 40, fill: C.mustL });
    panel(K, { at: 's09_005', x: 1020, y: 420, w: 760, h: 300, title: '반대 측이 떠올리는 국가', body: '안전한 교정시설 · 믿을 만한 가석방 심사 · 충분한 인력 · 피해자 보호', tsize: 44, bsize: 40, fill: C.tealL });
    ['정권 교체', '조직 부패', '예산 축소', '사람의 실수'].forEach((s, i) => K.stamp(s, { at: 's09_007', d: i * 0.7, x: 300 + i * 440, y: 830, size: 56, rot: [-8, 6, -4, 9][i], shake: 7 }));
  });
  plain('s09_008', K => {
    K.text('그래서 세울 수 있는 기준', { at: 's09_008', x: 140, y: 280, size: 46, weight: 900, fill: C.ink2 });
    K.head('좋은 제도란,', { at: 's09_009', x: 140, y: 420, size: 92, shadow: C.must });
    K.text('선하고 유능한 사람이 운영할 때만 작동하는 제도가 아니다.', { at: 's09_009', d: 0.8, x: 144, y: 530, size: 46, weight: 900, fill: C.dim, maxW: 1650 });
    K.head('무능하거나 부도덕한 사람이 운영해도', { at: 's09_010', x: 140, y: 680, size: 80, shadow: C.red });
    K.head('피해를 제한할 수 있는 제도다.', { at: 's09_010', d: 1.4, x: 140, y: 800, size: 80, shadow: C.red });
    K.tag('찬성에도', { at: 's09_011', x: 1400, y: 320, size: 36, fill: C.must, color: C.ink });
    K.tag('반대에도', { at: 's09_011', d: 0.8, x: 1600, y: 320, size: 36, fill: C.teal });
  }, { push: 0.05 });
  plain('s09_012', K => {
    K.tag('함정 2', { at: 's09_012', x: 120, y: 240, size: 34, fill: C.red });
    K.head('감정의 비대칭', { at: 's09_012', x: 120, y: 350, size: 90 });
    const side = (x, col, at1, big, at2, small) => {
      K.box({ at: at1, x, y: 410, w: 800, h: 460, fill: col === C.must ? C.mustL : C.tealL });
      K.text('크게 보이는 것', { at: at1, d: 0.1, x: x + 40, y: 470, size: 30, weight: 900, fill: C.ink2 });
      K.text(big, { at: at1, d: 0.3, x: x + 40, y: 540, size: 46, weight: 900, maxW: 720 });
      K.text('작게 보이는 것', { at: at2, x: x + 40, y: 730, size: 30, weight: 900, fill: C.ink2 });
      K.text(small, { at: at2, d: 0.2, x: x + 40, y: 780, size: 28, weight: 700, maxW: 720 });
    };
    side(120, C.must, 's09_013', '범죄 피해 · 유족의 고통 · 재범 피해자', 's09_014', '무고한 사람이 사형당할 위험 · 권력 남용');
    side(1000, C.teal, 's09_015', '무고한 사형수 · 인간의 존엄 · 국가 폭력', 's09_016', '응보적 정의의 요구 · 대체 형벌에 남은 위험');
    K.stamp('생각의 습관', { at: 's09_018', d: 1.5, x: 1560, y: 300, size: 70, rot: -8 });
  });
  plain('s09_019', K => {
    K.tag('함정 3', { at: 's09_019', x: 120, y: 240, size: 34, fill: C.red });
    K.head('국가가 저지르는 두 종류의 잘못', { at: 's09_020', x: 120, y: 350, size: 80 });
    panel(K, { at: 's09_021', x: 140, y: 420, w: 760, h: 300, title: '잘못된 행동을 해서', body: '예: 무고한 사람의 사형 집행', tsize: 50, bsize: 40, fill: C.tealL });
    panel(K, { at: 's09_022', x: 1020, y: 420, w: 760, h: 300, title: '해야 할 일을 하지 않아서', body: '예: 위험 관리 실패로 막을 수 있었던 재범', tsize: 50, bsize: 40, fill: C.mustL });
    K.tag('반대 측이 더 크게 봄', { at: 's09_023', d: 1.0, x: 300, y: 800, size: 36, fill: C.teal });
    K.tag('찬성 측이 더 크게 봄', { at: 's09_023', x: 1180, y: 800, size: 36, fill: C.must, color: C.ink });
    K.text('확률과 규모가 같다는 뜻은 아니다', { at: 's09_024', x: 960, y: 920, size: 36, weight: 900, anchor: 'middle', fill: C.ink2 });
  });
  dark('s09_025', K => {
    K.person({ at: 's09_026', x: 520, y: 620, s: 2.2, fill: C.cream, stroke: C.cream });
    K.text('국가가 직접', { at: 's09_026', d: 0.3, x: 520, y: 720, size: 50, weight: 900, anchor: 'middle', fill: C.cream });
    K.person({ at: 's09_027', x: 1400, y: 620, s: 2.2, fill: C.cream, stroke: C.cream });
    K.text('국가의 정책 실패로', { at: 's09_027', d: 0.3, x: 1400, y: 720, size: 50, weight: 900, anchor: 'middle', fill: C.cream });
    K.head('같은 무게일까?', { at: 's09_028', x: 960, y: 880, size: 96, anchor: 'middle', fill: C.cream, shadow: C.red });
  }, { push: 0.05 });
  plain('s09_030', K => {
    K.tag('함정 4', { at: 's09_030', x: 120, y: 240, size: 34, fill: C.red });
    K.head('범죄가 일어난 뒤에만 시선을 둔다', { at: 's09_030', x: 120, y: 350, size: 80 });
    K.line({ at: 's09_031', pts: [[140, 600], [1780, 600]], width: 8, dur: 0.8, arrow: true });
    K.stamp('범죄', { at: 's09_031', d: 0.6, x: 900, y: 600, size: 70, rot: 0, shake: 6 });
    K.text('범죄 이후', { at: 's09_031', d: 1.0, x: 1350, y: 520, size: 40, weight: 900, anchor: 'middle' });
    ['수사', '재판', '처벌', '피해 회복'].forEach((s, i) => K.tag(s, { at: 's09_031', d: 1.4 + i * 0.4, x: 1040 + i * 180, y: 690, size: 30, fill: C.ink }));
    K.tag('사형 논쟁은 모두 여기', { at: 's09_031', d: 3.2, x: 1150, y: 790, size: 32, fill: C.red });
    K.text('범죄 이전', { at: 's09_032', x: 480, y: 520, size: 40, weight: 900, anchor: 'middle' });
    ['예방', '위험 발견', '개입', '보호'].forEach((s, i) => K.tag(s, { at: 's09_032', d: 0.8 + i * 0.5, x: 160 + i * 180, y: 690, size: 30, fill: C.teal }));
  });
  plain('s09_033', K => {
    K.text('억지 효과의 가능성은 열어두되', { at: 's09_033', x: 140, y: 330, size: 50, weight: 900, fill: C.ink2 });
    K.text('사형에 쏟는 관심과 자원이 다른 예방 정책보다 효과적이라는 보장은 없다', { at: 's09_034', x: 140, y: 430, size: 52, weight: 900, maxW: 1600 });
    K.text('강력한 처벌 정책 = 눈에 잘 띈다', { at: 's09_035', x: 140, y: 640, size: 44, weight: 900, fill: C.red });
    K.head('정말 생명을 지키고 싶다면, 범죄 자체를 줄이는 방법에도', { at: 's09_036', x: 960, y: 840, size: 60, anchor: 'middle', shadow: C.teal });
  });

  buildCards3();
}
