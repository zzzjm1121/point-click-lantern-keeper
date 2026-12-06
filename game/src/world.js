// The game's rules and state, with no drawing and no browser in it: Maren, the keeper,
// her inventory, the cottage's hotspots, the puzzle chain that lights the lamp, and what
// Brine the cat remembers. The loop drives it through clickAt() and update(); shots.js
// drives the same two calls, so a screenshot is a real game played forward.
import {
  FIELD,
  MAREN,
  TIDE_BELLS,
  HOTSPOT_LANTERN,
  HOTSPOT_CHART,
  HOTSPOT_CHEST,
  HOTSPOT_DOOR,
  HOTSPOT_CAT,
  HOTSPOT_OILCAN,
  HOTSPOT_MATCHES,
  HOTSPOT_WINDOW,
  HOTSPOT_FLINT,
  ITEM_KEY,
  ITEM_LETTER,
  ITEM_OILCAN,
  ITEM_MATCHES,
  ITEM_WICK,
  ITEM_FISH,
  ITEM_FLINT,
} from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_SOLVE = 2;
export const EVENT_WIN = 4;
export const EVENT_DIALOGUE = 8;

export const DIALOGUE_Y = 600;
export const INVENTORY_Y = 660;

/** Where each hotspot lives, what it is called, and where Maren stands to use it. */
const HOTSPOTS = [
  { id: HOTSPOT_WINDOW, label: 'Window — the dark lighthouse', x: 800, y: 80, w: 300, h: 180, walkTo: 950 },
  { id: HOTSPOT_CHART, label: 'Tide chart', x: 150, y: 100, w: 130, h: 170, walkTo: 215 },
  { id: HOTSPOT_DOOR, label: 'Door to the cliff path', x: 30, y: 180, w: 130, h: 410, walkTo: 110 },
  { id: HOTSPOT_OILCAN, label: 'Oil can', x: 630, y: 250, w: 70, h: 80, walkTo: 665 },
  { id: HOTSPOT_MATCHES, label: 'Box of matches', x: 720, y: 270, w: 60, h: 60, walkTo: 750 },
  { id: HOTSPOT_FLINT, label: 'Flint on the shelf', x: 800, y: 278, w: 50, h: 50, walkTo: 825 },
  { id: HOTSPOT_LANTERN, label: 'The brass lantern', x: 555, y: 350, w: 110, h: 120, walkTo: 610 },
  { id: HOTSPOT_CHEST, label: 'Locked sea-chest', x: 880, y: 470, w: 180, h: 120, walkTo: 970 },
  { id: HOTSPOT_CAT, label: 'Brine the cat', x: 1100, y: 500, w: 120, h: 90, walkTo: 1130 },
];

export const ITEM_INFO = {
  [ITEM_KEY]: { name: 'Brass key', icon: 'key' },
  [ITEM_LETTER]: { name: 'Folded letter', icon: 'letter' },
  [ITEM_OILCAN]: { name: 'Oil can', icon: 'oilcan' },
  [ITEM_MATCHES]: { name: 'Matches', icon: 'matches' },
  [ITEM_WICK]: { name: 'Spare wick', icon: 'wick' },
  [ITEM_FISH]: { name: 'Dried fish', icon: 'fish' },
  [ITEM_FLINT]: { name: 'Flint', icon: 'flint' },
};

/** The inventory strip's slot boxes, in logical coordinates. */
export function inventorySlots(count) {
  const slots = [];
  const slot = 52;
  const gap = 8;
  const total = count * slot + (count - 1) * gap;
  let x = (FIELD.width - total) / 2;
  for (let index = 0; index < count; index += 1) {
    slots.push({ x, y: INVENTORY_Y + 4, w: slot, h: slot });
    x += slot + gap;
  }
  return slots;
}

