// All painting: the cottage at dusk, the sea and the dark tower through the window,
// Maren and Brine, the hotspots that glow when they can be used, the dialogue bar and
// the inventory strip. Nothing here knows the rules; it only paints the world's state.
import { FIELD, PALETTE, FONT, FONT_UI, TIDE_BELLS } from './config.js';
import { DIALOGUE_Y, INVENTORY_Y, ITEM_INFO, inventorySlots } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';

const DIALOGUE_H = 58;
const INVENTORY_H = 60;

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** The lighthouse tower, painted wherever the window shows it. */
  function paintLighthouse(x, baseY, height, time, lit) {
    const top = baseY - height;
    const taper = 14;
    ctx.fillStyle = '#232a3d';
    ctx.beginPath();
    ctx.moveTo(x - 16, baseY);
    ctx.lineTo(x - 16 + taper, top + 34);
    ctx.lineTo(x + 16 - taper, top + 34);
    ctx.lineTo(x + 16, baseY);
    ctx.closePath();
    ctx.fill();
    // Pale bands, worn by salt.
    ctx.fillStyle = 'rgba(232, 220, 192, 0.16)';
    ctx.fillRect(x - 13, baseY - height * 0.45, 26, 10);
    ctx.fillRect(x - 11, baseY - height * 0.7, 22, 8);
    // The lamp room.
    ctx.fillStyle = '#141a2a';
    ctx.fillRect(x - 13, top, 26, 34);
    if (lit) {
      const glow = ctx.createRadialGradient(x, top + 17, 2, x, top + 17, 60);
      glow.addColorStop(0, 'rgba(255, 223, 138, 0.95)');
      glow.addColorStop(1, 'rgba(255, 223, 138, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 60, top - 43, 120, 120);
      ctx.fillStyle = PALETTE.flame;
      ctx.fillRect(x - 9, top + 6, 18, 20);
      const beamAngle = -0.5 + 0.45 * Math.sin(time * 0.5);
      ctx.save();
      ctx.translate(x, top + 17);
      ctx.rotate(beamAngle);
      const beam = ctx.createLinearGradient(0, 0, 420, 0);
      beam.addColorStop(0, 'rgba(255, 223, 138, 0.5)');
      beam.addColorStop(1, 'rgba(255, 223, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(420, -46);
      ctx.lineTo(420, 46);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#0c1020';
      ctx.fillRect(x - 9, top + 6, 18, 20);
    }
    ctx.fillStyle = '#141a2a';
    ctx.beginPath();
    ctx.moveTo(x - 15, top);
    ctx.lineTo(x, top - 12);
    ctx.lineTo(x + 15, top);
    ctx.closePath();
    ctx.fill();
  }

  function paintWall() {
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, 0, FIELD.width, 470);
    ctx.fillStyle = PALETTE.wallDark;
    ctx.fillRect(0, 0, FIELD.width, 470);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, 0, FIELD.width, 470);
    ctx.globalAlpha = 1;
    // Plank seams and a warm wash near the lamp.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 58; y < 470; y += 58) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    const wash = ctx.createRadialGradient(610, 400, 20, 610, 400, 420);
    wash.addColorStop(0, 'rgba(255, 196, 107, 0.10)');
    wash.addColorStop(1, 'rgba(255, 196, 107, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, FIELD.width, 470);
    // Floor: boards running away from the door.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 470, FIELD.width, 130);
    ctx.fillStyle = PALETTE.floorDark;
    ctx.fillRect(0, 470, FIELD.width, 8);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    for (let x = 40; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 470);
      ctx.lineTo(x - 24, 600);
      ctx.stroke();
    }
  }

  function paintWindow(state) {
    const x = 800;
    const y = 80;
    const w = 300;
    const h = 180;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#2c3a66');
    sky.addColorStop(0.6, '#8a5a4a');
    sky.addColorStop(1, '#c97e46');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PALETTE.seaDeep;
    ctx.fillRect(x, y + 128, w, h - 128);
    ctx.strokeStyle = 'rgba(255, 220, 160, 0.3)';
    ctx.lineWidth = 2;
    for (let index = 0; index < 4; index += 1) {
      const wy = y + 138 + index * 10;
      const off = Math.sin(state.time * 0.8 + index * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(x + 12 + off, wy);
      ctx.quadraticCurveTo(x + w / 2, wy - 3, x + w - 12 + off, wy);
      ctx.stroke();
    }
    paintLighthouse(x + 235, y + 128, 108, state.time, state.lanternLit);
    ctx.restore();
    // Frame, mullions and sill.
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x - 10, y - 10, w + 20, 12);
    ctx.fillRect(x - 10, y + h - 2, w + 20, 12);
    ctx.fillRect(x - 10, y - 10, 12, h + 20);
    ctx.fillRect(x + w - 2, y - 10, 12, h + 20);
    ctx.fillRect(x + w / 2 - 4, y, 8, h);
    ctx.fillRect(x, y + h / 2 - 4, w, 8);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(x - 16, y + h + 8, w + 32, 10);
  }

  function paintChart(state) {
    const x = 150;
    const y = 100;
    const w = 130;
    const h = 170;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#c9b892';
    ctx.fillRect(-w / 2 + 4, -h / 2 + 4, w, h);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('TIDE CHART', 0, -h / 2 + 26);
    ctx.strokeStyle = '#5a7a96';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = -w / 2 + 12; px <= w / 2 - 12; px += 4) {
      const py = -10 + Math.sin((px + w / 2) / 18) * 14 + Math.sin((px + w / 2) / 7) * 4;
      if (px === -w / 2 + 12) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = '#8a5a3a';
    ctx.beginPath();
    for (let px = -w / 2 + 12; px <= w / 2 - 12; px += 4) {
      const py = 22 + Math.cos((px + w / 2) / 15) * 8;
      if (px === -w / 2 + 12) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('turns at the', 0, h / 2 - 44);
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(state.chartRead ? `${TIDE_BELLS}rd BELL` : '— BELL', 0, h / 2 - 22);
    ctx.restore();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function paintDoor() {
    const x = 30;
    const y = 180;
    const w = 130;
    const h = 410;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x - 6, y - 6, w + 12, h + 6);
    ctx.fillStyle = PALETTE.wood;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + 40);
    ctx.quadraticCurveTo(x + w / 2, y - 34, x + w, y + 40);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let py = y + 90; py < y + h; py += 80) {
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(x + w - 22, y + 230, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(x + w - 22, y + 230, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function paintShelf(state) {
    const x = 620;
    const y = 300;
    const w = 250;
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x, y + 12, w, 5);
    if (!state.oilTaken) paintOilCan(648, y - 52);
    if (!state.matchesTaken) paintMatches(730, y - 34);
    if (state.flintVisible && !state.flintTaken) paintFlint(806, y - 26);
  }

  function paintOilCan(x, y) {
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(x, y, 44, 52);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 3, y + 3, 38, 46);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.moveTo(x + 44, y + 8);
    ctx.lineTo(x + 60, y - 6);
    ctx.lineTo(x + 64, y + 2);
    ctx.lineTo(x + 44, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a5a20';
    ctx.fillRect(x + 8, y + 20, 28, 14);
  }

  function paintMatches(x, y) {
    ctx.fillStyle = '#8a2f24';
    ctx.fillRect(x, y, 46, 30);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(x + 4, y + 4, 38, 22);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 9px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('MATCHES', x + 23, y + 18);
  }

  function paintFlint(x, y) {
    ctx.fillStyle = '#5a5a60';
    ctx.beginPath();
    ctx.moveTo(x, y + 22);
    ctx.lineTo(x + 10, y);
    ctx.lineTo(x + 30, y + 4);
    ctx.lineTo(x + 36, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a8a92';
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x + 18, y + 8);
    ctx.lineTo(x + 12, y + 16);
    ctx.closePath();
    ctx.fill();
  }

  function paintTable(state) {
    const x = 470;
    const topY = 440;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x + 14, topY + 16, 14, 134);
    ctx.fillRect(x + 252, topY + 16, 14, 134);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x, topY, 280, 16);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(x, topY, 280, 5);
    paintLantern(560, 352, state);
  }

  function paintLantern(x, y, state) {
    const lit = state.lanternLit;
    if (lit) {
      const flicker = 0.85 + 0.15 * Math.sin(state.time * 9) * Math.sin(state.time * 5.3);
      const glow = ctx.createRadialGradient(x + 50, y + 55, 6, x + 50, y + 55, 150 * flicker);
      glow.addColorStop(0, 'rgba(255, 196, 107, 0.5)');
      glow.addColorStop(1, 'rgba(255, 196, 107, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 110, y - 110, 320, 320);
    }
    // Body: brass cage, glass, cap and ring.
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(x + 18, y, 64, 10);
    ctx.fillRect(x + 18, y + 78, 64, 10);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 22, y + 10, 56, 68);
    ctx.fillStyle = lit ? PALETTE.flame : '#2a2f3d';
    ctx.fillRect(x + 28, y + 16, 44, 56);
    if (lit) {
      const flame = 0.9 + 0.1 * Math.sin(state.time * 11);
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(x + 50, y + 52, 7 * flame, 14 * flame, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 10);
    ctx.lineTo(x + 22, y + 78);
    ctx.moveTo(x + 78, y + 10);
    ctx.lineTo(x + 78, y + 78);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 50, y - 2, 16, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(x + 50, y + 88, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function paintChest(state) {
    const x = 880;
    const y = 470;
    const w = 180;
    const h = 120;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PALETTE.wood;
    if (state.chestOpen) {
      ctx.save();
      ctx.translate(x, y + 6);
      ctx.rotate(-0.5);
      ctx.fillRect(0, -26, w, 26);
      ctx.restore();
      ctx.fillStyle = '#1a120a';
      ctx.fillRect(x + 10, y + 6, w - 20, 26);
    } else {
      ctx.fillRect(x, y, w, 30);
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(x + w / 2 - 14, y + 12, 28, 22);
      ctx.fillStyle = PALETTE.brassDark;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 20, 4, 0, Math.PI * 2);
      ctx.fill();
      // Three brass dials.
      for (let index = 0; index < 3; index += 1) {
        ctx.fillStyle = PALETTE.brass;
        ctx.beginPath();
        ctx.arc(x + 52 + index * 38, y + 52, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.brassDark;
        ctx.font = `bold 11px ${FONT_UI}`;
        ctx.textAlign = 'center';
        ctx.fillText(state.chartRead ? String(index + 1) : '·', x + 52 + index * 38, y + 56);
      }
    }
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(x, y + 34, w, 8);
    ctx.fillRect(x, y + 88, w, 8);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 60);
    ctx.lineTo(x + w, y + 60);
    ctx.stroke();
  }

  function paintCat(state) {
    const x = 1100;
    const y = 500;
    const tail = Math.sin(state.time * 1.4) * 6;
    ctx.fillStyle = '#2e2a33';
    // Tail, curled and flicking.
    ctx.beginPath();
    ctx.moveTo(x + 96, y + 78);
    ctx.quadraticCurveTo(x + 128, y + 70 + tail, x + 118, y + 34 + tail);
    ctx.quadraticCurveTo(x + 108, y + 62, x + 92, y + 66);
    ctx.closePath();
    ctx.fill();
    // Body, curled around the paws.
    ctx.beginPath();
    ctx.ellipse(x + 56, y + 62, 52, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head with ears.
    ctx.beginPath();
    ctx.arc(x + 30, y + 30, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 14);
    ctx.lineTo(x + 18, y - 6);
    ctx.lineTo(x + 28, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 34, y + 10);
    ctx.lineTo(x + 44, y - 6);
    ctx.lineTo(x + 50, y + 14);
    ctx.closePath();
    ctx.fill();
    // One green eye, watching.
    ctx.fillStyle = '#9fd67a';
    ctx.beginPath();
    ctx.arc(x + 24, y + 28, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + 24, y + 28, 1.8, 0, Math.PI * 2);
    ctx.fill();
    if (state.catFed) {
      ctx.fillStyle = '#c9b892';
      ctx.font = `13px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('purrr…', x + 58, y + 8);
    }
  }

  function paintMaren(state) {
    const maren = state.maren;
    const x = maren.x;
    const feetY = FIELD.floorY;
    const bob = maren.walking ? Math.sin(state.time * 12) * 2 : Math.sin(state.time * 1.6) * 0.8;
    const top = feetY - 110 + bob;
    ctx.save();
    ctx.translate(x, 0);
    if (maren.facing < 0) ctx.scale(-1, 1);
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, feetY + 2, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dress and shawl: one readable silhouette.
    ctx.fillStyle = '#5d3a4a';
    ctx.beginPath();
    ctx.moveTo(-24, feetY);
    ctx.lineTo(-14, top + 46);
    ctx.lineTo(14, top + 46);
    ctx.lineTo(24, feetY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a4a5e';
    ctx.beginPath();
    ctx.moveTo(-20, top + 48);
    ctx.lineTo(0, top + 26);
    ctx.lineTo(20, top + 48);
    ctx.lineTo(12, top + 62);
    ctx.lineTo(-12, top + 62);
    ctx.closePath();
    ctx.fill();
    // Arm, holding a small hand-lantern when the lamp is lit.
    ctx.strokeStyle = '#e8c9a8';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, top + 44);
    ctx.lineTo(24, top + 58);
    ctx.stroke();
    if (state.lanternLit) {
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(20, top + 58, 12, 16);
      ctx.fillStyle = PALETTE.flame;
      ctx.fillRect(23, top + 62, 6, 8);
    }
    // Head, grey hair in a bun.
    ctx.fillStyle = '#e8c9a8';
    ctx.beginPath();
    ctx.arc(0, top + 14, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfc4b8';
    ctx.beginPath();
    ctx.arc(0, top + 8, 14, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-2, top - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** The three story hotspots always shimmer a little, so they read as usable. */
  function paintHotspotGlimmers(state, time) {
    const glimmer = (x, y) => {
      const pulse = 0.35 + 0.3 * Math.sin(time * 2.4 + x);
      ctx.fillStyle = `rgba(255, 196, 107, ${pulse})`;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 223, 138, 0.9)';
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    };
    glimmer(610, 352);
    glimmer(215, 96);
    if (!state.chestOpen) glimmer(970, 466);
    if (!state.oilTaken) glimmer(665, 246);
    if (!state.matchesTaken) glimmer(750, 266);
  }

  function paintHoverGlow(spot, time) {
    if (!spot) return;
    const pulse = 0.45 + 0.25 * Math.sin(time * 5);
    ctx.strokeStyle = `rgba(255, 196, 107, ${pulse})`;
    ctx.lineWidth = 3;
    roundedRect(ctx, spot.x - 6, spot.y - 6, spot.w + 12, spot.h + 12, 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 196, 107, 0.10)';
    roundedRect(ctx, spot.x - 6, spot.y - 6, spot.w + 12, spot.h + 12, 10);
    ctx.fill();
    ctx.font = `bold 15px ${FONT_UI}`;
    const labelWidth = ctx.measureText(spot.label).width + 20;
    const lx = Math.min(Math.max(spot.x + spot.w / 2 - labelWidth / 2, 8), FIELD.width - labelWidth - 8);
    const ly = Math.max(spot.y - 34, 8);
    ctx.fillStyle = 'rgba(24, 16, 10, 0.9)';
    roundedRect(ctx, lx, ly, labelWidth, 26, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.title;
    ctx.textAlign = 'center';
    ctx.fillText(spot.label, lx + labelWidth / 2, ly + 18);
  }

  function paintItemIcon(item, x, y, size) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(size / 48, size / 48);
    ctx.translate(-24, -24);
    if (item === 'brass-key') {
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(16, 24, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(24, 24);
      ctx.lineTo(40, 24);
      ctx.moveTo(36, 24);
      ctx.lineTo(36, 30);
      ctx.moveTo(40, 24);
      ctx.lineTo(40, 30);
      ctx.stroke();
    } else if (item === 'letter') {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(8, 12, 32, 24);
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(12, 20);
      ctx.lineTo(36, 20);
      ctx.moveTo(12, 26);
      ctx.lineTo(30, 26);
      ctx.moveTo(12, 32);
      ctx.lineTo(26, 32);
      ctx.stroke();
      ctx.fillStyle = '#8a2f24';
      ctx.beginPath();
      ctx.arc(34, 32, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (item === 'oil-can') {
      paintOilCan(-2, 0);
    } else if (item === 'matches') {
      paintMatches(0, 8);
    } else if (item === 'wick') {
      ctx.strokeStyle = '#d8c9a8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(24, 26, 12, 0.6, Math.PI * 2 - 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(36, 26);
      ctx.lineTo(40, 12);
      ctx.stroke();
    } else if (item === 'fish') {
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath();
      ctx.ellipse(24, 26, 15, 7, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(38, 20);
      ctx.lineTo(46, 14);
      ctx.lineTo(46, 30);
      ctx.lineTo(38, 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(13, 24, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (item === 'flint') {
      paintFlint(6, 10);
    }
    ctx.restore();
  }

  function paintDialogue(state) {
    ctx.fillStyle = PALETTE.dialogueBg;
    ctx.fillRect(0, DIALOGUE_Y, FIELD.width, DIALOGUE_H);
    ctx.fillStyle = PALETTE.dialogueBorder;
    ctx.fillRect(0, DIALOGUE_Y, FIELD.width, 2);
    ctx.fillStyle = PALETTE.title;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${state.dialogue.speaker}:`, 24, DIALOGUE_Y + 24);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT}`;
    const lines = wrapText(ctx, state.dialogue.line, FIELD.width - 240);
    lines.slice(0, 2).forEach((line, index) => {
      ctx.fillText(line, 120, DIALOGUE_Y + 24 + index * 20);
    });
    // The hint rides as a small pill at the top of the room, clear of the dialogue.
    ctx.font = `italic 13px ${FONT}`;
    const hintWidth = ctx.measureText(state.hint).width + 24;
    const hintX = (FIELD.width - hintWidth) / 2;
    ctx.fillStyle = 'rgba(24, 16, 10, 0.75)';
    roundedRect(ctx, hintX, 10, hintWidth, 24, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'center';
    ctx.fillText(state.hint, FIELD.width / 2, 27);
  }

  function paintInventory(state, hover) {
    ctx.fillStyle = PALETTE.inventoryBg;
    ctx.fillRect(0, INVENTORY_Y, FIELD.width, INVENTORY_H);
    ctx.fillStyle = PALETTE.dialogueBorder;
    ctx.fillRect(0, INVENTORY_Y, FIELD.width, 2);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText('SATCHEL', 24, INVENTORY_Y + 34);
    const slots = inventorySlots(Math.max(state.inventory.length, 2));
    state.inventory.forEach((item, index) => {
      const slot = slots[index];
      ctx.fillStyle = PALETTE.slotBg;
      roundedRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
      ctx.fill();
      ctx.strokeStyle = state.selected === item ? PALETTE.brass : PALETTE.slotBorder;
      ctx.lineWidth = state.selected === item ? 3 : 1.5;
      roundedRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
      ctx.stroke();
      paintItemIcon(item, slot.x + 4, slot.y + 2, 44);
    });
    for (let index = state.inventory.length; index < slots.length; index += 1) {
      const slot = slots[index];
      ctx.strokeStyle = 'rgba(107, 74, 47, 0.5)';
      ctx.setLineDash([4, 4]);
      roundedRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT_UI}`;
    ctx.textAlign = 'right';
    const selectedName = state.selected ? ITEM_INFO[state.selected].name : 'Click an item, then click where to use it.';
    ctx.fillText(selectedName, FIELD.width - 24, INVENTORY_Y + 34);
    if (hover && hover.inside && hover.y >= INVENTORY_Y) {
      state.inventory.forEach((item, index) => {
        const slot = slots[index];
        if (hover.x >= slot.x && hover.x < slot.x + slot.w && hover.y >= slot.y && hover.y < slot.y + slot.h) {
          ctx.font = `bold 13px ${FONT_UI}`;
          const labelWidth = ctx.measureText(ITEM_INFO[item].name).width + 20;
          ctx.fillStyle = 'rgba(24, 16, 10, 0.9)';
          roundedRect(ctx, slot.x + slot.w / 2 - labelWidth / 2, slot.y - 30, labelWidth, 24, 7);
          ctx.fill();
          ctx.fillStyle = PALETTE.title;
          ctx.textAlign = 'center';
          ctx.fillText(ITEM_INFO[item].name, slot.x + slot.w / 2, slot.y - 13);
        }
      });
    }
  }

  function paintScene(state, hoverSpot) {
    paintWall();
    paintWindow(state);
    paintChart(state);
    paintDoor();
    paintShelf(state);
    paintTable(state);
    paintChest(state);
    paintCat(state);
    paintMaren(state);
    paintHotspotGlimmers(state, state.time);
    paintHoverGlow(hoverSpot, state.time);
  }

  function paintTitle(state) {
    ctx.fillStyle = 'rgba(10, 8, 18, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, DIALOGUE_Y);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.title;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText("The Lantern Keeper's", FIELD.width / 2, 150);
    ctx.fillText('Last Night', FIELD.width / 2, 212);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 20px ${FONT}`;
    ctx.fillText('A point-and-click tale of one lamp, one cat, and the sea', FIELD.width / 2, 252);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.fillStyle = `rgba(255, 217, 138, ${pulse})`;
    ctx.font = `bold 22px ${FONT_UI}`;
    ctx.fillText('— Click to begin —', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT_UI}`;
    ctx.fillText('Click a thing to walk to it · Click an item, then click where to use it · Esc pauses · R restarts', FIELD.width / 2, 566);
  }

  function paintWin(state, best) {
    const beamAngle = -0.35 + 0.3 * Math.sin(state.time * 0.4);
    ctx.save();
    ctx.translate(1035, 140);
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, 0, 900, 0);
    beam.addColorStop(0, 'rgba(255, 223, 138, 0.35)');
    beam.addColorStop(1, 'rgba(255, 223, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(900, -120);
    ctx.lineTo(900, 120);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(10, 8, 18, 0.35)';
    ctx.fillRect(0, 0, FIELD.width, DIALOGUE_Y);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.title;
    ctx.font = `bold 46px ${FONT}`;
    ctx.fillText('The Light Is Lit', FIELD.width / 2, 130);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 19px ${FONT}`;
    ctx.fillText('The beam sweeps the black water, slow as a blessing.', FIELD.width / 2, 168);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    ctx.fillText(`Lit in ${state.clicks} clicks${best ? ` · fewest yet: ${best}` : ''} — click to play again`, FIELD.width / 2, 566);
  }

  function paintPaused() {
    ctx.fillStyle = 'rgba(10, 8, 18, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, DIALOGUE_Y);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.title;
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText('Paused', FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `17px ${FONT_UI}`;
    ctx.fillText('Esc or click to carry on · R to start over', FIELD.width / 2, 340);
  }

  /** Paint one frame. `hoverSpot` is the hotspot under the pointer, or null. */
  function draw(state, screen, hoverSpot, hover, best) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    paintScene(state, screen === SCREEN_PLAY || screen === SCREEN_PAUSED ? hoverSpot : null);
    if (screen === SCREEN_TITLE) paintTitle(state);
    else if (screen === SCREEN_WIN) paintWin(state, best);
    else if (screen === SCREEN_PAUSED) paintPaused();
    paintDialogue(state);
    paintInventory(state, hover);
  }

  resize();
  window.addEventListener('resize', resize);

  return { draw, resize };
}
