// The screenshot scenes behind ?shot=title|play|chase|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (jump the ground obstacles in time, slide under the knives), so the frame is what a short
// game really looks like and the same seed always gives the same frame. The play pilot is
// careful and keeps all its lives; the chase and end pilots are sloppy, so the farmer
// catches up and the turkey is caught, as a hurried player is.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_HIT, EVENT_OVER, EVENT_WIN, KIND_KNIFE } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 26;
const CHASE_LIMIT_SECONDS = 90;
const END_LIMIT_SECONDS = 600;

/** Seconds before impact the careful pilot jumps or slides; the sloppy one waits longer. */
const JUMP_AHEAD_PLAY = 0.28;
const SLIDE_AHEAD_PLAY = 0.3;
const JUMP_AHEAD_SLOPPY = 0.08;
const SLIDE_AHEAD_SLOPPY = 0.05;

/** The nearest threatening thing ahead of the turkey, or null. */
function nearestThreat(state) {
  let best = null;
  let bestDistance = Infinity;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    if (item.kind >= 4) continue; // corn, golden corn and feathers are not threats
    const distance = item.x - (PLAYER.x + PLAYER.width);
    if (distance < -item.width || distance > 520) continue;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = item;
    }
  }
  return best;
}

function autopilot(state, jumpAhead, slideAhead) {
  const player = state.player;
  const threat = nearestThreat(state);
  if (threat === null) return { jump: false, slide: false };
  const speed = state.speed + (threat.kind === KIND_KNIFE ? 260 : 0);
  const secondsToImpact = Math.max(0, threat.x - (PLAYER.x + PLAYER.width)) / speed;
  if (threat.kind === KIND_KNIFE) {
    return { jump: false, slide: secondsToImpact <= slideAhead && player.slideTimer === 0 };
  }
  const onGround = !player.jumping && player.slideTimer === 0;
  return { jump: onGround && secondsToImpact <= jumpAhead, slide: false };
}

/**
 * Set `world` to the named scene (title, play, chase or end; any other name is title) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    // Start the farmer closer so he is visible at the left edge of the cover.
    world.state.farmerGap = 140;
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
      world.step(STEP, { jump: false, slide: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, JUMP_AHEAD_PLAY, SLIDE_AHEAD_PLAY), false);
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'chase') {
    // Stop after the second stumble: the farmer has closed in and one life is left.
    let hits = 0;
    for (let index = 0; index < CHASE_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, JUMP_AHEAD_SLOPPY, SLIDE_AHEAD_SLOPPY), false);
      if (events & EVENT_HIT) {
        hits += 1;
        if (hits >= 2) break;
      }
      if (events & EVENT_OVER) break;
    }
    // Clear the post-hit blink so the turkey is drawn in the frame.
    world.state.player.invulnerable = 0;
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state, JUMP_AHEAD_SLOPPY, SLIDE_AHEAD_SLOPPY), false);
    if (events & EVENT_OVER) break;
    if (events & EVENT_WIN) return { screen: SCREEN_ESCAPED, best: world.state.score };
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
