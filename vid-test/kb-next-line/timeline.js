// 다음 한 줄 · the one time base. Picture, score, foley, subtitles and checks all read this file
// (tools/dump_timeline.mjs writes timeline.json for the Python side).
// Every beat is a whole number of frames at 24 fps, so a cut on a beat is a cut on a frame.
export const FPS = 24;
const GRID = [   // id, beats, frames per beat
  ['S0', 18, 16],   // ♩=90    cover: the printer strikes, two names
  ['S1', 15, 20],   // ♩=72    1963 woodcut (five bars of three)
  ['S2', 12, 18],   // ♩.=80   1970 crayon (6/8, eighth = 6 f)
  ['S3', 16, 12],   // ♩=120   1988 cel anime
  ['S4', 28, 12],   // ♩=120   1995 blueprint
  ['S5', 20, 12],   // ♩=120   2001 bauhaus
  ['S6', 20, 10],   // ♩=144   2003 pixel RPG
  ['S7', 32, 8],    // ♩=180   2008 brick · 2019 glass · 2022 neon · the page that can't keep up (8 beats each)
  ['S8', 1, 192],   // free    the drawer
  ['S9', 18, 20],   // ♩=72    2026 fireflies
  ['S10', 18, 20],  // ♩=72    the next line
];
export const SEC = {}; export const ORDER = [];
{ let f = 0; for (const [id, beats, fpb] of GRID) { SEC[id] = { id, f0: f, f1: f + beats * fpb, t0: f / FPS, t1: (f + beats * fpb) / FPS, beats, fpb, spb: fpb / FPS }; ORDER.push(id); f += beats * fpb; } SEC.end = f / FPS; }
export const DUR = SEC.end;
export const at = (id, beat = 0) => SEC[id].t0 + beat * SEC[id].spb;       // seconds of a beat
export const beatOf = (id, t) => (t - SEC[id].t0) / SEC[id].spb;
export const secOf = t => { for (const id of ORDER) if (t < SEC[id].t1 - 1e-6) return id; return ORDER[ORDER.length - 1]; };

// ---- narration: start times (s); lengths and word times come from voice/out/{dur,words}.json ----
export const VO = {
  L01: 1.30, L02: 3.75, L03: 7.00, L04: 12.30, L05: 20.00, L06: 25.00, L07: 34.10, L08: 42.00, L09: 47.20,
  L10: 56.00, L11: 66.00, L12: 74.20, L13: 85.90, L14: 93.30, L15: 96.90, L16: 108.30, L17: 112.30,
};
export const VOLEN = {
  L01: 1.938, L02: 2.757, L03: 3.306, L04: 5.406, L05: 2.370, L06: 3.217, L07: 2.379, L08: 4.602, L09: 4.690,
  L10: 6.326, L11: 3.833, L12: 2.868, L13: 4.318, L14: 2.286, L15: 5.278, L16: 2.877, L17: 4.224,
};

