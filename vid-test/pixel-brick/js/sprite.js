// 감이: an original 20×16 dot character, a sweet persimmon with its calyx for a hat. One letter = one dot = one brick.
export const PAL = { O: '#ea6d06', L: '#ffa62e', D: '#c44a04', G: '#2f8a45', g: '#74b43a', B: '#6a4327', K: '#1b2730', W: '#f6f5f0', R: '#ef6f78', N: '#1f4fa3', n: '#5fa8e0' };
export const BODY = [
  '.........BB.........',
  '.....GG..BB..GG.....',
  '....GGGgGGGGgGGG....',
  '...GGgGGGggGGGgGG...',
  '...OGGOOGGGGOOGGO...',
  '..OLLGOOOGGOOOGOOO..',
  '..OLOOOOOOOOOOOOOO..',
  '..OOOWKOOOOOOWKOOD..',
  '..OOOKKOOOOOOKKOOD..',
  '..OORROOKOOKOORROD..',
  '..OOOOOOOKKOOOOODD..',
  '...OOOOOOOOOOOODD...',
  '....DOOOOOOOODDD....',
  '......DDDDDDDD......',
  '.....NN......NN.....',
  '....NNn......nNN....'];
export const COLS = 20, ROWS = BODY.length;
// arms: four bricks each, [column, row] hanging down and flung up; the hand is white
export const ARM = { down: [[1, 7], [1, 8], [1, 9], [1, 10]], up: [[1, 7], [0, 7], [0, 6], [0, 5]], out: [[1, 7], [0, 7], [0, 8], [0, 9]] }, ARMC = ['O', 'O', 'O', 'W'];
export const cells = [];
BODY.forEach((s, r) => [...s].forEach((k, c) => { if (k !== '.') cells.push({ c, r, k, part: 'body' }); }));
for (const side of [0, 1]) ARMC.forEach((k, i) => { const [c, r] = ARM.down[i]; cells.push({ c: side ? COLS - 1 - c : c, r, k, part: 'arm', side, i }); });
// the right eye goes in last: three dark dots, then the white one
const LAST = ['14,7', '13,8', '14,8', '13,7'];
cells.forEach(q => { q.last = LAST.indexOf(q.c + ',' + q.r); });
