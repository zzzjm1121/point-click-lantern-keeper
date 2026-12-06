// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world, clicking the same hotspots and inventory slots a player
// would, so the frame is what a short game really looks like — and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { inventorySlots } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/** The most steps one walk-and-use is allowed to take (10 seconds of game time). */
const ACTION_STEPS = 600;

function centre(spot) {
  return { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
}

function spotById(world, id) {
  return world.visibleHotspots().find((spot) => spot.id === id) ?? null;
}

/** Click a hotspot and step the world until Maren has arrived and acted. */
function clickHotspot(world, id) {
  const spot = spotById(world, id);
  if (!spot) return;
  world.clickAt(centre(spot).x, centre(spot).y);
  settle(world);
}

/** Click an inventory item to pick it up in hand, then click a hotspot to use it on. */
function useItemOn(world, item, id) {
  const index = world.state.inventory.indexOf(item);
  if (index === -1) return;
  const slots = inventorySlots(Math.max(world.state.inventory.length, 2));
  const slot = slots[index];
  world.clickAt(slot.x + slot.w / 2, slot.y + slot.h / 2);
  clickHotspot(world, id);
}

function settle(world) {
  for (let index = 0; index < ACTION_STEPS; index += 1) {
    world.update(STEP);
    if (world.idle()) return;
  }
}

/** The oil, the chart, the chest and the cat: the story's first half, played straight. */
function playOpening(world) {
  clickHotspot(world, 'oilcan');
  clickHotspot(world, 'matches');
  clickHotspot(world, 'chart');
  clickHotspot(world, 'chest');
  useItemOn(world, 'fish', 'cat');
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best click count to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < 5 / STEP; index += 1) world.update(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  playOpening(world);
  if (name === 'play') {
    // Mid-puzzle: the oil is in the lamp, the wick and the flint are in hand, Brine purrs.
    clickHotspot(world, 'lantern');
    for (let index = 0; index < 1 / STEP; index += 1) world.update(STEP);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // End: oil in, wick in, match struck, the beam wakes over the sea.
  clickHotspot(world, 'lantern');
  clickHotspot(world, 'lantern');
  clickHotspot(world, 'lantern');
  for (let index = 0; index < 2.5 / STEP; index += 1) world.update(STEP);
  return { screen: SCREEN_WIN, best: world.state.clicks };
}
