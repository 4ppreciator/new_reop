// Subtitle text as shown (digits instead of spelled-out numbers) and how long each stays.
export const SUBS = {
  a1: '안내를 시작합니다. 목적지, 세종.', a2: '어? 저요?', a3: '출발!', a4: '경로를 이탈했습니다.', a5: '아직 출발도 안 했는데?',
  c1: '한국은행! 너 세종 가!', c2: '저 공공기관도 아니고요!', c3: '법에도 본점은 서울이고요!', c4: '집 고친 지도 3년 됐는데요!', c5: '그럼 법을 바꾸면 되지!', c6: '언제요?', c7: '3! 2! 1!', c8: '과속 단속 구간입니다.',
  d1: '이사 한 번 가지고 왜 난리냐고요?', d2: '경제가 자동차라면, 정치는 액셀을 좋아합니다.\n선거 앞에선 더요.', d3: '돈 풉니다! 꽉 잡으세요!', d4: '처음엔 신나죠. 그러다 물가가 끓습니다.', d5: '이번엔 진짜, 물가 잡겠습니다!', d6: '안 믿어요.', d7: '그래서 조수석에 브레이크를 하나 더 답니다.\n도로연수 차처럼요.', d8: '표가 필요 없는 깐깐한 강사.\n그게 독립된 중앙은행입니다.', d9: '16개 나라를 비교해 보니,\n독립적일수록 물가가 낮았고요.',
  e1: '한국은행은 1950년에 태어났는데요.', e2: '의장 자리엔, 재무부 장관이 앉아 있었죠.', e3: '그래서 별명이, 「재무부 남대문 출장소」.', e4: '제자리를 찾은 건, 외환위기를 겪은 1997년입니다.',
  f1: '그냥 제가 바다 보면서 일하고 싶으면요?', f2: '문제없습니다.', f3: '산골에서 백숙 먹으면서는요?', f4: '맛있겠습니다. 문제없습니다.',
  g1: '그럼 정부가 시켜서, 세종 가는 건요?', g2: '문제 있습니다.', g3: '아니, 똑같은 이사잖아!', g4: '어디로 가느냐보다, 누가 정하느냐가 중요하니까요.',
  h1: '이삿짐을 검사하겠습니다. 책상, 서류, 동전.', h2: '잠깐. 브레이크가 실려 있습니다.', h3: '지금, 독립성이 실려 나가는 중입니다.',
  i1: '바깥에선 이렇게 보겠죠.', i2: '시키면 가는 은행이네?', i3: '그럼 금리도, 시키면 내리겠네?', i4: '돈 뺄까?',
  j1: 'OECD 38개 나라 중 36곳은 수도에,\n2곳은 금융 중심지에 있습니다.', j2: '균형발전 하자고 중앙은행을 옮긴 나라는, 0.', j3: '이사 비용은, 1조 원입니다.',
  k1: '다 왔다, 세종!', k2: '잠깐만요!', k3: '경로를 다시 탐색합니다.', k4: '지방 살리기, 저도 찬성이에요.', k5: '근데 갈 때 가더라도, 제가 정할게요.', k6: '목적지 부근입니다. 안내를 종료합니다.',
};
// Every subtitle is one line. A longer sentence is split at \n and the second half waits for its own first word.
// Each cue appears just before the voice and stays 0.6 s after it (at least 1.6 s in all), unless the next one cuts in.
import { word } from './timeline.js';
export function hold(S) {
  const a = []; for (const l of Object.values(S.L).sort((x, y) => x.t - y.t)) { const p = SUBS[l.id].split('\n'); p.forEach((text, i) => a.push({ id: l.id, who: l.who, text, t: i ? cutAt(S, l, p, i) : l.t, e: l.e })); }
  return a.map((c, i) => { const s = Math.max(0, c.t - .08), nx = a[i + 1] ? a[i + 1].t - .08 : S.len; return { id: c.id, who: c.who, text: c.text, a: s, b: Math.min(nx, Math.max((a[i + 1]?.id === c.id ? nx : c.e) + .6, s + 1.6)) }; });
}
const SPLIT = { d2: '선거', d7: '도로연수', d8: '그게', d9: '독립적', j1: '둘은' }, cutAt = (S, l, p, i) => word(S, l.id, SPLIT[l.id]);
export const cue = (S, t) => { S._h ??= hold(S); return S._h.find(c => t >= c.a - 1e-6 && t < c.b - 1e-6) || null; };
