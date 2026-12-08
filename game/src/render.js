// The painter: a dusk kampung pitch, two goals, two teams, the ball, the
// scoreboard and the clock, plus the title, pause, goal and full-time screens.
// The canvas is a fixed 1280x720 logical area scaled to the window.

import { FIELD, FONT, GOAL, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CENTRE_X = (PITCH.left + PITCH.right) / 2;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, PITCH.top);
    g.addColorStop(0, PALETTE.duskTop);
    g.addColorStop(0.55, PALETTE.duskMid);
    g.addColorStop(1, PALETTE.duskLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, PITCH.top);
    // A low sun over the rooftops.
    const sun = ctx.createRadialGradient(1050, 58, 4, 1050, 58, 90);
    sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
    sun.addColorStop(0.4, 'rgba(255, 170, 90, 0.45)');
    sun.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(940, 0, 220, PITCH.top);
    // Rooftops along the far side.
    ctx.fillStyle = '#241d33';
    const roofs = [0, 150, 320, 520, 700, 900, 1080];
    for (let i = 0; i < roofs.length; i += 1) {
      const x = roofs[i];
      ctx.beginPath();
      ctx.moveTo(x, PITCH.top);
      ctx.lineTo(x + 55, PITCH.top - 34);
      ctx.lineTo(x + 110, PITCH.top - 34);
      ctx.lineTo(x + 165, PITCH.top);
      ctx.closePath();
      ctx.fill();
    }
    // Floodlight glow in the corners.
    for (const x of [70, FIELD.width - 70]) {
      const glow = ctx.createRadialGradient(x, 40, 2, x, 40, 150);
      glow.addColorStop(0, 'rgba(255, 244, 200, 0.55)');
      glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 150, 0, 300, 200);
    }
    // Dirt surround below the pitch.
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, PITCH.bottom, FIELD.width, FIELD.height - PITCH.bottom);
  }

  function drawCrowd() {
    for (let i = 0; i < 90; i += 1) {
      const x = 20 + ((i * 137) % 1240);
      const y = PITCH.bottom + 14 + ((i * 53) % 34);
      ctx.fillStyle = PALETTE.crowdDot[i % PALETTE.crowdDot.length];
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 40; i += 1) {
      const x = 30 + ((i * 173) % 1220);
      const y = 66 + ((i * 29) % 18);
      ctx.fillStyle = PALETTE.crowdDot[(i + 3) % PALETTE.crowdDot.length];
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPitch() {
    ctx.fillStyle = PALETTE.grassA;
    ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    const stripes = 10;
    const w = (PITCH.right - PITCH.left) / stripes;
    ctx.fillStyle = PALETTE.grassB;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(PITCH.left + i * w, PITCH.top, w, PITCH.bottom - PITCH.top);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // Halfway line, centre circle and spot.
    ctx.beginPath();
    ctx.moveTo(CENTRE_X, PITCH.top);
    ctx.lineTo(CENTRE_X, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes.
    for (const side of [1, -1]) {
      const x = side === 1 ? PITCH.left : PITCH.right;
      ctx.strokeRect(
        side === 1 ? x : x - 150, CENTRE_Y - 130, 150, 260,
      );
      ctx.strokeRect(
        side === 1 ? x : x - 62, CENTRE_Y - 72, 62, 144,
      );
      ctx.beginPath();
      ctx.arc(side === 1 ? x + 105 : x - 105, CENTRE_Y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner arcs.
    for (const [cx, cy, a0] of [
      [PITCH.left, PITCH.top, 0],
      [PITCH.right, PITCH.top, Math.PI / 2],
      [PITCH.right, PITCH.bottom, Math.PI],
      [PITCH.left, PITCH.bottom, -Math.PI / 2],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
  }

  function drawGoal(x, isLeft) {
    const top = CENTRE_Y - GOAL.halfHeight;
    const height = GOAL.halfHeight * 2;
    const x0 = isLeft ? x - GOAL.depth : x;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x0, top, GOAL.depth, height);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0, top, GOAL.depth, height);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0 + (GOAL.depth / 5) * i, top);
      ctx.lineTo(x0 + (GOAL.depth / 5) * i, top + height);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0, top + (height / 6) * i);
      ctx.lineTo(x0 + GOAL.depth, top + (height / 6) * i);
      ctx.stroke();
    }
    // Goal posts.
    ctx.fillStyle = '#ffdf3d';
    ctx.fillRect(isLeft ? x - 4 : x, top - 5, 4, 10);
    ctx.fillRect(isLeft ? x - 4 : x, top + height - 5, 4, 10);
  }

  function drawPlayer(player, isControlled) {
    const team = TEAMS[player.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + PLAYER.radius - 2, PLAYER.radius, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isControlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      // A small marker above the controlled player.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - PLAYER.radius - 16);
      ctx.lineTo(player.x - 7, player.y - PLAYER.radius - 26);
      ctx.lineTo(player.x + 7, player.y - PLAYER.radius - 26);
      ctx.closePath();
      ctx.fill();
    }
    // Body: shirt circle with a darker ring, head dot, number.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = team.skin;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + 9);
    if (player.role === 'gk') {
      ctx.fillStyle = '#ffd166';
      ctx.font = `bold 10px ${FONT}`;
      ctx.fillText('GK', player.x, player.y - PLAYER.radius - 8);
    }
  }

  function drawBall(ball) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 8, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#20242e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(ball.x - 2, ball.y - 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + 4, ball.y + 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + 3, ball.y - 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHud(state) {
    ctx.fillStyle = PALETTE.hud;
    roundRect(ctx, FIELD.width / 2 - 330, 8, 660, 52, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, FIELD.width / 2 - 330, 8, 660, 52, 10);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = TEAMS.senja.shirt;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('SENJA', FIELD.width / 2 - 245, 34);
    ctx.fillStyle = TEAMS.pagi.shirt;
    ctx.fillText('PAGI', FIELD.width / 2 + 245, 34);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`${state.score.senja}  -  ${state.score.pagi}`, FIELD.width / 2 - 110, 34);
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText(formatClock(state.clock), FIELD.width / 2 + 110, 34);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('3 MENIT', FIELD.width / 2 + 110, 52);
  }

  function drawGoalBanner(state) {
    ctx.fillStyle = 'rgba(10, 12, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText('GOOOL!', FIELD.width / 2, FIELD.height / 2 - 20);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    const scorer = state.lastScorer === 'senja' ? TEAMS.senja.name : TEAMS.pagi.name;
    ctx.fillText(`${scorer}  ${state.score.senja} - ${state.score.pagi}`, FIELD.width / 2, FIELD.height / 2 + 46);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(12, 16, 32, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('LAPANGAN KAMPUNG  ·  SENJA HARI', FIELD.width / 2, 178);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 76px ${FONT}`;
    ctx.fillText('SEPAK BOLA', FIELD.width / 2, 258);
    ctx.fillText('KAMPUNG', FIELD.width / 2, 338);
    ctx.fillStyle = '#2fa866';
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('KAMPUNG SENJA', FIELD.width / 2 - 175, 402);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('vs', FIELD.width / 2, 402);
    ctx.fillStyle = '#ef8f2e';
    ctx.fillText('KAMPUNG PAGI', FIELD.width / 2 + 175, 402);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('WASD / panah: gerak  ·  Spasi / klik: tendang  ·  P: jeda  ·  R: ulang', FIELD.width / 2, 470);
    ctx.fillText('5 lawan 5  ·  3 menit  ·  rebut bola, serang gawang kanan', FIELD.width / 2, 502);
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('Tekan SPASI atau KLIK untuk mulai', FIELD.width / 2, 566);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `18px ${FONT}`;
      ctx.fillText(`Selisih gol terbaikmu: +${best}`, FIELD.width / 2, 606);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(12, 16, 32, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('JEDA', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.font = `22px ${FONT}`;
    ctx.fillText('Tekan P atau Spasi untuk lanjut', FIELD.width / 2, FIELD.height / 2 + 40);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(12, 16, 32, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const diff = state.score.senja - state.score.pagi;
    const result = diff > 0 ? 'SENJA MENANG!' : diff < 0 ? 'PAGI MENANG' : 'SERI!';
    ctx.fillStyle = diff >= 0 ? PALETTE.banner : PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('FULL TIME', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(result, FIELD.width / 2, 316);
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillText(`${TEAMS.senja.short}  ${state.score.senja} - ${state.score.pagi}  ${TEAMS.pagi.short}`, FIELD.width / 2, 396);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('Kampung Senja vs Kampung Pagi  ·  3 menit', FIELD.width / 2, 452);
    if (diff > 0 && diff >= best) {
      ctx.fillStyle = PALETTE.banner;
      ctx.fillText(`Selisih gol terbaik baru: +${diff}`, FIELD.width / 2, 488);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('Tekan R atau KLIK untuk main lagi', FIELD.width / 2, 556);
  }

  function draw(state, screen, best) {
    fit();
    drawSky();
    drawPitch();
    drawGoal(PITCH.left, true);
    drawGoal(PITCH.right, false);
    drawCrowd();
    for (const player of state.players) {
      drawPlayer(player, screen === SCREEN_PLAY && player === state.controlled);
    }
    drawBall(state.ball);
    drawHud(state);
    if (state.phase === 'goal') drawGoalBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, formatClock };
}
