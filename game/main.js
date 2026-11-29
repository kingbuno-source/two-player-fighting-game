/* Rooftop Rumble — main: the game loop, rounds, HUD, hit sparks and
   screen shake. Two fighters, best of three rounds, 60-second timer. */

var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');

var ROUND_SECONDS = 60;
var ROUNDS_TO_WIN = 2;
var INTRO_FRAMES = 70;
var FIGHT_FRAMES = 25;
var ROUND_END_FRAMES = 150;

var phase = 'title';
var phaseT = 0;
var round = 1;
var timerFrames = ROUND_SECONDS * 60;
var frame = 0;
var hitstop = 0;
var shake = 0;
var sparks = [];
var lastHitAt = -1;
var roundWinner = null;
var matchWinner = null;

var p1 = makeFighter({ name: 'KOLA', color: '#c81e2b', dark: '#7a1020', skin: '#6b4226', accent: '#ffb347', startX: 420, facing: 1 });
var p2 = makeFighter({ name: 'ZARA', color: '#0a8f80', dark: '#065049', skin: '#8a5a3b', accent: '#5ff2dd', startX: 860, facing: -1 });

/** This frame's controls for player 1. */
function p1Input() {
  return {
    left: Input.isDown('KeyA'),
    right: Input.isDown('KeyD'),
    jump: Input.wasPressed('KeyW'),
    block: Input.isDown('KeyS'),
    jab: Input.wasPressed('KeyF'),
    heavy: Input.wasPressed('KeyG')
  };
}

/** This frame's controls for player 2. */
function p2Input() {
  return {
    left: Input.isDown('ArrowLeft'),
    right: Input.isDown('ArrowRight'),
    jump: Input.wasPressed('ArrowUp'),
    block: Input.isDown('ArrowDown'),
    jab: Input.wasPressed('Comma'),
    heavy: Input.wasPressed('Period')
  };
}

/** A burst of hit sparks at a contact point. */
function spawnHitSparks(x, y, color, count) {
  var i, a, speed;
  for (i = 0; i < count; i++) {
    a = Math.random() * Math.PI * 2;
    speed = 2 + Math.random() * 6;
    sparks.push({
      x: x, y: y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 1,
      life: 14 + Math.floor(Math.random() * 10),
      color: color,
      size: 2 + Math.random() * 3
    });
  }
}

/** Turn a fighter's hit event into sparks, freeze, shake and sound. */
function resolveHitEvent(f) {
  if (!f.hitEvent) return;
  var ev = f.hitEvent;
  f.hitEvent = null;
  lastHitAt = frame;
  if (ev.result === 'blocked') {
    spawnHitSparks(ev.x, ev.y, '#7fd4ff', 8);
    hitstop = 2;
    Sfx.playBlock();
    return;
  }
  spawnHitSparks(ev.x, ev.y, '#ffe66d', ev.move === 'heavy' ? 16 : 10);
  hitstop = ev.move === 'heavy' ? HEAVY_MOVE.hitstop : JAB_MOVE.hitstop;
  shake = Math.max(shake, ev.move === 'heavy' ? 7 : 3);
  if (ev.move === 'heavy') Sfx.playHeavyHit();
  else Sfx.playJabHit();
  if (ev.ko) {
    Sfx.playKnockout();
    shake = 14;
  }
}

/** Keep the fighters from standing inside each other or leaving the roof. */
function separateFighters() {
  var minDist = 68;
  var dx = p2.x - p1.x;
  var overlap = minDist - Math.abs(dx);
  if (overlap > 0) {
    var push = overlap / 2;
    var dir = dx >= 0 ? 1 : -1;
    p1.x -= dir * push;
    p2.x += dir * push;
  }
  // Keep both fighters clear of the stalls at either end of the roof.
  p1.x = Math.max(180, Math.min(1100, p1.x));
  p2.x = Math.max(180, Math.min(1100, p2.x));
}

/** A fresh match: wins and health reset, round one begins. */
function startMatch() {
  p1.wins = 0;
  p2.wins = 0;
  round = 1;
  startRound();
}

