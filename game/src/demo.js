// Deterministic scripted demo play for screenshots.
// Driven by shot=N and seed in query string. No randomness beyond seeded PRNG.
import { startRun, beginCombat, playCard, pickReward, healPlayer } from './combat.js';
import { generateMap, canSelectNode, markNodeDone, getNode } from './map.js';
import { makeCardInstance } from './cards.js';
import { normalizeShot, scriptCombatShot } from './shots.js';

export function getQuery() {
  const p = new URLSearchParams(globalThis.location ? location.search : '');
  return {
    shot: p.get('shot') || '',
    seed: parseInt(p.get('seed') || '7', 10) || 7,
  };
}

export function prepareShot(state, shotName) {
  // state.rng is already freshly seeded by caller.
  const map = generateMap(state.rng);
  startRun(state);
  state.map = map;

  const shot = normalizeShot(shotName);
  if (shot === 'title') {
    state.screen = 'title';
    return;
  }

  // Enter first combat node on floor 0.
  const floor0 = state.map.floors[0];
  const first = floor0.find(n => n.type === 'combat') || floor0[0];
  enterNode(state, first.id);

  if (shot === 'combat') {
    scriptCombatShot(state);
    // keep message empty so it doesn't overlap hand
    if (state.combat) state.combat.message = '';
    return;
  }

  // Clear first combat for map/boss shots.
  forceWinCombat(state);
  pickReward(state, 0);
  markDoneIfNeeded(state);

  // Clear one more node for map shot to show progression.
  const next = state.map.nodes.find(n => canSelectNode(state.map, n.id));
  if (next) {
    enterNode(state, next.id);
    if (state.screen === 'combat') {
      forceWinCombat(state);
      pickReward(state, 1);
      markDoneIfNeeded(state);
    } else if (state.screen === 'rest') {
      const healed = healPlayer(state, Math.floor(state.player.maxHp * 0.3));
      state.rest.used = true;
      state.rest.message = `Rested. +${healed} HP.`;
      markNodeDone(state.map, next.id);
      state.screen = 'map';
    } else if (state.screen === 'treasure') {
      state.gold += 50;
      state.treasure.used = true;
      markNodeDone(state.map, next.id);
      state.screen = 'map';
    }
  }

  if (shot === 'map') {
    state.screen = 'map';
    return;
  }

  // Boss/victory shot: fast-forward to boss.
  fastForwardToBoss(state);
  const boss = state.map.nodes.find(n => n.type === 'boss');
  if (boss && canSelectNode(state.map, boss.id)) {
    enterNode(state, boss.id);
    scriptBossVictory(state);
  } else {
    forcePathToBoss(state);
  }

  if (shot === 'boss') {
    if (state.screen !== 'victory') {
      state.victory = true;
      state.runOver = true;
      state.screen = 'victory';
    }
    return;
  }

  state.screen = 'title';
}

function markDoneIfNeeded(state) {
  if (state.map && state.map.currentId) {
    const node = getNode(state.map, state.map.currentId);
    if (node && !node.done) markNodeDone(state.map, state.map.currentId);
  }
}

function enterNode(state, nodeId) {
  const node = getNode(state.map, nodeId);
  if (!node) return;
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

function forceWinCombat(state) {
  const c = state.combat;
  if (!c) return;
  for (const e of c.enemies) { e.hp = 0; e.alive = false; }
  c.over = true;
  state.stats.floorsCleared += 1;
  const roomType = c.roomType;
  const pool = ['ember','hex','channel','heavyBlow','barricade','cinderStorm','siphon','flare','strike','ironWard'];
  const choices = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(state.rng() * pool.length);
    const defId = pool.splice(idx, 1)[0] || 'strike';
    choices.push(makeCardInstance(defId, state.nextUid()));
  }
  const gold = roomType === 'elite' ? 35 : 20;
  state.rewards = { choices, gold, picked: false };
  state.gold += gold;
  state.screen = 'reward';
  markDoneIfNeeded(state);
}

function fastForwardToBoss(state) {
  let guard = 0;
  while (guard++ < 12) {
    const boss = state.map.nodes.find(n => n.type === 'boss');
    if (boss && canSelectNode(state.map, boss.id)) return;
    const next = state.map.nodes.find(n => canSelectNode(state.map, n.id) && n.type !== 'boss');
    if (!next) return;
    enterNode(state, next.id);
    if (state.screen === 'combat') {
      forceWinCombat(state);
      pickReward(state, 0);
      markDoneIfNeeded(state);
    } else if (state.screen === 'rest') {
      healPlayer(state, Math.floor(state.player.maxHp * 0.3));
      state.rest.used = true;
      markNodeDone(state.map, next.id);
      state.screen = 'map';
    } else if (state.screen === 'treasure') {
      state.gold += 50;
      state.treasure.used = true;
      markNodeDone(state.map, next.id);
      state.screen = 'map';
    } else {
      markNodeDone(state.map, next.id);
      state.screen = 'map';
    }
  }
}

function forcePathToBoss(state) {
  const boss = state.map.nodes.find(n => n.type === 'boss');
  if (!boss) return;
  boss.accessible = true;
  const f2 = state.map.floors[2] || [];
  if (f2.length > 0) {
    const n = f2[0];
    n.done = true;
    if (!n.next.includes(boss.id)) n.next.push(boss.id);
    state.map.currentId = n.id;
  }
  enterNode(state, boss.id);
  scriptBossVictory(state);
}

function scriptBossVictory(state) {
  const c = state.combat;
  if (!c) return;
  state.player.strength = 2;
  // give player a plausible combat state
  state.player.hp = 54;
  c.energy = 2;
  c.hand = [
    makeCardInstance('heavyBlow', state.nextUid()),
    makeCardInstance('ironWard', state.nextUid()),
    makeCardInstance('ember', state.nextUid()),
  ];
  c.message = '';
  // soften boss then finish for victory overlay
  for (const e of c.enemies) { if (e.alive) e.hp = 2; }
  const extra = makeCardInstance('strike', state.nextUid());
  c.hand.push(extra);
  c.energy = 3;
  playCard(state, c.hand.length - 1, 0);

  if (c.enemies.some(e => e.alive)) {
    for (const e of c.enemies) { e.hp = 0; e.alive = false; }
    c.over = true;
    state.stats.floorsCleared += 1;
  }
  state.stats.damageDealt += 48;
  state.victory = true;
  state.runOver = true;
  state.screen = 'victory';
  markDoneIfNeeded(state);
}
