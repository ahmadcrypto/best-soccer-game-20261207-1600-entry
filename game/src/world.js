// Sepak Bola Kampung, 5 lawan 5: the world is the match itself. Two teams of five
// (a keeper and four outfield players) chase one ball on a kampung pitch at dusk.
// The user controls the Senja outfield player nearest the ball; everyone else is
// steered by small formation rules. A match lasts three minutes, then full time.

import {
  BALL,
  GOAL,
  GOAL_BANNER_SECONDS,
  KEEPER,
  MATCH_SECONDS,
  PITCH,
  PLAYER,
  STEP,
} from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;
export const EVENT_KICK = 4;

const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;

/** Formation spots, as fractions across the pitch from the team's own goal. */
const SPOTS = {
  gk: { fx: 0.03, fy: 0.5 },
  df1: { fx: 0.2, fy: 0.3 },
  df2: { fx: 0.2, fy: 0.7 },
  fw1: { fx: 0.38, fy: 0.38 },
  fw2: { fx: 0.38, fy: 0.62 },
};

function spotFor(team, role, kickoff) {
  const spot = SPOTS[role];
  const x = team === 'senja'
    ? PITCH.left + spot.fx * (PITCH.right - PITCH.left)
    : PITCH.right - spot.fx * (PITCH.right - PITCH.left);
  const y = PITCH.top + spot.fy * (PITCH.bottom - PITCH.top);
  if (kickoff && role === 'fw1') {
    return { x: (PITCH.left + PITCH.right) / 2 + (team === 'senja' ? -40 : 40), y: CENTRE_Y };
  }
  if (kickoff && role === 'fw2') {
    // The other forward starts just ahead of the kicker, so the kick-off
    // has a forward pass on from the first touch.
    return { x: (PITCH.left + PITCH.right) / 2 + (team === 'senja' ? 110 : -110), y: CENTRE_Y + 70 };
  }
  return { x, y };
}

