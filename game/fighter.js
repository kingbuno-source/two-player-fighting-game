/* Rooftop Rumble — fighter: one fighter's body, moves and drawing.
   Kola is the broad crimson brawler, Zara the slim teal striker. Both are
   drawn from simple shapes every frame, so no image files are needed. */

var WALK_SPEED = 3.4;
var FIGHTER_GRAVITY = 0.7;
var JUMP_SPEED = -13.5;
var HIT_STUN_FRAMES = 13;
var BLOCK_CHIP_DAMAGE = 1;

var JAB_MOVE = { startup: 5, active: 4, recovery: 8, range: 82, damage: 6, knockback: 3.2, hitstop: 4 };
var HEAVY_MOVE = { startup: 12, active: 5, recovery: 18, range: 104, damage: 12, knockback: 8, hitstop: 7 };

/** A fresh fighter standing at startX, facing the other fighter. */
function makeFighter(cfg) {
  return {
    name: cfg.name,
    color: cfg.color,
    dark: cfg.dark,
    skin: cfg.skin,
    accent: cfg.accent,
    x: cfg.startX,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: cfg.facing,
    hp: 100,
    wins: 0,
    state: 'idle',
    stateT: 0,
    onGround: true,
    walkPhase: 0,
    swingHit: false,
    flash: 0
  };
}

/** How far a punch has extended, 0 to 1, across its startup/active/recovery. */
function fighterMoveExtension(f, move) {
  var total = move.startup + move.active + move.recovery;
  var t = f.stateT;
  if (t < move.startup) return t / move.startup;
  if (t < move.startup + move.active) return 1;
  if (t < total) return 1 - (t - move.startup - move.active) / move.recovery;
  return 0;
}

/** True when the fighter is holding a block that faces the attacker. */
function fighterIsBlocking(def, att) {
  if (def.state !== 'block') return false;
  return def.facing === (att.x > def.x ? 1 : -1);
}

/** The contact point between attacker and defender, for sparks. */
function fighterContactPoint(att, def) {
  return { x: (att.x + def.x) / 2, y: GROUND_Y - 118 };
}

/**
 * One swing's hit test, run once during the move's active frames.
 * Returns 'hit', 'blocked' or 'miss'. Main.js turns a hit into sparks,
 * hitstop, shake and sound; this file only changes the fighters.
 */
function tryFighterHit(att, def, move) {
  if (att.swingHit) return 'miss';
  var dist = Math.abs(att.x - def.x);
  var vertical = Math.abs(att.y - def.y);
  if (dist > move.range + 30 || vertical > 110) return 'miss';
  att.swingHit = true;
  var dir = att.x < def.x ? 1 : -1;
  if (fighterIsBlocking(def, att)) {
    def.hp = Math.max(0, def.hp - BLOCK_CHIP_DAMAGE);
    def.vx = dir * 2;
    return 'blocked';
  }
  def.hp = Math.max(0, def.hp - move.damage);
  def.state = 'hit';
  def.stateT = 0;
  def.vx = dir * move.knockback;
  def.flash = 4;
  if (def.hp <= 0) {
    def.state = 'ko';
    def.stateT = 0;
    def.vy = -6;
  }
  return 'hit';
}

/** Start a jab or heavy swing from idle or walk. */
function fighterStartMove(f, move, name) {
  f.state = name;
  f.stateT = 0;
  f.swingHit = false;
  f.vx = 0;
}

