// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh match for a fixed time, steered by a simple
// autopilot (chase the ball, dribble at the right-hand goal, shoot in range),
// so each frame is what a short game really looks like and the same seed always
// gives the same frame.

import { MATCH_SECONDS, PITCH, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 45;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;

/** Chase the ball; with it, run at the goal and shoot once close enough. */
export function autopilot(state) {
  const me = state.controlled;
  const ball = state.ball;
  if (!me) return { dx: 0, dy: 0, shoot: false };
  if (ball.owner === me) {
    const goalX = PITCH.right;
    const dx = goalX - me.x;
    const dy = CENTRE_Y - me.y;
    const len = Math.hypot(dx, dy) || 1;
    const dist = Math.hypot(dx, dy);
    // Aim for the corner away from the keeper, like a real striker.
    const keeper = state.players.find((p) => p.team === 'pagi' && p.role === 'gk');
    const corner = keeper && keeper.y > CENTRE_Y ? -1 : 1;
    return {
      dx: dx / len,
      dy: dy / len,
      shoot: dist < 360,
      aimX: goalX,
      aimY: CENTRE_Y + corner * 52,
    };
  }
  const dx = ball.x - me.x;
  const dy = ball.y - me.y;
  const len = Math.hypot(dx, dy) || 1;
  return { dx: dx / len, dy: dy / len, shoot: false };
}

/** Seconds of simulated play before the play scene's frame is taken. */
function bestDiff(state) {
  return Math.max(0, state.score.senja - state.score.pagi);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best goal difference to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { dx: 0, dy: 0, shoot: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? MATCH_SECONDS : PLAY_SECONDS;
  // The end scene plays until the whistle: goal banners pause the clock, so a
  // fixed step count would stop short of full time. Cap the loop far beyond
  // any real match so a pathological game still ends.
  const cap = name === 'end' ? 1200 : seconds;
  for (let i = 0; i < cap / STEP; i += 1) {
    world.step(STEP, autopilot(world.state), false);
    if (world.state.phase === 'over') break;
  }
  const over = world.state.phase === 'over';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: bestDiff(world.state) };
}
