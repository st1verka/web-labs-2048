const {test} = require('node:test');
const assert = require('node:assert/strict');
const Game = require('./game.js');

for (const [input,expected,points] of [
  [[4,4,0,0],[8,0,0,0],8],
  [[2,2,2,2],[8,0,0,0],16],
  [[4,4,4,4],[16,0,0,0],32],
  [[16,16,2,2],[32,4,0,0],36],
  [[2,0,2,4],[8,0,0,0],12]
]) {
  test(input.join(' ') + ' во всех направлениях', () => {
    for (const indices of [[0,1,2,3],[3,2,1,0],[0,4,8,12],[12,8,4,0]]) {
      const direction = {0:indices[1]===1?'Left':'Up',3:'Right',12:'Down'}[indices[0]];
      const board = Array(16).fill(0);
      indices.forEach((i,k) => board[i] = input[k]);
      const result = Game.slide(board,direction);
      assert.deepEqual(indices.map(i => result.board[i]),expected);
      assert.equal(result.points,points);
    }
  });
}
test('Окончание партии и доступные ходы', () => {
  const full = [2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2];
  assert.ok(Game.over(full));
  for (const v of [4,0]) assert.ok(!Game.over([v,...full.slice(1)]));
  assert.ok(!Game.over([2048,...Array(15).fill(0)]));
});
test('Ход без изменений не создаёт плитки', () => {
  assert.equal(Game.move({score:0,board:[2,...Array(15).fill(0)]},'Left'),null);
});
test('Старт, случайные плитки, счёт и сохранность предыдущего поля', () => {
  for (let i=0;i<100;i++) {
    const state = Game.start();
    assert.equal(state.board.filter(Boolean).length,3);
    assert.ok(state.board.every(v=>[0,2,4].includes(v)));
    const board = [2,2,2,2,...Array(12).fill(0)];
    const result = Game.move({score:20,board},'Left');
    assert.equal(result.score,36);
    assert.equal(result.board[0],8);
    assert.equal(board[0],2);
    assert.ok([1,2].includes(result.added.length));
    assert.ok(result.added.every(p=>p!==0 && [2,4].includes(result.board[p])));
  }
});