/** A fresh round: fighters back to their corners, full health, timer set. */
function startRound() {
  p1.x = 420;
  p2.x = 860;
  p1.y = GROUND_Y;
  p2.y = GROUND_Y;
  p1.vx = 0;
  p2.vx = 0;
  p1.vy = 0;
  p2.vy = 0;
  p1.hp = 100;
  p2.hp = 100;
  p1.state = 'idle';
  p2.state = 'idle';
  p1.stateT = 0;
  p2.stateT = 0;
  p1.facing = 1;
  p2.facing = -1;
  timerFrames = ROUND_SECONDS * 60;
  roundWinner = null;
  phase = 'intro';
  phaseT = 0;
}

/** End a round: name the winner and, after the banner, start the next one. */
function endRound(winner, reason) {
  roundWinner = { fighter: winner, reason: reason };
  winner.wins++;
  phase = 'roundEnd';
  phaseT = 0;
}

/** One logic frame while the fight is live. */
function updateFight() {
  if (hitstop > 0) {
    hitstop--;
  } else {
    updateFighter(p1, p2, p1Input());
    updateFighter(p2, p1, p2Input());
    resolveHitEvent(p1);
    resolveHitEvent(p2);
    separateFighters();
    timerFrames--;
  }
  if (p1.state === 'ko') endRound(p2, 'K.O.');
  else if (p2.state === 'ko') endRound(p1, 'K.O.');
  else if (timerFrames <= 0) {
    if (p1.hp === p2.hp) {
      startRound();
    } else if (p1.hp > p2.hp) {
      p2.hp = 0;
      p2.state = 'ko';
      p2.stateT = 0;
      endRound(p1, 'TIME UP');
    } else {
      p1.hp = 0;
      p1.state = 'ko';
      p1.stateT = 0;
      endRound(p2, 'TIME UP');
    }
  }
}

/** The phase machine, advanced once per frame. */
function updateGame() {
  frame++;
  if (shake > 0) shake *= 0.88;
  updateSparks();
  if (phase === 'intro') {
    phaseT++;
    if (phaseT === INTRO_FRAMES) Sfx.playBell();
    if (phaseT >= INTRO_FRAMES + FIGHT_FRAMES) {
      phase = 'fight';
      phaseT = 0;
    }
  } else if (phase === 'fight') {
    updateFight();
  } else if (phase === 'roundEnd') {
    phaseT++;
    if (phaseT >= ROUND_END_FRAMES) {
      if (roundWinner.fighter.wins >= ROUNDS_TO_WIN) {
        matchWinner = roundWinner.fighter;
        phase = 'matchEnd';
        showEndOverlay(matchWinner);
      } else {
        round++;
        startRound();
      }
    }
  }
}

/** Sparks fly and fade. */
function updateSparks() {
  var i;
  for (i = sparks.length - 1; i >= 0; i--) {
    var s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.25;
    s.life--;
    if (s.life <= 0) sparks.splice(i, 1);
  }
}

/** One health bar: P1 drains from the right, P2 from the left. */
function drawHealthBar(x, y, w, h, hp, color, flip) {
  ctx.fillStyle = '#1a1a26';
  ctx.fillRect(x, y, w, h);
  var fillW = Math.max(0, (w * hp) / 100);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  ctx.strokeStyle = '#f2ead8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = hp <= 25 ? '#ff5a4e' : '#f2ead8';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
}

