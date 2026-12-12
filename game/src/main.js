import { makeRng, uidCounter } from './rng.js';
import { createInput, pointInRect, pointInCircle } from './input.js';
import { W, H, clear, drawBackground, drawTopHud, drawTitle, drawPlayer, drawEnemy, drawCard, drawEnergy, drawPileCounters, drawEndTurnButton, drawPanel, drawText } from './render.js';
import { drawMapScreen } from './render_map.js';
import { drawRewardScreen, drawRestScreen, drawUpgradePicker, drawTreasureScreen, drawDefeat, drawVictory } from './ui.js';
import { startRun, beginCombat, playCard, endPlayerTurn, pickReward, healPlayer } from './combat.js';
import { generateMap, canSelectNode, markNodeDone, getNode, computeNodePositions } from './map.js';
import { upgradeCard } from './cards.js';
import { prepareShot, getQuery } from './demo.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

function parseQuery() {
  const p = new URLSearchParams(location.search);
  return {
    shot: p.get('shot') || '',
    seed: parseInt(p.get('seed') || '7', 10) || 7,
  };
}

const query = parseQuery();

const state = {
  seed: query.seed,
  rng: makeRng(query.seed),
  nextUid: uidCounter(),
  tick: 0,
  screen: 'title',
  player: { hp: 72, maxHp: 72, block: 0, weak: 0, vuln: 0, strength: 0, deck: [] },
  map: null,
  combat: null,
  rewards: null,
  rest: null,
  treasure: null,
  hover: null,
  fx: [],
  shake: 0,
  stats: { enemiesSlain: 0, cardsPlayed: 0, damageDealt: 0, turns: 0, floorsCleared: 0 },
  gold: 50,
  runOver: false,
  victory: false,
  shuffles: 0,
};

function resetRun() {
  state.rng = makeRng(state.seed);
  state.nextUid = uidCounter();
  state.fx = [];
  state.shake = 0;
  state.hover = null;
  const map = generateMap(state.rng);
  startRun(state);
  state.map = map;
  state.screen = 'map';
  // show map initially after title? We'll start on title then Enter -> map
}

function resetToTitle() {
  state.rng = makeRng(state.seed);
  state.nextUid = uidCounter();
  state.fx = [];
  state.shake = 0;
  state.hover = null;
  const map = generateMap(state.rng);
  startRun(state);
  state.map = map;
  state.screen = 'title';
}

function enterNode(nodeId) {
  const node = getNode(state.map, nodeId);
  if (!node) return;
  // mark as current (not done yet)
  state.map.currentId = nodeId;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    beginCombat(state, node.type);
  } else if (node.type === 'rest') {
    state.screen = 'rest';
    state.rest = { used: false, upgrading: false, message: 'Choose Rest or Forge.', _upgradeLayout: [] };
  } else if (node.type === 'treasure') {
    state.screen = 'treasure';
    state.treasure = { used: false, message: 'Pick a boon.' };
  }
}

function resolveNodeAfterCombat() {
  // mark node done when leaving reward screen
  if (state.map && state.map.currentId) {
    markNodeDone(state.map, state.map.currentId);
  }
}

function getHandLayout() {
  const c = state.combat;
  if (!c) return [];
  const cards = c.hand;
  const n = cards.length;
  const cardW = 130;
  const cardH = 185;
  const gap = 14;
  const totalW = n * cardW + Math.max(0, n-1) * gap;
  const startX = 640 - totalW / 2;
  const y = 280;
  const layout = [];
  for (let i=0;i<n;i++) {
    layout.push({ x: startX + i*(cardW+gap), y, w: cardW, h: cardH, index: i, card: cards[i] });
  }
  return layout;
}

function getEnemyLayout() {
  const c = state.combat;
  if (!c) return [];
  const enemies = c.enemies;
  const n = enemies.length;
  const spacing = 190;
  const startX = 860 - ((n-1) * spacing) / 2;
  const res = [];
  for (let i=0;i<n;i++) {
    res.push({ x: startX + i*spacing, y: 190, r: 80, index: i, enemy: enemies[i] });
  }
  return res;
}

function getMapLayout() {
  if (!state.map) return { positions: {}, nodes: [] };
  const layout = { x: 240, y: 70, w: 800, h: 360 };
  const positions = computeNodePositions(state.map, layout);
  return { positions, layout };
}