/** One logic frame (60 per second) for a fighter. */
function updateFighter(f, foe, input) {
  if (f.flash > 0) f.flash--;
  if (f.state === 'ko') {
    f.vy += FIGHTER_GRAVITY;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
    }
    return;
  }
  if (f.state === 'hit') {
    f.stateT++;
    f.x += f.vx;
    f.vx *= 0.86;
    if (f.stateT >= HIT_STUN_FRAMES && f.hp > 0) {
      f.state = 'idle';
      f.stateT = 0;
    }
    applyFighterGravity(f);
    return;
  }
  if (f.state === 'jab' || f.state === 'heavy') {
    var move = f.state === 'jab' ? JAB_MOVE : HEAVY_MOVE;
    var total = move.startup + move.active + move.recovery;
    f.stateT++;
    if (f.stateT >= move.startup && f.stateT < move.startup + move.active) {
      var result = tryFighterHit(f, foe, move);
      if (result !== 'miss') {
        var point = fighterContactPoint(f, foe);
        f.hitEvent = { result: result, move: f.state, x: point.x, y: point.y, ko: foe.state === 'ko' };
      }
    }
    if (f.stateT >= total) {
      f.state = 'idle';
      f.stateT = 0;
    }
    applyFighterGravity(f);
    return;
  }
  if (f.state === 'block') {
    if (!input.block || !f.onGround) {
      f.state = 'idle';
      f.stateT = 0;
    }
    applyFighterGravity(f);
    return;
  }
  if (f.state === 'jump') {
    if (input.left) f.vx = -WALK_SPEED * 0.7;
    else if (input.right) f.vx = WALK_SPEED * 0.7;
    else f.vx *= 0.9;
    f.x += f.vx;
    applyFighterGravity(f);
    return;
  }
  /* Idle or walk: full control. */
  f.facing = foe.x >= f.x ? 1 : -1;
  if (input.block && f.onGround) {
    f.state = 'block';
    f.stateT = 0;
    f.vx = 0;
  } else if (input.jab) {
    fighterStartMove(f, JAB_MOVE, 'jab');
  } else if (input.heavy) {
    fighterStartMove(f, HEAVY_MOVE, 'heavy');
  } else if (input.jump && f.onGround) {
    f.vy = JUMP_SPEED;
    f.onGround = false;
    f.state = 'jump';
    f.stateT = 0;
    Sfx.playJump();
  } else if (input.left || input.right) {
    var dir = input.left ? -1 : 1;
    f.vx = dir * WALK_SPEED;
    f.x += f.vx;
    f.state = 'walk';
    f.walkPhase += 0.35;
  } else {
    f.vx = 0;
    f.state = 'idle';
  }
  f.stateT++;
  applyFighterGravity(f);
}

/** Gravity and the floor; landing ends a jump. */
function applyFighterGravity(f) {
  f.vy += FIGHTER_GRAVITY;
  f.y += f.vy;
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    if (!f.onGround) {
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
  } else {
    f.onGround = false;
  }
}

/** One limb: a thick round-capped line. */
function drawFighterLimb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** The head: skin circle, headband and two fluttering ties. */
function drawFighterHead(ctx, f, headX, headY, t) {
  ctx.fillStyle = f.skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.accent;
  ctx.fillRect(headX - 15, headY - 8, 30, 6);
  var flutter = Math.sin(t * 0.01 + f.x) * 4;
  ctx.strokeStyle = f.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(headX - f.facing * 14, headY - 5);
  ctx.lineTo(headX - f.facing * 30, headY + 2 + flutter);
  ctx.moveTo(headX - f.facing * 14, headY - 1);
  ctx.lineTo(headX - f.facing * 26, headY + 10 - flutter);
  ctx.stroke();
}