export function createWorld(random) {
  const maren = { x: MAREN.startX, targetX: MAREN.startX, walking: false, facing: 1 };
  const state = {
    maren,
    inventory: [ITEM_KEY, ITEM_LETTER],
    selected: null,
    chartRead: false,
    chestOpen: false,
    catFed: false,
    flintVisible: false,
    oilTaken: false,
    matchesTaken: false,
    flintTaken: false,
    lanternFilled: false,
    lanternWicked: false,
    lanternLit: false,
    won: false,
    clicks: 0,
    time: 0,
    pendingAction: null,
    dialogue: { speaker: 'Maren', line: 'Forty years I kept this light. Tonight is my last night — and the lamp has gone out.' },
    hint: 'Hint: click things to walk to them. The lamp is out — find oil, a wick, and a light.',
    // What Brine remembers, and what Maren has learned: the NPC memory the story runs on.
    memory: [],
  };

  function reset() {
    maren.x = MAREN.startX;
    maren.targetX = MAREN.startX;
    maren.walking = false;
    maren.facing = 1;
    state.inventory = [ITEM_KEY, ITEM_LETTER];
    state.selected = null;
    state.chartRead = false;
    state.chestOpen = false;
    state.catFed = false;
    state.flintVisible = false;
    state.oilTaken = false;
    state.matchesTaken = false;
    state.flintTaken = false;
    state.lanternFilled = false;
    state.lanternWicked = false;
    state.lanternLit = false;
    state.won = false;
    state.clicks = 0;
    state.time = 0;
    state.pendingAction = null;
    state.dialogue = { speaker: 'Maren', line: 'Forty years I kept this light. Tonight is my last night — and the lamp has gone out.' };
    state.hint = 'Hint: click things to walk to them. The lamp is out — find oil, a wick, and a light.';
    state.memory = [];
  }

  function say(speaker, line) {
    state.dialogue = { speaker, line };
  }

  function has(item) {
    return state.inventory.includes(item);
  }

  function take(item) {
    if (!has(item)) state.inventory.push(item);
  }

  function drop(item) {
    const at = state.inventory.indexOf(item);
    if (at !== -1) state.inventory.splice(at, 1);
    if (state.selected === item) state.selected = null;
  }

  function remember(note) {
    if (!state.memory.includes(note)) state.memory.push(note);
  }

  /** Hotspots currently in the room (taken things and the hidden flint are gone). */
  function visibleHotspots() {
    return HOTSPOTS.filter((spot) => {
      if (spot.id === HOTSPOT_OILCAN && state.oilTaken) return false;
      if (spot.id === HOTSPOT_MATCHES && state.matchesTaken) return false;
      if (spot.id === HOTSPOT_FLINT && (!state.flintVisible || state.flintTaken)) return false;
      return true;
    });
  }

  function hotspotAt(x, y) {
    for (const spot of visibleHotspots()) {
      if (x >= spot.x && x < spot.x + spot.w && y >= spot.y && y < spot.y + spot.h) return spot;
    }
    return null;
  }

  /** Maren walks to the spot, then the action runs: walking and using answer at once. */
  function interact(spot) {
    maren.targetX = spot.walkTo;
    maren.walking = true;
    state.pendingAction = spot.id;
  }

  function walkTo(x) {
    maren.targetX = Math.min(1200, Math.max(90, x));
    maren.walking = true;
    state.pendingAction = null;
  }

  /** A click anywhere in the room: inventory first, then a hotspot, then the floor. */
  function clickAt(x, y) {
    state.clicks += 1;
    if (y >= INVENTORY_Y) {
      const slots = inventorySlots(Math.max(state.inventory.length, 2));
      for (let index = 0; index < state.inventory.length; index += 1) {
        const slot = slots[index];
        if (x >= slot.x && x < slot.x + slot.w && y >= slot.y && y < slot.y + slot.h) {
          const item = state.inventory[index];
          state.selected = state.selected === item ? null : item;
          if (state.selected) say('Maren', `${ITEM_INFO[item].name} — in hand. Click something to use it on.`);
          return EVENT_DIALOGUE;
        }
      }
      state.selected = null;
      return 0;
    }
    if (y >= DIALOGUE_Y) return 0;
    const spot = hotspotAt(x, y);
    if (spot) {
      interact(spot);
      return EVENT_DIALOGUE;
    }
    walkTo(x);
    return 0;
  }

  function lightTheLamp(withWhat) {
    state.lanternLit = true;
    state.won = true;
    state.selected = null;
    say('Maren', `The ${withWhat} catches — the wick takes, the glass warms, and the beam wakes over the black water.`);
    state.hint = 'The light is lit. The sea will find its way home tonight.';
    return EVENT_WIN;
  }

  function useOnLantern() {
    const item = state.selected;
    if (item === ITEM_OILCAN) {
      if (state.lanternFilled) { say('Maren', 'The lamp is full already — oil would only spill.'); return EVENT_DIALOGUE; }
      state.lanternFilled = true;
      drop(ITEM_OILCAN);
      say('Maren', 'Oil, glug by glug, up to the line my father painted. Now it needs a wick.');
      state.hint = has(ITEM_WICK)
        ? 'Hint: the wick is in your satchel — fit it to the lamp.'
        : 'Hint: the lamp is full. It still needs a wick — the sea-chest, perhaps?';
      return EVENT_SOLVE;
    }
    if (item === ITEM_WICK) {
      if (!state.lanternFilled) { say('Maren', 'A dry wick in a dry lamp is only string. Oil first.'); return EVENT_DIALOGUE; }
      if (state.lanternWicked) { say('Maren', 'The wick is already seated.'); return EVENT_DIALOGUE; }
      state.lanternWicked = true;
      drop(ITEM_WICK);
      say('Maren', 'The spare wick seats true, trimmed to a finger’s width. Now — a light.');
      state.hint = 'Hint: oil and wick are ready. Light it — matches, or the flint if Brine helped.';
      return EVENT_SOLVE;
    }
    if (item === ITEM_MATCHES || item === ITEM_FLINT) {
      if (!state.lanternFilled) { say('Maren', 'Strike all you like — a dry lamp will not burn. It needs oil first.'); return EVENT_DIALOGUE; }
      if (!state.lanternWicked) { say('Maren', 'The flame has nothing to catch. It needs a wick first.'); return EVENT_DIALOGUE; }
      return lightTheLamp(item === ITEM_MATCHES ? 'match' : 'flint spark');
    }
    if (item === ITEM_FISH) { state.selected = null; say('Maren', 'Brine would like that far more than the lamp would.'); return EVENT_DIALOGUE; }
    if (item === ITEM_KEY) { state.selected = null; say('Maren', 'No keyhole on a lamp, keeper. The key is for something else — or nothing at all.'); return EVENT_DIALOGUE; }
    if (item === ITEM_LETTER) {
      state.selected = null;
      say('Maren', 'The letter, read once more by lamplight: "Keep the light, Maren. The sea keeps its promises."');
      return EVENT_DIALOGUE;
    }
    return useLanternBare();
  }

  /** Clicking the lamp with empty hands does the next needed step, if Maren carries it. */
  function useLanternBare() {
    if (!state.lanternFilled && has(ITEM_OILCAN)) {
      state.selected = ITEM_OILCAN;
      return useOnLantern();
    }
    if (state.lanternFilled && !state.lanternWicked && has(ITEM_WICK)) {
      state.selected = ITEM_WICK;
      return useOnLantern();
    }
    if (state.lanternFilled && state.lanternWicked && (has(ITEM_MATCHES) || has(ITEM_FLINT))) {
      state.selected = has(ITEM_MATCHES) ? ITEM_MATCHES : ITEM_FLINT;
      return useOnLantern();
    }
    if (!state.lanternFilled) {
      say('Maren', 'The lamp is dry as bone. Oil — the can on the shelf — then a wick, then a light.');
      return EVENT_DIALOGUE;
    }
    if (!state.lanternWicked) {
      say('Maren', 'Full of oil, but the old wick burned down to nothing. A spare wick — the sea-chest, perhaps?');
      return EVENT_DIALOGUE;
    }
    say('Maren', 'Oil and wick, ready and waiting. Only a light is missing now.');
    return EVENT_DIALOGUE;
  }

  /** The action Maren performs when she arrives at a hotspot. */
  function perform(id) {
    let events = EVENT_DIALOGUE;
    if (id === HOTSPOT_LANTERN) {
      events = state.selected ? useOnLantern() : useLanternBare();
    } else if (id === HOTSPOT_CHART) {
      state.chartRead = true;
      remember('The tide turns at the third bell.');
      if (state.chestOpen) {
        say('Maren', 'The chart again: "The tide turns at the third bell." The third bell has come and gone — and the sea gave back what it took.');
      } else {
        say('Maren', 'The tide chart, in my father’s hand: "The tide turns at the third bell — and the sea gives back what it took." Three bells. Three dials on the chest.');
      }
      state.hint = 'Hint: three bells — the sea-chest has three brass dials.';
    } else if (id === HOTSPOT_CHEST) {
      if (state.chestOpen) {
        say('Maren', 'Empty now but for the smell of salt and old rope.');
      } else if (!state.chartRead) {
        say('Maren', 'Locked. Three brass dials, and no keyhole. The combination is written somewhere in this room — I can feel it.');
        state.hint = 'Hint: the chest wants a combination. Something in this room knows it.';
      } else if (state.selected === ITEM_KEY) {
        openChest();
        say('Maren', 'No keyhole — three dials instead. The chart said three bells. I turn them: one… two… three — and the lid sighs open. Inside: a spare wick, and a dried fish. The sea gives back what it took.');
        events = EVENT_SOLVE;
      } else {
        openChest();
        say('Maren', 'Three dials. The chart said the tide turns at the third bell. I turn them: one… two… three — and the lid sighs open. Inside: a spare wick, and a dried fish. The sea gives back what it took.');
        events = EVENT_SOLVE;
      }
    } else if (id === HOTSPOT_CAT) {
      if (state.selected === ITEM_FISH) {
        drop(ITEM_FISH);
        state.catFed = true;
        state.flintVisible = true;
        remember('Brine was fed the dried fish, and knocked the flint off the shelf in thanks.');
        say('Brine', '"Mrrp." She takes the fish, eats like a queen — then bats the flint off the shelf at my feet, purring. A cat’s thank-you.');
        state.hint = 'Hint: Brine knocked the flint down. Take it — a light is a light.';
        events = EVENT_SOLVE;
      } else if (!state.catFed) {
        say('Brine', '"Mrrp?" One green eye, one ear back. She smells the fish in the chest — cats always know.');
        state.hint = 'Hint: Brine wants the fish. The chest, perhaps?';
      } else {
        say('Brine', '"Purrr." She winds around my ankles and does not let me pass without a stroke. She remembers the fish — and so do I.');
      }
    } else if (id === HOTSPOT_OILCAN) {
      state.oilTaken = true;
      take(ITEM_OILCAN);
      say('Maren', 'The oil can — half full, and half is enough. The lamp drinks first tonight.');
      state.hint = 'Hint: oil in hand. The lamp still needs a wick — and something to open the sea-chest with.';
      events = EVENT_PICKUP;
    } else if (id === HOTSPOT_MATCHES) {
      state.matchesTaken = true;
      take(ITEM_MATCHES);
      say('Maren', 'Matches, dry as tinder. Forty years, and I still strike them on the first try. Mostly.');
      events = EVENT_PICKUP;
    } else if (id === HOTSPOT_FLINT) {
      state.flintTaken = true;
      take(ITEM_FLINT);
      say('Maren', 'The flint — cold, grey, and certain. Brine knew what she was doing.');
      events = EVENT_PICKUP;
    } else if (id === HOTSPOT_DOOR) {
      if (state.lanternLit) say('Maren', 'The cliff path, and beyond it the tower, lit and waiting. My last walk as keeper.');
      else say('Maren', 'The door to the cliff path. Not until the lamp is lit — the tower comes first, always.');
    } else if (id === HOTSPOT_WINDOW) {
      if (state.lanternLit) say('Maren', 'Through the glass: my beam, sweeping the black water, slow as a blessing.');
      else say('Maren', 'The lighthouse stands dark against the dusk. Forty years, and tonight it waits on me.');
    }
    if (state.selected && id !== HOTSPOT_LANTERN && id !== HOTSPOT_CAT) {
      // An item held against anything else is simply put away; nothing dead-ends.
      state.selected = null;
    }
    return events;
  }

  function openChest() {
    state.chestOpen = true;
    take(ITEM_WICK);
    take(ITEM_FISH);
    state.hint = 'Hint: wick and fish found. The lamp needs the wick; Brine would like the fish.';
  }

  /** One fixed step: Maren walks, and the pending action fires when she arrives. */
  function update(dt) {
    state.time += dt;
    if (!maren.walking) return 0;
    const distance = maren.targetX - maren.x;
    const step = MAREN.speed * dt;
    if (Math.abs(distance) <= step) {
      maren.x = maren.targetX;
      maren.walking = false;
      if (state.pendingAction) {
        const action = state.pendingAction;
        state.pendingAction = null;
        return perform(action);
      }
      return 0;
    }
    maren.x += Math.sign(distance) * step;
    maren.facing = Math.sign(distance);
    return 0;
  }

  /** True when Maren is standing still with nothing left to do. */
  function idle() {
    return !maren.walking && state.pendingAction === null;
  }

  reset();
  return { state, reset, clickAt, update, idle, visibleHotspots, hotspotAt, inventorySlots };
}