function hitTest(x,y) {
  // returns hover object
  if (state.screen === 'combat') {
    // end turn
    if (pointInRect(x,y,{x:1080,y:330,w:150,h:44})) return { type:'endTurn' };
    // hand
    const hand = getHandLayout();
    // iterate top-last so rightmost/top drawn wins? cards don't overlap much
    for (let i = hand.length-1; i>=0; i--) {
      const h = hand[i];
      if (pointInRect(x,y,h)) return { type:'hand', index: i, cardUid: h.card.uid };
    }
    // enemies
    const enemies = getEnemyLayout();
    for (const e of enemies) {
      if (e.enemy.alive && pointInCircle(x,y,{x:e.x,y:e.y,r:80})) return { type:'enemy', index: e.index };
    }
  }
  if (state.screen === 'map') {
    const { positions } = getMapLayout();
    for (const node of state.map.nodes) {
      const p = positions[node.id];
      if (!p) continue;
      if (pointInCircle(x,y,{x:p.x,y:p.y,r:p.r+6})) return { type:'mapNode', nodeId: node.id };
    }
  }
  if (state.screen === 'reward' && state.rewards) {
    const cards = state.rewards.choices;
    const cardW = 150, cardH = 210;
    const totalW = cards.length * cardW + (cards.length - 1) * 30;
    const startX = 640 - totalW / 2;
    const y0 = 160;
    for (let i=0;i<cards.length;i++) {
      const r = { x: startX + i*(cardW+30), y: y0, w: cardW, h: cardH };
      if (pointInRect(x,y,r)) return { type:'reward', index:i };
    }
    if (pointInRect(x,y,{x:570,y:398,w:140,h:36})) return { type:'rewardSkip' };
  }
  if (state.screen === 'rest' && state.rest) {
    if (state.rest.upgrading) {
      const layout = state.rest._upgradeLayout || [];
      for (let i=0;i<layout.length;i++) {
        if (pointInRect(x,y,layout[i])) return { type:'upgradeCard', index:i, uid: layout[i].uid };
      }
      if (pointInRect(x,y,{x:580,y:405,w:120,h:30})) return { type:'upgradeCancel' };
    } else {
      if (pointInRect(x,y,{x:360,y:200,w:240,h:140})) return { type:'restHeal' };
      if (pointInRect(x,y,{x:680,y:200,w:240,h:140})) return { type:'restUpgrade' };
    }
  }
  if (state.screen === 'treasure' && state.treasure) {
    if (pointInRect(x,y,{x:360,y:210,w:240,h:130})) return { type:'treasureHeal' };
    if (pointInRect(x,y,{x:680,y:210,w:240,h:130})) return { type:'treasureGold' };
  }
  return null;
}

const actions = {
  onHover(x,y) { state.hover = hitTest(x,y); },
  onClick(x,y) {
    const h = hitTest(x,y);
    state.hover = h;
    handleAction(h);
  },
  onEnter() { handleEnter(); },
  onEndTurn() { if (state.screen === 'combat') endPlayerTurn(state); },
  onNumber(n) { handleNumber(n); },
};

function handleEnter() {
  if (state.screen === 'title') {
    resetRun();
    return;
  }
  if (state.screen === 'defeat' || state.screen === 'victory') {
    resetToTitle();
    // go straight to a fresh run on map after title? keep on title
    return;
  }
  if (state.screen === 'reward' && state.rewards && !state.rewards.picked) {
    // no-op; must click
  }
}

function handleNumber(n) {
  if (state.screen !== 'combat' || !state.combat) return;
  const idx = n - 1;
  if (idx < 0 || idx >= state.combat.hand.length) return;
  playCard(state, idx, state.combat.selectedTarget);
}