// ---- subtitles: [start, text]. Printed on the ledger strip just ahead of the voice; each holds until the next one pushes it up ----
const pre = .30;
export const SUBS = [
  { id: 'L01', t0: VO.L01 - pre, t1: 3.41, text: '저는, 통장입니다.' },
  { id: 'L02', t0: VO.L02 - pre, t1: 6.65, text: '제 앞장엔 ‘국민’이 두 번 적혀 있어요.' },
  { id: 'L03', t0: VO.L03 - pre, t1: 10.90, text: '은행 이름도 국민, 주인 이름도 국민.' },
  { id: 'L04', t0: VO.L04 - .1, t1: 18.60, text: '1963년 2월 1일. 서민을 위한 은행이 문을 열던 날,' },
  { id: 'L05', t0: VO.L05 - pre, t1: 24.10, text: '국민 씨도, 태어났습니다.' },
  { id: 'L06', t0: VO.L06 - pre, t1: 30.40, text: '일곱 살에 처음 맡긴 건, 돼지 한 마리.' },
  { id: 'L07', t0: VO.L07 - pre, t1: 38.60, text: '스물다섯엔, 첫 월급.' },
  { id: 'L08a', t0: VO.L08 - pre, t1: 43.80, text: '서른두 살엔 저를 탈탈 털어서,' },
  { id: 'L08b', t0: 43.84, t1: 46.86, text: '방 세 개짜리 집을 찾아갔죠.' },
  { id: 'L09a', t0: VO.L09 - pre, t1: 48.74, text: '잔액, 0원.' },
  { id: 'L09b', t0: 48.76, t1: 53.20, text: '그런데 이상하게, 하나도 안 서운했습니다.' },
  { id: 'L10a', t0: VO.L10 - pre, t1: 58.96, text: '2001년. 서른여덟 살 국민은행과,' },
  { id: 'L10b', t0: 59.00, t1: 64.60, text: '서른네 살 주택은행이, 하나가 됩니다.' },
  { id: 'L11', t0: VO.L11 - pre, t1: 71.40, text: '2003년엔, 휴대폰 속으로 들어가는 법도 배웠고요.' },
  { id: 'L12', t0: VO.L12 - pre, t1: 78.80, text: '그 뒤로는, 정신없이 바빴습니다.' },
  { id: 'L13', t0: VO.L13 - pre, t1: 90.90, text: '그러다 어느 날부터, 아무도 저를 넘기지 않더군요.' },
  { id: 'L14', t0: VO.L14 - .1, t1: 96.20, text: '사라진 줄, 알았는데…' },
  { id: 'L15a', t0: VO.L15 - .1, t1: 99.26, text: '한 달에, 1,478만 명.' },
  { id: 'L15b', t0: 99.30, t1: 103.20, text: '저는, 국민의 손안에 있었습니다.' },
  { id: 'L16', t0: VO.L16 - .15, t1: 111.80, text: '맡기신 날들. 찾으신 꿈.' },
  { id: 'L17', t0: VO.L17 - .15, t1: 117.20, text: '그리고 남은 건, 당신과 함께 쓸, 다음 한 줄.' },
];

// ---- the moments everything hangs on (seconds). Name them once, use them in every file ----
export const K = {
  // S0
  strikeA: [0, 2.20], rowB: 4.35, diveIn: at('S0', 15), rowC: at('S0', 13.5),
  // S1: first cut on the downbeat, the door on "열던", the second plate, the gold impression
  s1cut: at('S1', 0), door: at('S1', 6), plate2: at('S1', 9), gold: at('S1', 12),
  // S2: pig is named, three coins, the bank door, pop
  pig: 26.56, coins: [at('S2', 4), at('S2', 5), at('S2', 6)], s2b: at('S2', 8), push2: at('S2', 9), pop: at('S2', 10), book: at('S2', 11),
  // S3
  wide88: at('S3', 6), train: at('S3', 9),
  // S4: rooms on beats, walls, the balance hits zero, music out, lamp, stamp
  rooms: [at('S4', 5), at('S4', 6), at('S4', 7)], walls: at('S4', 9), zero: at('S4', 13), mute: at('S4', 14), lamp: at('S4', 16), stamp: at('S4', 24),
  // S5
  run38: [56.9, 58.1], run34: [59.04, 60.0], clash: at('S5', 12), thud: at('S5', 13), one: at('S5', 14), spin: 64.85, clear: 65.06,
  // S6
  jump: at('S6', 7), inside: at('S6', 8), learned: at('S6', 9),
  // S7 cuts
  brick: at('S7', 0), glass: at('S7', 8), neon: at('S7', 16), page: at('S7', 24), jam: at('S8', 0),
  // S8
  drawer: 88.6, dark: 90.2, hush: [90.75, 92.5],
  // S9
  ember: at('S9', 0), dots: [95, 2287 / 24, 2294 / 24], pull: at('S9', 4), wide26: at('S9', 6), flash: at('S9', 10), hold26: at('S9', 12),
  // S10
  land: at('S10', 0), reveal: at('S10', 1), blank: at('S10', 6), title: at('S10', 12), fine: at('S10', 13.5),
};

// ---- the ledger: what the strip's date and balance cells say ----
export const LEDGER = [
  { t: at('S0', 16), date: '1963.02.01', bal: '' },
  { t: at('S2', .5), date: '1970.05.05', bal: '1,240원' },
  { t: at('S3', .5), date: '1988.03.25', bal: '312,400원' },
  { t: at('S4', .5), date: '1995.10.07', bal: '31,240,000원' },
  { t: at('S5', .5), date: '2001.11.01', bal: '' },
  { t: at('S6', .5), date: '2003.09.01', bal: '' },
  { t: at('S7', .5), date: '2008.09.29', bal: '' },
  { t: at('S7', 8), date: '2019', bal: '' },
  { t: at('S7', 16), date: '2022.03', bal: '' },
];
