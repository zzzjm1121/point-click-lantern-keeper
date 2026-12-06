// Boot and the one loop: a click is read every frame, Maren walks in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between four screens:
// title, play, paused and win.
//
// ?seed=N fixes the sea and the cat. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { BEST_KEY, STEP, TEXT } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_PICKUP, EVENT_SOLVE, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best count then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, null, null, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => {
    const rect = canvas.getBoundingClientRect();
    return { x: (x / rect.width) * 1280, y: (y / rect.height) * 720 };
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each line.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${TEXT.intro}`);
  }

  function endGame() {
    screen = SCREEN_WIN;
    if (best === 0 || world.state.clicks < best) {
      best = world.state.clicks;
      saveBest(best);
    }
    audio.win();
    announce(`The light is lit. ${world.state.dialogue.line}`);
  }

  function playEvents(events) {
    if (events & EVENT_WIN) endGame();
    else if (events & EVENT_SOLVE) audio.solve();
    else if (events & EVENT_PICKUP) audio.pickup();
    else if (events) audio.click();
    if (events) announce(`${world.state.dialogue.speaker}: ${world.state.dialogue.line}`);
  }

  function handleClick(point) {
    if (!point) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_WIN) {
      audio.click();
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen === SCREEN_PLAY) playEvents(world.clickAt(point.x, point.y));
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (input.takeMuteToggle()) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_WIN) {
      world.update(STEP);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const events = world.update(STEP);
    if (events) playEvents(events);
  }

  function updateCursor() {
    const hover = input.hover();
    let pointer = false;
    if (screen === SCREEN_PLAY && hover.inside) {
      if (hover.y < 600 && world.hotspotAt(hover.x, hover.y)) pointer = true;
      if (hover.y >= 660) pointer = true;
    }
    canvas.style.cursor = pointer ? 'pointer' : 'default';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick(input.takeClick());
    updateCursor();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
      if (screen === SCREEN_WIN) break;
    }
    const hover = input.hover();
    const hoverSpot = screen === SCREEN_PLAY && hover.inside && hover.y < 600
      ? world.hotspotAt(hover.x, hover.y)
      : null;
    renderer.draw(world.state, screen, hoverSpot, hover, best);
  }

  // Leaving the tab pauses a running game rather than letting the lamp wait unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce(`${TEXT.title}. ${TEXT.clickToBegin}.`);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