function handleAction(h) {
  if (!h) {
    // click empty space on title also starts? no, Enter only.
    return;
  }
  if (state.screen === 'combat') {
    if (h.type === 'endTurn') { endPlayerTurn(state); return; }
    if (h.type === 'hand') {
      // find index by uid (layout index may be fine)
      const idx = state.combat.hand.findIndex(c => c.uid === h.cardUid);
      if (idx >= 0) playCard(state, idx, state.combat.selectedTarget);
      return;
    }
    if (h.type === 'enemy') {
      if (state.combat.enemies[h.index] && state.combat.enemies[h.index].alive) {
        state.combat.selectedTarget = h.index;
      }
      return;
    }
  }
  if (state.screen === 'map') {
    if (h.type === 'mapNode') {
      if (canSelectNode(state.map, h.nodeId)) {
        enterNode(h.nodeId);
      }
      return;
    }
  }
  if (state.screen === 'reward') {
    if (h.type === 'reward') {
      pickReward(state, h.index);
      if (state.screen === 'map') resolveNodeAfterCombat();
      return;
    }
    if (h.type === 'rewardSkip') {
      pickReward(state, -1);
      if (state.screen === 'map') resolveNodeAfterCombat();
      return;
    }
  }
  if (state.screen === 'rest' && state.rest) {
    if (state.rest.upgrading) {
      if (h.type === 'upgradeCard') {
        const uid = h.uid;
        const idx = state.player.deck.findIndex(c => c.uid === uid);
        if (idx >= 0 && !state.player.deck[idx].upgraded) {
          state.player.deck[idx] = upgradeCard(state.player.deck[idx]);
          state.rest.used = true;
          state.rest.upgrading = false;
          state.rest.message = 'Card upgraded.';
          markNodeDone(state.map, state.map.currentId);
          // return to map after a short delay handled by tick; but easier to go now
          state.screen = 'map';
        }
      } else if (h.type === 'upgradeCancel') {
        state.rest.upgrading = false;
        state.rest.message = 'Choose Rest or Forge.';
      }
      return;
    }
    if (h.type === 'restHeal' && !state.rest.used) {
      const amt = Math.floor(state.player.maxHp * 0.3);
      const healed = healPlayer(state, amt);
      state.rest.used = true;
      state.rest.message = `Rested. +${healed} HP.`;
      markNodeDone(state.map, state.map.currentId);
      state.screen = 'map';
      return;
    }
    if (h.type === 'restUpgrade' && !state.rest.used) {
      state.rest.upgrading = true;
      state.rest.message = 'Pick a card to upgrade.';
      return;
    }
  }
  if (state.screen === 'treasure' && state.treasure) {
    if (h.type === 'treasureHeal' && !state.treasure.used) {
      const healed = healPlayer(state, 18);
      state.treasure.used = true;
      state.treasure.message = `+${healed} HP.`;
      markNodeDone(state.map, state.map.currentId);
      state.screen = 'map';
      return;
    }
    if (h.type === 'treasureGold' && !state.treasure.used) {
      state.gold += 50;
      state.treasure.used = true;
      state.treasure.message = '+50 gold.';
      markNodeDone(state.map, state.map.currentId);
      state.screen = 'map';
      return;
    }
  }
  if (state.screen === 'title') {
    resetRun();
  }
  if (state.screen === 'defeat' || state.screen === 'victory') {
    resetToTitle();
  }
}

function update() {
  state.tick += 1;
  // fx
  for (let i = state.fx.length - 1; i >= 0; i--) {
    const f = state.fx[i];
    f.life -= 1;
    f.y += f.vy;
    if (f.life <= 0) state.fx.splice(i, 1);
  }
  if (state.shake > 0) state.shake *= 0.85;
  if (state.shake < 0.3) state.shake = 0;
}

function draw() {
  ctx.save();
  clear(ctx);
  let sx = 0, sy = 0;
  if (state.shake > 0) {
    // deterministic shake based on tick
    sx = ((state.tick % 4) - 1.5) * state.shake * 0.4;
    sy = (((state.tick + 2) % 4) - 1.5) * state.shake * 0.4;
  }
  ctx.translate(sx, sy);

  drawBackground(ctx, state.tick);

  if (state.screen === 'title') {
    drawTitle(ctx, state);
    ctx.restore();
    return;
  }

  drawTopHud(ctx, state);

  if (state.screen === 'map') {
    drawMapScreen(ctx, state);
  } else if (state.screen === 'combat') {
    drawCombat();
  } else if (state.screen === 'reward') {
    // dim combat/map behind
    drawMapScreen(ctx, state);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0,44,W,H-44);
    drawRewardScreen(ctx, state);
  } else if (state.screen === 'rest') {
    drawMapScreen(ctx, state);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0,44,W,H-44);
    if (state.rest && state.rest.upgrading) drawUpgradePicker(ctx, state);
    else drawRestScreen(ctx, state);
  } else if (state.screen === 'treasure') {
    drawMapScreen(ctx, state);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0,44,W,H-44);
    drawTreasureScreen(ctx, state);
  } else if (state.screen === 'defeat') {
    if (state.combat) drawCombat();
    else drawMapScreen(ctx, state);
    drawDefeat(ctx, state);
  } else if (state.screen === 'victory') {
    if (state.combat) drawCombat();
    else drawMapScreen(ctx, state);
    drawVictory(ctx, state);
  }

  // fx
  drawFx();

  ctx.restore();
}