/** Round pips: filled circles for rounds won. */
function drawRoundPips(x, y, wins, color) {
  var i;
  for (i = 0; i < ROUNDS_TO_WIN; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : '#33334a';
    ctx.fill();
    ctx.strokeStyle = '#f2ead8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** The HUD: names, health bars, round pips and the timer. */
function drawHud() {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(p1.name, 44, 22);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, 1236, 22);
  drawHealthBar(40, 30, 480, 26, p1.hp, '#d93838', false);
  drawHealthBar(760, 30, 480, 26, p2.hp, '#17b8a6', true);
  drawRoundPips(48, 74, p1.wins, '#d93838');
  drawRoundPips(1232 - 22, 74, p2.wins, '#17b8a6');
  var seconds = Math.max(0, Math.ceil(timerFrames / 60));
  ctx.fillStyle = '#14101a';
  ctx.beginPath();
  ctx.arc(640, 44, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8b23a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = seconds <= 10 ? '#ff5a4e' : '#f2ead8';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(seconds), 640, 54);
}

/** Big center text with a shadow, for round and KO banners. */
function drawBanner(text, y, size, color) {
  ctx.font = 'bold ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.fillText(text, 640, y);
  ctx.shadowBlur = 0;
}

/** The round intro, KO and winner banners for the current phase. */
function drawPhaseBanner() {
  if (phase === 'intro') {
    if (phaseT < INTRO_FRAMES) {
      drawBanner('ROUND ' + round, 300, 72, '#f2ead8');
    } else {
      var pop = 1 + 0.25 * Math.sin((phaseT - INTRO_FRAMES) * 0.35);
      ctx.save();
      ctx.translate(640, 300);
      ctx.scale(pop, pop);
      ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8b23a';
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 14;
      ctx.fillText('FIGHT!', 0, 0);
      ctx.restore();
    }
  } else if (phase === 'roundEnd' && roundWinner) {
    var scale = phaseT < 12 ? 1 + (12 - phaseT) * 0.06 : 1;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5a4e';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 16;
    ctx.fillText(roundWinner.reason === 'K.O.' ? 'K.O.!' : 'TIME UP!', 0, 0);
    ctx.restore();
    drawBanner(roundWinner.fighter.name + ' TAKES THE ROUND', 360, 34, '#f2ead8');
  }
}

/** Draw every spark as a short bright streak. */
function drawSparks() {
  var i, s;
  for (i = 0; i < sparks.length; i++) {
    s = sparks[i];
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.lineCap = 'round';
    ctx.globalAlpha = Math.max(0, s.life / 20);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 1.6, s.y - s.vy * 1.6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** One rendered frame. */
function renderGame() {
  ctx.save();
  if (shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawStage(ctx, frame * 16);
  drawFighter(ctx, p2, frame * 16);
  drawFighter(ctx, p1, frame * 16);
  drawSparks();
  ctx.restore();
  drawHud();
  drawPhaseBanner();
}

/** The frame loop: fixed 60 Hz logic, render every animation frame. */
function gameLoop() {
  updateGame();
  renderGame();
  window.__fight = {
    phase: phase,
    round: round,
    timerSeconds: Math.max(0, Math.ceil(timerFrames / 60)),
    p1: { hp: p1.hp, state: p1.state, x: Math.round(p1.x), wins: p1.wins },
    p2: { hp: p2.hp, state: p2.state, x: Math.round(p2.x), wins: p2.wins },
    lastHitAt: lastHitAt,
    frame: frame
  };
  requestAnimationFrame(gameLoop);
}

/** The start overlay: hidden while a match runs. */
function hideStartOverlay() {
  document.getElementById('start-overlay').classList.add('hidden');
}

function showStartOverlay() {
  document.getElementById('start-overlay').classList.remove('hidden');
}

/** The end overlay: the winner's name on the start card, button to play again. */
function showEndOverlay(winner) {
  var overlay = document.getElementById('start-overlay');
  overlay.querySelector('h1').textContent = winner.name + ' WINS!';
  overlay.querySelector('.tag').textContent = 'Best of three rounds — ' + winner.name + ' takes the rooftop.';
  document.getElementById('start-btn').textContent = 'PLAY AGAIN';
  showStartOverlay();
}

/** Start (or restart) from the button, Enter or a play-again tap. */
function onStartPressed() {
  Sfx.ensure();
  hideStartOverlay();
  startMatch();
}

/** Wire the start button and the keyboard hooks, then run. */
function initGame() {
  document.getElementById('start-btn').addEventListener('click', onStartPressed);
  window.RR = {
    onStartKey: function () {
      if (phase === 'title' || phase === 'matchEnd') onStartPressed();
    },
    onRestartKey: function () {
      if (phase === 'matchEnd') onStartPressed();
    }
  };
  initInput();
  renderGame();
  requestAnimationFrame(gameLoop);
}

initGame();
