// 서명하시겠습니까 (comic history cut) · shorthand for chapter files
export const pup = (who, at, t0, o = {}) => ({ k: 'pup', who, at, t0, ...o });
export const bub = (text, t0, x, y, o = {}) => ({ k: 'bub', text: Array.isArray(text) ? text : [text], t0, x, y, ...o });
export const slip = (text, t0, x, y, o = {}) => ({ k: 'slip', text, t0, x, y, ...o });
export const card = (text, t0, x, y, o = {}) => ({ k: 'card', text, t0, x, y, ...o });
export const tag = (big, line, t0, o = {}) => ({ k: 'tag', big, line, t0, ...o });
export const stamp = (text, t0, x, y, o = {}) => ({ k: 'stamp', text, t0, x, y, ...o });
export const pin = (t0, x, y, o = {}) => ({ k: 'pin', t0, x, y, ...o });
export const prop = (name, t0, x, y, o = {}) => ({ k: 'prop', name, t0, x, y, ...o });
export const doc = (t0, x, y, o = {}) => ({ k: 'doc', t0, x, y, ...o });
export const txt = (text, t0, x, y, o = {}) => ({ k: 'text', text, t0, x, y, ...o });
export const fn = (t0, draw, o = {}) => ({ k: 'fn', t0, draw, ...o });
export const stack = (t0, x, y, n, o = {}) => ({ k: 'stack', t0, x, y, n, ...o });
// map positions (the printed continent): region centres to stand puppets and pins on
export const SPOT = {
  '응보 고원': [610, 520], '억제 반도': [850, 720], '비용 평야': [420, 720], '여론 평원': [380, 360], '유족 골짜기': [800, 320],
  '오판 해안': [1110, 520], '무효 곶': [1230, 770], '추세 반도': [1600, 330], '등식 고개': [1330, 280], '교화 들판': [1580, 650], '존엄 산맥': [1370, 520],
  '격리 섬': [205, 165], '대안 섬': [975, 860], strait: [980, 520],
};