function makePlayer(team, role, number) {
  const spot = spotFor(team, role, false);
  return {
    team, role, number,
    x: spot.x, y: spot.y, vx: 0, vy: 0,
    homeX: spot.x, homeY: spot.y,
    stealCd: 0, shootCd: 0, facing: team === 'senja' ? 1 : -1,
  };
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createWorld(random) {
  const state = {
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, owner: null },
    score: { senja: 0, pagi: 0 },
    clock: MATCH_SECONDS,
    phase: 'play',
    goalTimer: 0,
    time: 0,
    lastScorer: null,
    controlled: null,
    kicks: 0,
  };

  function resetPositions(kickoffTeam) {
    state.players = [];
    for (const team of ['senja', 'pagi']) {
      const roles = ['gk', 'df1', 'df2', 'fw1', 'fw2'];
      for (let i = 0; i < roles.length; i += 1) {
        const role = roles[i];
        const player = makePlayer(team, role, i + 1);
        const spot = spotFor(team, role, kickoffTeam === team);
        player.x = spot.x;
        player.y = spot.y;
        player.homeX = spot.x;
        player.homeY = spot.y;
        state.players.push(player);
      }
    }
    state.ball.x = (PITCH.left + PITCH.right) / 2;
    state.ball.y = CENTRE_Y;
    state.ball.vx = 0;
    state.ball.vy = 0;
    const kicker = state.players.find((p) => p.team === kickoffTeam && p.role === 'fw1');
    state.ball.owner = kicker ?? null;
    state.kickoffAt = state.time;
    state.controlled = pickControlled();
  }

  function reset() {
    state.score = { senja: 0, pagi: 0 };
    state.clock = MATCH_SECONDS;
    state.phase = 'play';
    state.goalTimer = 0;
    state.time = 0;
    state.lastScorer = null;
    state.kicks = 0;
    resetPositions('senja');
  }

  /** The Senja outfield player nearest the ball; the ball's owner when Senja has it. */
  function pickControlled() {
    if (state.ball.owner && state.ball.owner.team === 'senja') return state.ball.owner;
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== 'senja' || p.role === 'gk') continue;
      const d = dist(p.x, p.y, state.ball.x, state.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function goalXFor(team) {
    return team === 'senja' ? PITCH.right : PITCH.left;
  }

  function attackDir(team) {
    return team === 'senja' ? 1 : -1;
  }

  function movePlayer(player, tx, ty, speed, dt) {
    const dx = tx - player.x;
    const dy = ty - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      player.vx *= Math.max(0, 1 - PLAYER.accel * dt);
      player.vy *= Math.max(0, 1 - PLAYER.accel * dt);
    } else {
      player.vx += (dx / d) * speed * PLAYER.accel * dt;
      player.vy += (dy / d) * speed * PLAYER.accel * dt;
      const sp = Math.hypot(player.vx, player.vy);
      if (sp > speed) {
        player.vx = (player.vx / sp) * speed;
        player.vy = (player.vy / sp) * speed;
      }
      player.facing = player.vx > 12 ? 1 : player.vx < -12 ? -1 : player.facing;
    }
    player.x = clamp(player.x + player.vx * dt, PITCH.left - 6, PITCH.right + 6);
    player.y = clamp(player.y + player.vy * dt, PITCH.top + 6, PITCH.bottom - 6);
    player.stealCd = Math.max(0, player.stealCd - dt);
    player.shootCd = Math.max(0, player.shootCd - dt);
  }

  function shootBall(shooter, aimX, aimY) {
    const dx = aimX - state.ball.x;
    const dy = aimY - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * BALL.shootSpeed;
    // No shot is perfectly on target: a little vertical spread keeps some wide.
    state.ball.vy = (dy / d) * BALL.shootSpeed + (random() - 0.5) * 110;
    // The ball leaves the shooter's feet at once: jump it clear of every
    // player's reach, or the possession check in this same step hands it
    // straight back and the shot never happens.
    state.ball.x += (dx / d) * 45;
    state.ball.y += (dy / d) * 45;
    state.ball.owner = null;
    shooter.shootCd = 1.1;
    state.kicks += 1;
    return EVENT_KICK;
  }

  function passBall(passer, mate) {
    const dx = mate.x - state.ball.x;
    const dy = mate.y - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    // A pass is weighted to be caught: fast enough to beat the press, slow
    // enough for the mate to take it first time.
    state.ball.vx = (dx / d) * 340;
    state.ball.vy = (dy / d) * 340;
    state.ball.x += (dx / d) * 45;
    state.ball.y += (dy / d) * 45;
    state.ball.owner = null;
    passer.shootCd = 0.8;
  }

  /** True when no opponent stands near the straight pass from the ball to (x, y). */
  function laneClear(team, toX, toY) {
    for (let i = 1; i <= 8; i += 1) {
      const x = state.ball.x + ((toX - state.ball.x) * i) / 8;
      const y = state.ball.y + ((toY - state.ball.y) * i) / 8;
      for (const f of state.players) {
        if (f.team === team) continue;
        if (Math.hypot(f.x - x, f.y - y) < 48) return false;
      }
    }
    return true;
  }

  /** The best pass target: a forward teammate with a clear lane first, then
   * the most open teammate with a clear lane, then the most open teammate. */
  function choosePassTarget(player) {
    const dir = attackDir(player.team);
    let best = null;
    for (const p of state.players) {
      if (p.team !== player.team || p === player || p.role === 'gk') continue;
      const ahead = (p.x - player.x) * dir;
      if (ahead > 110 && laneClear(player.team, p.x, p.y)) {
        if (!best || p.x * dir > best.x * dir) best = p;
      }
    }
    if (best) return best;
    let bestOpen = 0;
    for (const p of state.players) {
      if (p.team !== player.team || p === player || p.role === 'gk') continue;
      if (!laneClear(player.team, p.x, p.y)) continue;
      let nearestFoe = Infinity;
      for (const f of state.players) {
        if (f.team === player.team) continue;
        nearestFoe = Math.min(nearestFoe, dist(p.x, p.y, f.x, f.y));
      }
      if (nearestFoe > bestOpen) {
        bestOpen = nearestFoe;
        best = p;
      }
    }
    if (best) return best;
    bestOpen = 0;
    for (const p of state.players) {
      if (p.team !== player.team || p === player || p.role === 'gk') continue;
      let nearestFoe = Infinity;
      for (const f of state.players) {
        if (f.team === player.team) continue;
        nearestFoe = Math.min(nearestFoe, dist(p.x, p.y, f.x, f.y));
      }
      if (nearestFoe > bestOpen) {
        bestOpen = nearestFoe;
        best = p;
      }
    }
    return best;
  }

  function trySteal(defender) {
    const carrier = state.ball.owner;
    if (!carrier || carrier.team === defender.team || defender.stealCd > 0) return;
    // A keeper who reaches the carrier's feet smothers the ball outright:
    // nobody walks it past a keeper standing in his path.
    if (defender.role === 'gk' && dist(defender.x, defender.y, carrier.x, carrier.y) < 30) {
      state.ball.owner = defender;
      defender.protectUntil = state.time + 0.8;
      state.ball.vx = 0;
      state.ball.vy = 0;
      return;
    }
    // A fresh carrier cannot be stripped at once: give him a beat to turn.
    if (state.time < (carrier.protectUntil ?? 0)) return;
    if (dist(defender.x, defender.y, carrier.x, carrier.y) > PLAYER.stealRange + 8) return;
    // A tackle is a gamble, not a certainty: about one in fifty frames in
    // contact wins the ball, so a press takes a real second to pay off.
    if (random() > 0.02) return;
    defender.stealCd = PLAYER.stealCooldown;
    state.ball.owner = null;
    const a = Math.atan2(state.ball.y - defender.y, state.ball.x - defender.x);
    state.ball.vx = Math.cos(a) * 190;
    state.ball.vy = Math.sin(a) * 190;
    // The popped ball leaves the carrier's feet at once, or the possession
    // check in this same step hands it straight back.
    state.ball.x += Math.cos(a) * 40;
    state.ball.y += Math.sin(a) * 40;
  }

  function keeperTarget(keeper) {
    const ownGoalX = keeper.team === 'senja' ? PITCH.left : PITCH.right;
    const off = keeper.team === 'senja' ? KEEPER.standOff : -KEEPER.standOff;
    const ballNear = dist(keeper.x, keeper.y, state.ball.x, state.ball.y) < 160
      && state.ball.owner === null;
    if (ballNear) return { x: state.ball.x, y: state.ball.y };
    // An enemy carrier right on my goal gets charged, not watched: standing
    // on the line lets him walk the ball in. But the keeper only steps out to
    // narrow the angle — charging all the way to the carrier leaves the goal
    // empty for the shot that follows.
    const carrier = state.ball.owner;
    if (carrier && carrier.team !== keeper.team) {
      const goalDist = Math.abs(carrier.x - ownGoalX);
      if (goalDist < 160) {
        return {
          x: ownGoalX + off * 2,
          y: clamp(carrier.y, CENTRE_Y - 40, CENTRE_Y + 40),
        };
      }
    }
    // On the line the keeper tracks the ball with a beat of delay: a keeper
    // who reads every feint instantly saves everything, and nobody scores.
    if (keeper.smoothY === undefined) keeper.smoothY = CENTRE_Y;
    const wantY = clamp(state.ball.y, CENTRE_Y - KEEPER.roam, CENTRE_Y + KEEPER.roam);
    keeper.smoothY += (wantY - keeper.smoothY) * 0.06;
    return { x: ownGoalX + off, y: keeper.smoothY };
  }

  function aiMove(player, dt) {
    const ball = state.ball;
    const myGoalX = player.team === 'senja' ? PITCH.left : PITCH.right;
    const foeGoalX = goalXFor(player.team);
    const hasBall = ball.owner && ball.owner.team === player.team;
    const iHaveIt = ball.owner === player;

    if (player.role === 'gk') {
      const t = keeperTarget(player);
      movePlayer(player, t.x, t.y, PLAYER.keeperSpeed, dt);
      if (iHaveIt && player.shootCd <= 0) {
        // The keeper clears to the furthest-forward teammate, so the ball
        // stays with his team instead of feeding the opponent's attack.
        const dir = attackDir(player.team);
        let mate = null;
        for (const p of state.players) {
          if (p.team !== player.team || p === player || p.role === 'gk') continue;
          if (!mate || p.x * dir > mate.x * dir) mate = p;
        }
        const aimX = mate ? mate.x : foeGoalX + dir * -120;
        const aimY = mate ? mate.y : CENTRE_Y + (random() - 0.5) * 260;
        shootBall(player, aimX, aimY);
      }
      return;
    }

    if (iHaveIt) {
      // A kick-off goes backwards first, like a real one: the kicker lays it
      // off to the most open teammate instead of running alone into the press.
      if (state.time - (state.kickoffAt ?? -99) < 1.2 && player.shootCd <= 0) {
        const mate = choosePassTarget(player);
        if (mate) {
          passBall(player, mate);
          return;
        }
      }
      const goalD = dist(ball.x, ball.y, foeGoalX, CENTRE_Y);
      // Shoot first when in range: a carrier who passes instead of shooting
      // from here never scores. Only then, when pressed, pass to a mate.
      const shootRange = 240 + random() * 60;
      if (goalD < shootRange && player.shootCd <= 0) {
        // Aim for a corner, away from where the keeper stands.
        const keeper = state.players.find((p) => p.team !== player.team && p.role === 'gk');
        const corner = keeper && keeper.y > CENTRE_Y ? -1 : 1;
        shootBall(player, foeGoalX, CENTRE_Y + corner * GOAL.halfHeight * 0.85);
        return;
      }
      // Pressed? Pass to the furthest-forward teammate with room, so the
      // attack survives a tackle instead of dying on the carrier every time.
      const dir = attackDir(player.team);
      let presser = null;
      let presserD = Infinity;
      for (const p of state.players) {
        if (p.team === player.team) continue;
        const d = dist(p.x, p.y, player.x, player.y);
        if (d < presserD) {
          presserD = d;
          presser = p;
        }
      }
      if (presser && presserD < 55 && player.shootCd <= 0) {
        const mate = choosePassTarget(player);
        if (mate) {
          passBall(player, mate);
          return;
        }
      }
      movePlayer(player, foeGoalX, CENTRE_Y + (player.number % 2 === 0 ? 60 : -60), PLAYER.foeSpeed, dt);
      return;
    }

    if (ball.owner === null) {
      // Loose ball: the nearest outfield player of each team chases it.
      let nearest = null;
      let nearestD = Infinity;
      for (const p of state.players) {
        if (p.team !== player.team || p.role === 'gk') continue;
        const d = dist(p.x, p.y, ball.x, ball.y);
        if (d < nearestD) {
          nearestD = d;
          nearest = p;
        }
      }
      if (nearest === player) {
        // The chase is a sprint: a loose ball outruns a jog.
        movePlayer(player, ball.x, ball.y, 252, dt);
      } else {
        const lean = player.team === 'senja' ? 0.35 : -0.35;
        movePlayer(player, player.homeX + (ball.x - player.homeX) * lean, player.homeY, PLAYER.mateSpeed, dt);
      }
      return;
    }

    if (hasBall) {
      // Support the carrier: push up, spread wide.
      const dir = attackDir(player.team);
      movePlayer(player, player.homeX + dir * 130, player.homeY + (player.number % 2 === 0 ? 70 : -70), PLAYER.mateSpeed, dt);
    } else {
      // Defend: the nearest presses the carrier, the rest fall back.
      let nearest = null;
      let nearestD = Infinity;
      for (const p of state.players) {
        if (p.team !== player.team || p.role === 'gk') continue;
        const d = dist(p.x, p.y, ball.owner.x, ball.owner.y);
        if (d < nearestD) {
          nearestD = d;
          nearest = p;
        }
      }
      if (nearest === player) {
        movePlayer(player, ball.owner.x, ball.owner.y, PLAYER.foeSpeed, dt);
      } else {
        movePlayer(player, (player.homeX + myGoalX) / 2 + (ball.x - player.homeX) * 0.15, player.homeY, PLAYER.mateSpeed, dt);
      }
    }
  }

  function stepBall(dt) {
    const ball = state.ball;
    if (ball.owner) {
      const o = ball.owner;
      const dirX = o.vx !== 0 || o.vy !== 0 ? o.vx : o.facing * 40;
      const dirY = o.vy;
      const len = Math.hypot(dirX, dirY) || 1;
      ball.x = o.x + (dirX / len) * PLAYER.dribbleOffset;
      ball.y = o.y + (dirY / len) * PLAYER.dribbleOffset;
      ball.vx = 0;
      ball.vy = 0;
      // A carried ball is still a ball: it cannot leave the pitch, and
      // carrying it over the goal line between the posts is a goal.
      const inMouth = Math.abs(ball.y - CENTRE_Y) < GOAL.halfHeight - BALL.radius;
      if (!inMouth) {
        ball.x = clamp(ball.x, PITCH.left + BALL.radius, PITCH.right - BALL.radius);
      }
      if (ball.x < PITCH.left - BALL.radius) return goalScored('pagi');
      if (ball.x > PITCH.right + BALL.radius) return goalScored('senja');
      return 0;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const drag = Math.max(0, 1 - BALL.friction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > BALL.maxSpeed) {
      ball.vx = (ball.vx / speed) * BALL.maxSpeed;
      ball.vy = (ball.vy / speed) * BALL.maxSpeed;
    }
    if (ball.y < PITCH.top + BALL.radius) {
      ball.y = PITCH.top + BALL.radius;
      ball.vy = Math.abs(ball.vy) * 0.55;
    }
    if (ball.y > PITCH.bottom - BALL.radius) {
      ball.y = PITCH.bottom - BALL.radius;
      ball.vy = -Math.abs(ball.vy) * 0.55;
    }
    const inMouth = Math.abs(ball.y - CENTRE_Y) < GOAL.halfHeight - BALL.radius;
    if (ball.x < PITCH.left - BALL.radius) {
      if (inMouth) return goalScored('pagi');
      ball.x = PITCH.left - BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x > PITCH.right + BALL.radius) {
      if (inMouth) return goalScored('senja');
      ball.x = PITCH.right + BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
    return 0;
  }

  function goalScored(team) {
    state.score[team] += 1;
    state.lastScorer = team;
    state.phase = 'goal';
    state.goalTimer = GOAL_BANNER_SECONDS;
    state.ball.vx = 0;
    state.ball.vy = 0;
    return EVENT_GOAL;
  }

  function kickoffAfterGoal() {
    const conceding = state.lastScorer === 'senja' ? 'pagi' : 'senja';
    state.phase = 'play';
    resetPositions(conceding);
  }

  function step(dt, input, isTitle) {
    if (state.phase === 'over') return 0;
    if (state.phase === 'goal') {
      state.goalTimer -= dt;
      if (state.goalTimer <= 0) kickoffAfterGoal();
      return 0;
    }
    if (isTitle) {
      // Title screen: players drift lazily to their spots, the ball rests.
      for (const p of state.players) {
        movePlayer(p, p.homeX, p.homeY, 60, dt);
      }
      return 0;
    }

    state.clock -= dt;
    state.time += dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'over';
      state.ball.owner = null;
      return EVENT_FULLTIME;
    }

    state.controlled = pickControlled();
    let events = 0;

    for (const p of state.players) {
      if (p === state.controlled) {
        const speed = PLAYER.userSpeed * (state.ball.owner === p ? 0.92 : 1);
        const tx = p.x + input.dx * 60;
        const ty = p.y + input.dy * 60;
        movePlayer(p, tx, ty, speed, dt);
        if (input.shoot && state.ball.owner === p && p.shootCd <= 0) {
          const aimX = input.aimX ?? goalXFor('senja');
          const aimY = input.aimY ?? CENTRE_Y + input.dy * 90;
          events |= shootBall(p, aimX, aimY);
        }
      } else {
        aiMove(p, dt);
      }
    }

    // Loose ball: first player to reach it takes possession; keepers reach
    // a little further, so a shot on target is a save, not a goal, more often.
    if (!state.ball.owner) {
      for (const p of state.players) {
        // A hard shot is harder to hold: the keeper's reach shrinks against
        // a ball arriving over 500 px/s, so well-placed shots can beat him.
        const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
        const gkBonus = p.role === 'gk' ? (ballSpeed > 500 ? 4 : 12) : 0;
        const reach = PLAYER.radius + BALL.radius + 3 + gkBonus;
        if (dist(p.x, p.y, state.ball.x, state.ball.y) < reach) {
          state.ball.owner = p;
          p.protectUntil = state.time + 0.8;
          break;
        }
      }
    } else {
      for (const p of state.players) trySteal(p);
    }

    events |= stepBall(dt);
    return events;
  }

  reset();

  return { state, reset, step, pickControlled };
}
