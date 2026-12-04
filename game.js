'use strict';
const Game = (() => {
  const directions = ['Left', 'Right', 'Up', 'Down'];

  function spawn(board, count) {
    const free = board.flatMap((value, i) => value ? [] : [i]);
    const added = [];
    while (count-- > 0 && free.length) {
      const [i] = free.splice(Math.floor(Math.random() * free.length), 1);
      board[i] = Math.random() < 0.75 ? 2 : 4;
      added.push(i);
    }
    return added;
  }

  function start() {
    const board = Array(16).fill(0);
    spawn(board, 3);
    return {board, score: 0};
  }

  function index(direction, line, pos) {
    if (direction === 'Right' || direction === 'Down') pos = 3 - pos;
    return direction === 'Left' || direction === 'Right' ? line * 4 + pos : pos * 4 + line;
  }

  function slide(board, direction) {
    const next = Array(16).fill(0);
    const paths = [];
    let points = 0;
    for (let line = 0; line < 4; line++) {
      const stack = [];
      for (let pos = 0; pos < 4; pos++) {
        const from = index(direction, line, pos);
        if (!board[from]) continue;
        const tile = {value: board[from], sources: [from]};
        // По условию результат слияния может участвовать в следующем слиянии.
        while (stack.length && stack.at(-1).value === tile.value) {
          tile.sources.push(...stack.pop().sources);
          tile.value *= 2;
          points += tile.value;
        }
        stack.push(tile);
      }
      stack.forEach(({value, sources}, pos) => {
        const to = index(direction, line, pos);
        next[to] = value;
        paths.push({to, sources});
      });
    }
    return {board: next, points, paths, changed: next.some((v,i) => v !== board[i])};
  }

  function over(board) {
    return board.every((v,i) => v && (i % 4 === 3 || v !== board[i+1]) && v !== board[i+4]);
  }

  function move(state, direction) {
    if (!directions.includes(direction)) return null;
    const result = slide(state.board, direction);
    if (!result.changed) return null;
    const added = spawn(result.board, Math.random() < 0.8 ? 1 : 2);
    return {...result, added, score: state.score + result.points};
  }
  return {start, slide, move, over, directions};
})();
if (typeof module !== 'undefined') module.exports = Game;
