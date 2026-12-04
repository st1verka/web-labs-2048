'use strict';
const $ = selector => document.querySelector(selector);
const key = 'lab2048.v1';
const popup = $('#popup');
let data;
try {
  data = JSON.parse(localStorage.getItem(key));
} catch { $('#warning').hidden = false; }
if (!Array.isArray(data?.state?.board) || data.state.board.length !== 16) {
  data = {state: Game.start(), best: 0, records: [], sound: true, saved: false, previous: null};
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch { $('#warning').hidden = false; }
}

const colors = ['#fff5d4','#ffdc60','#ff9978','#88e1bf','#80ccff','#f49bc8','#cfa3ff','#c3ed6a','#ff7968','#5edbdf','#ffb134'];
const tiles = $('#tiles');
for (let i=0; i<16; i++) {
  const cell = document.createElement('div');
  cell.className = 'cell';
  $('#grid').append(cell);
}

function render(move) {
  tiles.replaceChildren();
  data.state.board.forEach((value,i) => {
    if (!value) return;
    const tile = document.createElement('div');
    tile.textContent = value;
    tile.className = 'tile';
    tile.dataset.pos = i;
    tile.style.gridArea = (Math.floor(i/4)+1) + '/' + (i%4+1);
    const power = Math.log2(value);
    tile.style.background = colors[power-1] || 'hsl(' + (power*137.5%360) + ' 85% 73%)';
    if (value >= 100) tile.style.fontSize = 30 / String(value).length * .94 + 'cqw';
    if (move?.added.includes(i)) tile.classList.add('spawn');
    if (move?.paths.some(p => p.to === i && p.sources.length > 1)) tile.classList.add('merge');
    tiles.append(tile);
  });
  for (const [id,num] of [['score',data.state.score],['best',data.best]]) {
    const el = $('#'+id);
    el.textContent = num;
    el.style.fontSize = Math.min(6, 32/String(num).length) + 'cqw';
  }
  $('#undo').disabled = !data.previous || Game.over(data.state.board);
  $('#sound').setAttribute('aria-pressed',data.sound);
}

let audio;
function beep(hz) {
  if (!data.sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  const tone = audio.createOscillator(), volume = audio.createGain();
  tone.connect(volume).connect(audio.destination);
  tone.frequency.value = hz;
  volume.gain.setValueAtTime(.055,audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.13);
  tone.start();
  tone.stop(audio.currentTime+.14);
}

let timer, queued;
function stopMotion() {
  clearTimeout(timer);
  timer = queued = null;
}
function play(direction) {
  if (popup.open || Game.over(data.state.board)) return;
  if (timer) { queued = direction; return; }
  const move = Game.move(data.state,direction);
  if (!move) return;
  data.previous = data.state;
  data.state = {board:move.board, score:move.score};
  data.best = Math.max(data.best,move.score);
  save();
  const cells = $('#grid').children;
  for (const {to,sources} of move.paths) {
    for (const from of sources) {
      const dx = cells[to].offsetLeft - cells[from].offsetLeft;
      const dy = cells[to].offsetTop - cells[from].offsetTop;
      tiles.querySelector('[data-pos="'+from+'"]').style.transform = 'translate('+dx+'px,'+dy+'px)';
    }
  }
  timer = setTimeout(() => {
    const next = queued;
    stopMotion();
    render(move);
    if (Game.over(move.board)) finish();
    else if (next) play(next);
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 140);
  beep(move.points ? 570 : 270);
}

function show(section,title) {
  stopMotion();
  render();
  for (const el of popup.querySelectorAll('section')) el.hidden = el.id !== section;
  $('#title').textContent = title;
  $('#dismiss').hidden = section === 'finish';
  if (!popup.open) popup.showModal();
  popup.scrollTop = 0;
  if (section === 'finish' && !data.saved) $('#name').focus();
  else if (section !== 'finish') $('#dismiss').focus();
  else $('#finish .again').focus();
}
function finish() {
  $('#total').textContent = data.state.score;
  $('form').hidden = data.saved;
  $('#saved').hidden = !data.saved;
  show('finish','Игра окончена');
}
function dismiss() {
  if (Game.over(data.state.board)) finish();
  else popup.close();
}
popup.oncancel = e => { e.preventDefault(); dismiss(); };
$('#dismiss').onclick = dismiss;
$('#help').onclick = () => show('rules','Как играть');
$('#sound').onclick = () => {
  data.sound = !data.sound;
  save();
  $('#sound').setAttribute('aria-pressed',data.sound);
  beep(490);
};
function reset() {
  stopMotion();
  data.state = Game.start();
  data.previous = null;
  data.saved = false;
  popup.close();
  save();
  render();
}
$('#new').onclick = () => data.previous ? show('restart','Новая игра?') : reset();
document.querySelectorAll('.again').forEach(button => button.onclick = reset);
$('#undo').onclick = () => {
  if (!data.previous || Game.over(data.state.board)) return;
  stopMotion();
  data.state = data.previous;
  data.previous = null;
  save();
  render();
};

function leaders() {
  $('tbody').replaceChildren();
  $('#empty').hidden = data.records.length > 0;
  $('table').hidden = !data.records.length;
  for (const item of data.records) {
    const row = $('tbody').insertRow();
    for (const value of [item.name,item.score,item.date]) row.insertCell().textContent = value;
  }
  show('ranking','Рекорды');
}
$('#leaders').onclick = $('#finalLeaders').onclick = leaders;
$('form').onsubmit = event => {
  event.preventDefault();
  const name = $('#name').value.trim();
  if (!name || data.saved) return;
  data.records.push({name,score:data.state.score,date:new Date().toLocaleDateString('ru-RU')});
  data.records.sort((a,b) => b.score-a.score);
  data.records = data.records.slice(0,10);
  data.saved = true;
  save();
  finish();
};

document.addEventListener('keydown', event => {
  if (popup.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
    event.preventDefault();
    play(event.key.slice(5));
  }
});
let touch;
const board = $('#board');
board.onpointerdown = event => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  board.setPointerCapture(event.pointerId);
  touch = event;
};
board.onpointercancel = () => touch = null;
board.onpointerup = event => {
  if (!touch || touch.pointerId !== event.pointerId) return;
  const x = event.clientX-touch.clientX, y = event.clientY-touch.clientY;
  touch = null;
  if (Math.max(Math.abs(x),Math.abs(y)) < 22) return;
  play(Math.abs(x)>Math.abs(y) ? (x>0?'Right':'Left') : (y>0?'Down':'Up'));
};
save();
render();
if (Game.over(data.state.board)) finish();
