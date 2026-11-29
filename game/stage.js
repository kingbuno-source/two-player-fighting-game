/* Rooftop Rumble — stage: a night-market rooftop drawn fresh every frame.
   All art is procedural canvas drawing: no images, no network. */

var GROUND_Y = 620;
var STAGE_LEFT = 90;
var STAGE_RIGHT = 1190;

/** The whole night sky: gradient, moon, stars and the distant skyline. */
function drawNightSky(ctx, t) {
  var sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#0a0a20');
  sky.addColorStop(0.55, '#1a1440');
  sky.addColorStop(1, '#3a2350');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 640);
  drawStars(ctx, t);
  drawMoon(ctx);
  drawSkyline(ctx);
}

/** A deterministic star field: fixed pseudo-random positions, gentle twinkle. */
function drawStars(ctx, t) {
  var i, x, y, tw;
  for (i = 0; i < 90; i++) {
    x = (i * 137.5) % 1280;
    y = (i * 89.3) % 300;
    tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.001 + i));
    ctx.fillStyle = 'rgba(255,255,240,' + (0.25 + 0.55 * tw) + ')';
    ctx.fillRect(x, y, 2, 2);
  }
}

/** A big low moon with a soft halo, upper right. */
function drawMoon(ctx) {
  var glow = ctx.createRadialGradient(1080, 110, 10, 1080, 110, 130);
  glow.addColorStop(0, 'rgba(255,244,200,0.55)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(940, 0, 280, 250);
  ctx.fillStyle = '#ffefb0';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220,200,140,0.7)';
  ctx.beginPath();
  ctx.arc(1062, 96, 10, 0, Math.PI * 2);
  ctx.arc(1096, 128, 7, 0, Math.PI * 2);
  ctx.arc(1072, 132, 5, 0, Math.PI * 2);
  ctx.fill();
}

/** A dark skyline of blocks and aerials, kept dim so it never fights the fighters. */
function drawSkyline(ctx) {
  var i, x = 0, w, h;
  ctx.fillStyle = '#120e26';
  while (x < 1280) {
    w = 60 + ((x * 7) % 70);
    h = 90 + ((x * 13) % 130);
    ctx.fillRect(x, 470 - h, w, h);
    if ((x % 3) === 0) {
      ctx.fillRect(x + w / 2 - 2, 470 - h - 26, 4, 26);
      ctx.fillStyle = '#ff5a4e';
      ctx.fillRect(x + w / 2 - 2, 470 - h - 30, 4, 4);
      ctx.fillStyle = '#120e26';
    }
    x += w + 14;
  }
  ctx.fillStyle = '#0d0a1e';
  ctx.fillRect(0, 440, 1280, 40);
}

/** Two strings of warm market lights sagging across the sky. */
function drawStringLights(ctx, t) {
  drawLightString(ctx, 60, 120, 1220, 90, t, 0);
  drawLightString(ctx, 40, 210, 1240, 190, t, 9);
}

/** One sagging string: a dark cable with glowing bulbs along it. */
function drawLightString(ctx, x0, y0, x1, y1, t, seed) {
  var i, u, x, y, sag, hue;
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (i = 0; i <= 24; i++) {
    u = i / 24;
    x = x0 + (x1 - x0) * u;
    sag = Math.sin(u * Math.PI) * 34;
    y = y0 + (y1 - y0) * u + sag;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (i = 0; i <= 24; i++) {
    u = i / 24;
    x = x0 + (x1 - x0) * u;
    sag = Math.sin(u * Math.PI) * 34;
    y = y0 + (y1 - y0) * u + sag + 6;
    hue = (i + seed) % 3;
    ctx.fillStyle = hue === 0 ? '#ffb347' : hue === 1 ? '#ff6b6b' : '#ffe66d';
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.004 + i * 1.7 + seed);
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Market stalls hugging the left and right edges, with striped awnings. */
function drawMarketStalls(ctx) {
  drawStall(ctx, 18, 470, 150, '#7a2e2e', '#e8b23a');
  drawStall(ctx, 1112, 470, 150, '#1f5e54', '#e8b23a');
}

/** One stall: counter, striped awning and hanging lanterns. */
function drawStall(ctx, x, y, w, body, stripe) {
  var i;
  ctx.fillStyle = body;
  ctx.fillRect(x, y + 60, w, 90);
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(x - 6, y + 52, w + 12, 12);
  for (i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripe : '#f2ead8';
    ctx.fillRect(x + i * (w / 6), y + 18, w / 6, 36);
  }
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(x, y + 18, w, 4);
  ctx.fillStyle = '#ff9d3c';
  ctx.beginPath();
  ctx.arc(x + 30, y + 78, 9, 0, Math.PI * 2);
  ctx.arc(x + w - 30, y + 78, 9, 0, Math.PI * 2);
  ctx.fill();
}

/** A neon sign glowing on the rooftop's front lip, spelling the game's name. */
function drawNeonSign(ctx, t) {
  var pulse = 0.75 + 0.25 * Math.sin(t * 0.003);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff4ecd';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ff9de2';
  ctx.fillText('ROOFTOP RUMBLE', 640, 706);
  ctx.restore();
}

/** The rooftop floor: tiles, a painted edge line and a front lip. */
function drawRooftopFloor(ctx) {
  var i;
  var floor = ctx.createLinearGradient(0, GROUND_Y, 0, 720);
  floor.addColorStop(0, '#4a3b52');
  floor.addColorStop(1, '#241a2e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, 1280, 100);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 80, GROUND_Y);
    ctx.lineTo(i * 80 - 40, 720);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 46);
  ctx.lineTo(1280, GROUND_Y + 46);
  ctx.stroke();
  ctx.fillStyle = '#e8b23a';
  ctx.fillRect(0, GROUND_Y - 4, 1280, 4);
  ctx.fillStyle = 'rgba(232,178,58,0.25)';
  ctx.fillRect(0, GROUND_Y, 1280, 3);
}

/** The full stage, back to front. */
function drawStage(ctx, t) {
  drawNightSky(ctx, t);
  drawStringLights(ctx, t);
  drawMarketStalls(ctx);
  drawRooftopFloor(ctx);
  drawNeonSign(ctx, t);
}