/** The whole fighter, posed by state. */
function drawFighter(ctx, f, t) {
  var forward = f.facing;
  var flashing = f.flash > 0;
  var body = flashing ? '#ffffff' : f.color;
  var limbs = flashing ? '#ffffff' : f.dark;
  var hipY = f.y - 74;
  var shoulderY = f.y - 122;
  var headY = f.y - 146;
  var lean = 0;

  if (f.state === 'ko') {
    drawKnockedOutFighter(ctx, f, t);
    return;
  }
  if (f.state === 'hit') lean = -0.28 * forward;
  if (f.state === 'heavy' && f.stateT < HEAVY_MOVE.startup) lean = -0.18 * forward;
  if (f.state === 'heavy' && f.stateT >= HEAVY_MOVE.startup) lean = 0.22 * forward;

  var bob = f.state === 'idle' ? Math.sin(t * 0.004 + f.x) * 2 : 0;
  var shoulderX = f.x + lean * 26;
  var hipX = f.x + lean * 8;

  /* Legs. */
  var swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  if (f.state === 'jump') {
    drawFighterLimb(ctx, hipX - 8, hipY, f.x - 16, f.y - 26, 13, limbs);
    drawFighterLimb(ctx, hipX + 8, hipY, f.x + 18, f.y - 18, 13, limbs);
  } else {
    drawFighterLimb(ctx, hipX - 8, hipY, f.x - 14 + swing, f.y, 13, limbs);
    drawFighterLimb(ctx, hipX + 8, hipY, f.x + 16 - swing, f.y, 13, limbs);
  }

  /* Torso: a tapered shape from hips to shoulders. */
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(hipX - 17, hipY + 4);
  ctx.lineTo(shoulderX - 21, shoulderY + bob);
  ctx.lineTo(shoulderX + 21, shoulderY + bob);
  ctx.lineTo(hipX + 17, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = f.accent;
  ctx.fillRect(shoulderX - 21, shoulderY + bob + 2, 42, 5);

  /* Arms, posed by state. */
  var fistX, fistY, backX, backY;
  if (f.state === 'jab' || f.state === 'heavy') {
    var move = f.state === 'jab' ? JAB_MOVE : HEAVY_MOVE;
    var ext = fighterMoveExtension(f, move);
    var reach = 30 + ext * (f.state === 'jab' ? 52 : 72);
    fistX = shoulderX + forward * reach;
    fistY = shoulderY + bob + 8;
    backX = shoulderX + forward * 12;
    backY = shoulderY + bob + 26;
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 4, fistX, fistY, 12, limbs);
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 10, backX, backY, 11, limbs);
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(fistX, fistY, f.state === 'heavy' ? 11 : 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block') {
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 4, shoulderX + forward * 28, shoulderY + bob - 2, 12, limbs);
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 10, shoulderX + forward * 26, shoulderY + bob + 24, 11, limbs);
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(shoulderX + forward * 28, shoulderY + bob - 2, 8, 0, Math.PI * 2);
    ctx.arc(shoulderX + forward * 26, shoulderY + bob + 24, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'hit') {
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 4, shoulderX - forward * 20, shoulderY + bob - 22, 11, limbs);
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 10, shoulderX + forward * 8, shoulderY + bob - 18, 11, limbs);
  } else {
    var guardBob = Math.sin(t * 0.005 + f.x) * 2;
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 4, shoulderX + forward * 26, shoulderY + bob + 16 + guardBob, 12, limbs);
    drawFighterLimb(ctx, shoulderX, shoulderY + bob + 10, shoulderX + forward * 10, shoulderY + bob + 28, 11, limbs);
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(shoulderX + forward * 26, shoulderY + bob + 16 + guardBob, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFighterHead(ctx, f, shoulderX + lean * 14, headY + bob, t);
}

/** A knocked-out fighter lying on the rooftop, stars circling the head. */
function drawKnockedOutFighter(ctx, f, t) {
  var dir = f.facing;
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.moveTo(f.x - 78, f.y - 10);
  ctx.lineTo(f.x + 8, f.y - 22);
  ctx.lineTo(f.x + 14, f.y - 2);
  ctx.lineTo(f.x - 70, f.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = f.skin;
  ctx.beginPath();
  ctx.arc(f.x + 24, f.y - 14, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.accent;
  ctx.fillRect(f.x + 12, f.y - 22, 24, 5);
  drawFighterLimb(ctx, f.x - 70, f.y - 6, f.x - 96, f.y - 2, 12, f.dark);
  drawFighterLimb(ctx, f.x - 66, f.y + 2, f.x - 92, f.y + 8, 12, f.dark);
  var i, a;
  for (i = 0; i < 3; i++) {
    a = t * 0.006 + i * 2.1;
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.arc(f.x + 24 + Math.cos(a) * 26, f.y - 34 + Math.sin(a) * 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  void dir;
}
