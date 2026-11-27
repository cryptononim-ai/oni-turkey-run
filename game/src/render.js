// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. A
// golden-hour farm in parallax (sky, sun, clouds, hills, barn, fence, ground), a running turkey,
// the chasing farmer, the oven, thrown knives and corn. Canvas text for the HUD and the panels.
import { FIELD, FONT, GOAL_DISTANCE, LIVES, PALETTE, PLAYER, PX_PER_METRE } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_FEATHER, KIND_GOLD_CORN, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };
const HEART_SIZE = 22;
const HEART_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('');
  const levelLabel = cachedLabel('Lv ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const timeLabel = cachedLabel('Time ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function heart(cx, cy, size, filled) {
    context.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
    context.beginPath();
    context.moveTo(cx, cy + size * 0.45);
    context.bezierCurveTo(cx - size, cy - size * 0.35, cx - size * 0.45, cy - size, cx, cy - size * 0.35);
    context.bezierCurveTo(cx + size * 0.45, cy - size, cx + size, cy - size * 0.35, cx, cy + size * 0.45);
    context.closePath();
    context.fill();
  }

  /** The turkey: a flat brown body under a fan of three tail colours, a small head and a red wattle. */
  function drawTurkey(player, distance, sliding) {
    const cx = PLAYER.x + PLAYER.width / 2;
    const base = player.y;
    const runPhase = distance * 0.9;
    const legSwing = Math.sin(runPhase) * 10;
    const slidingBody = sliding ? 0.55 : 1;
    // Legs: two strokes that alternate while running, tucked while jumping or sliding.
    context.strokeStyle = PALETTE.turkeyDark;
    context.lineWidth = 5;
    context.lineCap = 'round';
    if (player.jumping) {
      context.beginPath();
      context.moveTo(cx - 8, base - 14);
      context.lineTo(cx - 14, base - 2);
      context.moveTo(cx + 8, base - 14);
      context.lineTo(cx + 14, base - 2);
      context.stroke();
    } else if (sliding) {
      context.beginPath();
      context.moveTo(cx - 10, base - 8);
      context.lineTo(cx - 26, base);
      context.moveTo(cx + 10, base - 8);
      context.lineTo(cx + 26, base);
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(cx - 10, base - 16);
      context.lineTo(cx - 10 + legSwing, base);
      context.moveTo(cx + 10, base - 16);
      context.lineTo(cx + 10 - legSwing, base);
      context.stroke();
    }
    // Tail fan, three colours, fanned behind (to the left: the turkey runs right).
    const tailLift = sliding ? 4 : 0;
    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.arc(cx - 18, base - 26 - tailLift, PLAYER.width * (0.58 - index * 0.11), Math.PI * 0.55, Math.PI * 1.45);
      context.fill();
    }
    // Body, low and stretched while sliding.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 26 * slidingBody, PLAYER.width * 0.36, PLAYER.height * 0.36 * slidingBody + 6, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 4, base - 26 * slidingBody, 16, 9, -0.3, 0, Math.PI * 2);
    context.fill();
    // Head, beak and wattle at the front (right).
    const headY = base - 52 * slidingBody - 6;
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(cx + 18, headY, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#241a14';
    context.beginPath();
    context.arc(cx + 23, headY - 3, 2.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 29, headY - 2);
    context.lineTo(cx + 42, headY + 2);
    context.lineTo(cx + 29, headY + 6);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(cx + 24, headY + 10, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
  }

  /** The farmer, chasing from the left with his pitchfork, hat and red shirt. */
  function drawFarmer(frontX, distance) {
    const width = 62;
    const x = frontX - width;
    const base = FIELD.groundY;
    const runPhase = distance * 0.9 + 1.5;
    const legSwing = Math.sin(runPhase) * 9;
    // Legs in blue overalls.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x + 22, base - 34);
    context.lineTo(x + 22 + legSwing, base);
    context.moveTo(x + 40, base - 34);
    context.lineTo(x + 40 - legSwing, base);
    context.stroke();
    // Body: red shirt over blue overalls.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 14, base - 62, 34, 30);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 14, base - 40, 34, 12);
    // Arm reaching forward with the pitchfork.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(x + 44, base - 56);
    context.lineTo(x + 62, base - 48);
    context.stroke();
    context.strokeStyle = '#8a6d3b';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x + 58, base - 66);
    context.lineTo(x + 74, base - 30);
    context.stroke();
    context.beginPath();
    context.moveTo(x + 74, base - 30);
    context.lineTo(x + 68, base - 40);
    context.moveTo(x + 74, base - 30);
    context.lineTo(x + 80, base - 40);
    context.stroke();
    // Head and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(x + 30, base - 72, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(x + 30, base - 80, 22, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x + 18, base - 92, 24, 12);
  }

  function drawHay(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 4, item.height / 4, 0, 0, Math.PI * 2);
    context.stroke();
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x + 4, item.y, 8, item.height);
    context.fillRect(item.x + item.width - 12, item.y, 8, item.height);
    context.fillRect(item.x, item.y + 12, item.width, 8);
    context.fillRect(item.x, item.y + item.height - 22, item.width, 8);
  }

  /** The brick oven: a hot box with an arched door, fire glow and a smoking chimney. */
  function drawOven(item, elapsed) {
    context.fillStyle = PALETTE.ovenBrick;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.strokeStyle = PALETTE.ovenDark;
    context.lineWidth = 2;
    for (let row = 0; row < 4; row += 1) {
      const y = item.y + 18 + row * 26;
      context.beginPath();
      context.moveTo(item.x, y);
      context.lineTo(item.x + item.width, y);
      context.stroke();
    }
    // Chimney with smoke.
    context.fillStyle = PALETTE.ovenDark;
    context.fillRect(item.x + item.width - 26, item.y - 26, 18, 26);
    const smokePhase = (elapsed * 0.7) % 1;
    context.fillStyle = 'rgba(255,243,224,0.55)';
    context.beginPath();
    context.arc(item.x + item.width - 17, item.y - 34 - smokePhase * 26, 6 + smokePhase * 6, 0, Math.PI * 2);
    context.fill();
    // Arched door with fire inside.
    const doorW = 52;
    const doorH = 64;
    const doorX = item.x + (item.width - doorW) / 2;
    const doorY = item.y + item.height - doorH;
    const flicker = 0.75 + Math.sin(elapsed * 9) * 0.25;
    context.fillStyle = PALETTE.ovenDoor;
    context.beginPath();
    context.moveTo(doorX, doorY + doorH);
    context.lineTo(doorX, doorY + 18);
    context.arc(doorX + doorW / 2, doorY + 18, doorW / 2, Math.PI, 0);
    context.lineTo(doorX + doorW, doorY + doorH);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.fire;
    context.globalAlpha = flicker;
    context.beginPath();
    context.moveTo(doorX + 8, doorY + doorH);
    context.lineTo(doorX + doorW / 2, doorY + 22);
    context.lineTo(doorX + doorW - 8, doorY + doorH);
    context.closePath();
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.fireCore;
    context.beginPath();
    context.ellipse(doorX + doorW / 2, doorY + doorH - 8, 10, 7, 0, 0, Math.PI * 2);
    context.fill();
  }

  /** A thrown carving knife, spinning as it flies. */
  function drawKnife(item, elapsed) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.save();
    context.translate(cx, cy);
    context.rotate(elapsed * 9 + item.x * 0.01);
    context.fillStyle = PALETTE.handle;
    context.fillRect(-item.width / 2, -5, 18, 10);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-item.width / 2 + 18, -8);
    context.lineTo(item.width / 2, 0);
    context.lineTo(-item.width / 2 + 18, 8);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeEdge;
    context.fillRect(-item.width / 2 + 18, -1, item.width / 2 - 18, 2);
    context.restore();
  }

  function drawCorn(item, golden) {
    if (golden) {
      context.fillStyle = 'rgba(255,215,0,0.25)';
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + item.height / 2, item.width * 0.8, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = golden ? PALETTE.gold : PALETTE.corn;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cornDark;
    for (let row = -1; row <= 1; row += 1) {
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + item.height / 2 + row * 8, 2, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.husk;
    context.beginPath();
    context.moveTo(item.x + 4, item.y + item.height - 4);
    context.lineTo(item.x + 14, item.y + item.height + 8);
    context.lineTo(item.x + 20, item.y + item.height - 2);
    context.closePath();
    context.fill();
  }

  function drawFeather(item) {
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, 8, 14, 0.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(item.x + item.width / 2 - 4, item.y + item.height / 2 + 10);
    context.lineTo(item.x + item.width / 2 + 4, item.y + item.height / 2 - 10);
    context.stroke();
  }

  function drawField(state) {
    const distance = state.distance;
    const scrollPx = distance * PX_PER_METRE;
    // Golden-hour sky.
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun and its glow.
    context.fillStyle = PALETTE.sunGlow;
    context.globalAlpha = 0.35;
    context.beginPath();
    context.arc(1050, 130, 86, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1050, 130, 52, 0, Math.PI * 2);
    context.fill();
    // Clouds, drifting slowly.
    context.fillStyle = PALETTE.cloud;
    for (let index = 0; index < 4; index += 1) {
      const cx = (((index * 340 + 120 - scrollPx * 0.06) % 1500) + 1500) % 1500 - 110;
      const cy = 70 + index * 46;
      context.beginPath();
      context.ellipse(cx, cy, 64, 18, 0, 0, Math.PI * 2);
      context.ellipse(cx + 40, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const px = x - ((scrollPx * 0.15) % 80);
      context.lineTo(px, FIELD.groundY - 90 - Math.sin((x + scrollPx * 0.15) * 0.006) * 46);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // Near hills with a barn and trees.
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const px = x - ((scrollPx * 0.35) % 80);
      context.lineTo(px, FIELD.groundY - 34 - Math.sin((x + scrollPx * 0.35) * 0.009 + 2) * 22);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // Barn and trees, scrolling at 0.6x.
    const barnX = (((-scrollPx * 0.6) % 1500) + 1500) % 1500 - 160;
    context.fillStyle = PALETTE.barn;
    context.fillRect(barnX, FIELD.groundY - 118, 150, 118);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(barnX - 10, FIELD.groundY - 118);
    context.lineTo(barnX + 75, FIELD.groundY - 168);
    context.lineTo(barnX + 160, FIELD.groundY - 118);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(barnX + 58, FIELD.groundY - 52, 34, 52);
    for (let index = 0; index < 3; index += 1) {
      const tx = (((barnX + 260 + index * 300 - scrollPx * 0.6) % 1500) + 1500) % 1500 - 100;
      context.fillStyle = PALETTE.tree;
      context.beginPath();
      context.arc(tx, FIELD.groundY - 78, 34, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.treeDark;
      context.fillRect(tx - 4, FIELD.groundY - 52, 8, 52);
    }
    // Ground: dirt with a grass strip, fence posts scrolling at full speed.
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, 14);
    context.fillStyle = PALETTE.grassDark;
    for (let x = 0; x < FIELD.width + 90; x += 90) {
      const px = x - (scrollPx % 90);
      context.beginPath();
      context.moveTo(px, FIELD.groundY + 14);
      context.lineTo(px + 6, FIELD.groundY + 2);
      context.lineTo(px + 12, FIELD.groundY + 14);
      context.closePath();
      context.fill();
    }
    context.fillStyle = PALETTE.fence;
    for (let x = 0; x < FIELD.width + 140; x += 140) {
      const px = x - (scrollPx % 140);
      context.fillRect(px, FIELD.groundY - 34, 8, 34);
    }
    context.fillRect(0, FIELD.groundY - 30, FIELD.width, 6);

    // The items, then the farmer, then the turkey on top.
    const items = state.items;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_OVEN) drawOven(item, state.elapsed);
      else if (item.kind === KIND_KNIFE) drawKnife(item, state.elapsed);
      else if (item.kind === KIND_CORN) drawCorn(item, false);
      else if (item.kind === KIND_GOLD_CORN) drawCorn(item, true);
      else if (item.kind === KIND_FEATHER) drawFeather(item);
    }
    drawFarmer(PLAYER.x - state.farmerGap, distance);
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, distance, player.slideTimer > 0);
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    const metres = Math.floor(state.distance);
    const goal = Math.min(GOAL_DISTANCE, metres);
    text(distanceLabel(`${metres} m / ${GOAL_DISTANCE} m`), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    // Progress bar to the forest.
    const barW = 260;
    const barX = FIELD.width / 2 - barW / 2;
    const barY = 54;
    context.fillStyle = 'rgba(43,29,22,0.55)';
    context.fillRect(barX, barY, barW, 10);
    context.fillStyle = PALETTE.grass;
    context.fillRect(barX, barY, (barW * goal) / GOAL_DISTANCE, 10);
    context.fillStyle = PALETTE.tree;
    context.beginPath();
    context.arc(barX + barW + 14, barY + 4, 10, 0, Math.PI * 2);
    context.fill();
    text(levelLabel(state.level), FIELD.width - 24, 18, 28, PALETTE.text, 'right');
    const firstHeart = FIELD.width - 24 - LIVES * (HEART_SIZE + HEART_GAP) + HEART_GAP;
    for (let life = 0; life < LIVES; life += 1) {
      heart(firstHeart + life * (HEART_SIZE + HEART_GAP) + HEART_SIZE / 2, 66, HEART_SIZE / 2, life < state.lives);
    }
    text('Lives', firstHeart - 12, 56, 20, PALETTE.text, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.globalAlpha = 0.92;
    context.fillRect(x, y, PANEL.width, height);
    context.globalAlpha = 1;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. The farmer is coming faster.',
    'Jump the hay, fences and oven. Slide under knives.',
    'Catch corn. Reach the forest 1500 m away to escape.',
    'Space / ↑ / tap: jump.  ↓ / tap low: slide.  P: pause.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits. The oven stays hot.'];
  const OVER_LINES = ['', ''];
  const ESCAPED_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, elapsed) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('Turkey Run', TITLE_LINES, 'Press Space or tap to start');
      return;
    }
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Caught for dinner', OVER_LINES, 'Press Space or tap to run again');
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = finalLabel(state.score);
      ESCAPED_LINES[1] = timeLabel(`${Math.floor(state.elapsed)}s`);
      ESCAPED_LINES[2] = bestLabel(best);
      drawPanel('You escaped!', ESCAPED_LINES, 'Press Space or tap to run again');
    }
    // The HUD goes last so drifting clouds never cover the lives or the level.
    drawHud(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
