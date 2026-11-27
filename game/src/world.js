// The game's rules and state, with no drawing and no browser in it: the turkey's run, the
// farmer's chase, the oven, fences, hay bales and thrown knives, the corn, score, distance,
// lives and level. step() advances one fixed step and returns what happened as bit flags, so
// the caller can react without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import {
  CORN,
  FARMER,
  FIELD,
  GOAL_DISTANCE,
  KNIFE,
  LEVEL_METRES,
  LIVES,
  OBSTACLE,
  PLAYER,
  POOL_SIZE,
  PX_PER_METRE,
  SPAWN,
  SPEED,
} from './config.js';

export const KIND_HAY = 0;
export const KIND_FENCE = 1;
export const KIND_OVEN = 2;
export const KIND_KNIFE = 3;
export const KIND_CORN = 4;
export const KIND_GOLD_CORN = 5;
export const KIND_FEATHER = 6;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_DODGE = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    y: FIELD.groundY,
    vy: 0,
    jumping: false,
    slideTimer: 0,
    invulnerable: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_HAY, x: 0, y: 0, width: 0, height: 0, speed: 0, passed: false });
  }
  const state = {
    player,
    items,
    score: 0,
    bonus: 0,
    distance: 0,
    lives: LIVES,
    level: 1,
    speed: SPEED.base,
    elapsed: 0,
    farmerGap: FARMER.gapStart,
    spawnTimer: 0.9,
  };

  function reset() {
    player.y = FIELD.groundY;
    player.vy = 0;
    player.jumping = false;
    player.slideTimer = 0;
    player.invulnerable = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.bonus = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.level = 1;
    state.speed = SPEED.base;
    state.elapsed = 0;
    state.farmerGap = FARMER.gapStart;
    state.spawnTimer = 0.9;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function spawnZoneClear() {
    for (const item of items) {
      if (item.active && item.x > FIELD.width + 60 - SPAWN.minGap) return false;
    }
    return true;
  }

  function spawnInterval() {
    return Math.max(SPAWN.minInterval, SPAWN.interval * SPAWN.intervalScale ** (state.level - 1));
  }

  function spawnThing() {
    if (!spawnZoneClear()) return;
    const item = freeItem();
    if (item === null) return;
    const roll = random();
    const x = FIELD.width + 60;
    item.active = true;
    item.passed = false;
    if (roll < 0.24) {
      // Hay bale: jump it.
      item.kind = KIND_HAY;
      item.width = OBSTACLE.hay.width;
      item.height = OBSTACLE.hay.height;
      item.x = x;
      item.y = FIELD.groundY - item.height;
      item.speed = 0;
    } else if (roll < 0.46) {
      // Fence: jump it.
      item.kind = KIND_FENCE;
      item.width = OBSTACLE.fence.width;
      item.height = OBSTACLE.fence.height;
      item.x = x;
      item.y = FIELD.groundY - item.height;
      item.speed = 0;
    } else if (roll < 0.6) {
      // The oven: tall, jump it early.
      item.kind = KIND_OVEN;
      item.width = OBSTACLE.oven.width;
      item.height = OBSTACLE.oven.height;
      item.x = x;
      item.y = FIELD.groundY - item.height;
      item.speed = 0;
    } else if (roll < 0.78) {
      // A knife the farmer throws: it flies at body height, slide under it.
      item.kind = KIND_KNIFE;
      item.width = KNIFE.width;
      item.height = KNIFE.height;
      item.x = x;
      item.y = FIELD.groundY - 66;
      item.speed = KNIFE.extraSpeed;
    } else if (roll < 0.92) {
      // Corn, low (run through it) or high (at jump height).
      item.kind = KIND_CORN;
      item.width = CORN.size;
      item.height = CORN.size;
      item.x = x;
      item.y = random() < 0.5 ? FIELD.groundY - 55 : FIELD.groundY - 150;
      item.speed = 0;
    } else if (roll < 0.97) {
      // Golden corn: rare, worth more.
      item.kind = KIND_GOLD_CORN;
      item.width = CORN.size;
      item.height = CORN.size;
      item.x = x;
      item.y = FIELD.groundY - 150;
      item.speed = 0;
    } else {
      // A feather: rare, one life back.
      item.kind = KIND_FEATHER;
      item.width = CORN.size;
      item.height = CORN.size;
      item.x = x;
      item.y = FIELD.groundY - 150;
      item.speed = 0;
    }
  }

  /** The turkey's box this step: lower while sliding. */
  function playerBox() {
    const height = player.slideTimer > 0 ? PLAYER.slideHeight : PLAYER.height;
    return { x: PLAYER.x, y: player.y - height, width: PLAYER.width, height };
  }

  /**
   * One fixed step. `action` holds jump/slide one-shot flags. With `harmless` set (the title
   * screen's backdrop) things scroll but nothing touches the player and nothing scores.
   */
  function step(dt, action, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.level = Math.min(SPEED.maxLevel, 1 + Math.floor(state.distance / LEVEL_METRES));
    state.speed = SPEED.base + SPEED.perLevel * (state.level - 1);

    // The turkey's jump and slide.
    if (action.jump && !player.jumping && player.slideTimer === 0) {
      player.jumping = true;
      player.vy = -PLAYER.jumpSpeed;
    }
    if (action.slide && !player.jumping && player.slideTimer === 0) {
      player.slideTimer = PLAYER.slideTime;
    }
    if (player.jumping) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY) {
        player.y = FIELD.groundY;
        player.vy = 0;
        player.jumping = false;
      }
    }
    if (player.slideTimer > 0) player.slideTimer = Math.max(0, player.slideTimer - dt);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Distance, score and the farmer's chase.
    const metres = (state.speed * dt) / PX_PER_METRE;
    state.distance += metres;
    state.score = Math.floor(state.distance) + state.bonus;
    state.farmerGap = Math.min(FARMER.gapMax, state.farmerGap + FARMER.recoverPerMetre * metres);

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnThing();
      state.spawnTimer += spawnInterval();
    }

    const box = playerBox();
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.x -= (state.speed + item.speed) * dt;
      if (item.x + item.width < -80) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      if (!overlaps(item, box)) {
        // A knife that passed while the turkey slid under it earns a dodge bonus.
        if (item.kind === KIND_KNIFE && !item.passed && item.x + item.width < PLAYER.x) {
          item.passed = true;
          state.bonus += KNIFE.dodgePoints;
          events |= EVENT_DODGE;
        }
        continue;
      }
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.bonus += CORN.points;
        events |= EVENT_CORN;
      } else if (item.kind === KIND_GOLD_CORN) {
        item.active = false;
        state.bonus += CORN.goldenPoints;
        events |= EVENT_CORN;
      } else if (item.kind === KIND_FEATHER) {
        item.active = false;
        if (state.lives < LIVES) state.lives += 1;
        state.bonus += CORN.points;
        events |= EVENT_CORN;
      } else if (player.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        player.invulnerable = PLAYER.invulnerable;
        state.farmerGap = Math.max(FARMER.gapMin, state.farmerGap - FARMER.lunge);
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
      }
    }

    if (!harmless && state.distance >= GOAL_DISTANCE) {
      events |= EVENT_WIN;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