function drawCombat() {
  const c = state.combat;
  if (!c) return;
  // room label
  const roomLabel = c.roomType === 'boss' ? 'BOSS - CINDER THRONE' : (c.roomType === 'elite' ? 'ELITE COMBAT' : 'COMBAT');
  drawText(ctx, roomLabel, 640, 60, { size: 14, color:'#d8b080', align:'center', baseline:'middle', weight:'700' });

  // player
  drawPlayer(ctx, state.player, 220, 210);

  // enemies
  const layout = getEnemyLayout();
  for (const e of layout) {
    drawEnemy(ctx, e.enemy, e.x, e.y, c.selectedTarget === e.index);
  }

  // energy
  drawEnergy(ctx, c.energy, c.maxEnergy, 220, 350);

  // end turn button
  const endHover = state.hover && state.hover.type === 'endTurn';
  drawEndTurnButton(ctx, 1080, 330, 150, 44, endHover, !c.over);

  // piles
  drawPileCounters(ctx, c.drawPile.length, c.discardPile.length, c.exhaustPile.length);

  // hand
  const hand = getHandLayout();
  for (let i=0;i<hand.length;i++) {
    const h = hand[i];
    const hovered = state.hover && state.hover.type === 'hand' && state.hover.cardUid === h.card.uid;
    const disabled = c.energy < h.card.cost;
    drawCard(ctx, h.card, h.x, h.y, h.w, h.h, { hovered, disabled, indexLabel: i+1 });
  }

  // message banner (high, below heading; first turn only to avoid overlap)
  if (c.message && c.turn <= 1) {
    drawPanel(ctx, 430, 72, 260, 24, { fill:'#221916', stroke:'#7a4a30', radius:6, alpha:0.92 });
    drawText(ctx, c.message, 560, 85, { size: 12, color:'#f0d8a8', align:'center', baseline:'middle', weight:'700', shadow:true });
  }
}

function drawFx() {
  for (const f of state.fx) {
    const a = clamp01(f.life / f.maxLife);
    if (f.kind === 'text') {
      drawText(ctx, f.text, f.x, f.y, { size: 20, color: f.color, align:'center', baseline:'middle', weight:'800', alpha: a, shadow:true });
    } else if (f.kind === 'slash') {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(f.x-26, f.y+20); ctx.lineTo(f.x+26, f.y-20); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff0d0';
      ctx.beginPath(); ctx.moveTo(f.x-18, f.y+14); ctx.lineTo(f.x+18, f.y-14); ctx.stroke();
      ctx.restore();
    } else if (f.kind === 'ring') {
      ctx.save();
      ctx.globalAlpha = a * 0.7;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, 20 + (1-a)*18, 0, Math.PI*2); ctx.stroke();
      ctx.restore();
    }
  }
}

function clamp01(v){ return v<0?0:v>1?1:v; }

function frame() {
  update();
  draw();
  requestAnimationFrame(frame);
}

// init
createInput(canvas, state, actions);

if (query.shot) {
  // deterministic screenshot mode
  state.rng = makeRng(query.seed);
  state.nextUid = uidCounter();
  state.fx = [];
  state.shake = 0;
  prepareShot(state, query.shot);
  // settle a few frames for visuals
  // draw multiple times to let fx not matter; fx are empty anyway
  // For combat shot, add a small scripted visual fx by simulating a hit? we did in script.
  // run a few deterministic updates to settle positions (no randomness)
  for (let i=0;i<30;i++) update();
  draw();
  // keep rendering for virtual-time budget (animations subtle) but no randomness
  requestAnimationFrame(frame);
} else {
  resetToTitle();
  requestAnimationFrame(frame);
}
