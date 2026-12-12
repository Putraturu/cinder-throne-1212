import { drawCards, discardHand, discardCardFromHand } from './deck.js';
import { createEnemy, rollIntent, advanceIntent, pickEncounter } from './enemies.js';
import { makeCardInstance, STARTER_DECK, REWARD_POOL, upgradeCard } from './cards.js';
import { shuffle, pick } from './rng.js';

export function createPlayer(rng, nextUid) {
  const deck = STARTER_DECK.map(defId => makeCardInstance(defId, nextUid()));
  return {
    maxHp: 72,
    hp: 72,
    block: 0,
    strength: 0,
    weak: 0,
    vuln: 0,
    deck: deck, // master deck list
  };
}

export function startRun(state) {
  state.player = createPlayer(state.rng, state.nextUid);
  state.floor = 0;
  state.gold = 50;
  state.runOver = false;
  state.victory = false;
  state.screen = 'map'; // title | map | combat | reward | rest | treasure | gameover | victory
  state.combat = null;
  state.rewards = null;
  state.rest = null;
  state.log = [];
  state.map = null; // set by caller
  state.stats = { enemiesSlain: 0, cardsPlayed: 0, damageDealt: 0, turns: 0, floorsCleared: 0 };
}

export function beginCombat(state, roomType) {
  const tier = roomType === 'boss' ? 2 : (roomType === 'elite' ? 1 : (state.player.deck.length > 14 ? 1 : 0));
  const ids = pickEncounter(state.rng, roomType, Math.max(0, state.floor));
  const enemies = ids.map(id => createEnemy(id, state.nextUid(), state.rng, tier));
  for (const e of enemies) rollIntent(e);

  const combatDeck = state.player.deck.map(c => ({ ...c }));
  state.combat = {
    roomType,
    drawPile: shuffle(state.rng, combatDeck),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    enemies,
    energy: 3,
    maxEnergy: 3,
    turn: 1,
    selectedTarget: 0,
    message: roomType === 'boss' ? 'The Soot Lord rises from the cinder throne!' : 'Enemies approach!',
    over: false,
    rewardClaimed: false,
  };
  state.player.block = 0;
  state.player.weak = 0;
  state.player.vuln = 0;
  state.player.strength = 0;
  state.screen = 'combat';
  state.shuffles = 0;
  state.combat.rng = state.rng;
  drawCards(state.combat, 5);
  ensureTarget(state);
  addFloat(state, 640, 260, state.combat.message, '#f0c080', 90);
}

function ensureTarget(state) {
  const c = state.combat;
  if (!c) return;
  const alive = c.enemies.filter(e => e.alive);
  if (alive.length === 0) { c.selectedTarget = -1; return; }
  if (c.selectedTarget < 0 || c.selectedTarget >= c.enemies.length || !c.enemies[c.selectedTarget].alive) {
    c.selectedTarget = c.enemies.findIndex(e => e.alive);
  }
}

export function addFloat(state, x, y, text, color, life, vy) {
  state.fx.push({ x, y, text, color, life, maxLife: life, vy: vy || -0.6, kind: 'text' });
}

export function addSlash(state, x, y, color) {
  state.fx.push({ x, y, text: '', color, life: 18, maxLife: 18, vy: 0, kind: 'slash' });
}

export function addRing(state, x, y, color) {
  state.fx.push({ x, y, text: '', color, life: 24, maxLife: 24, vy: 0, kind: 'ring' });
}

function dealDamageToEnemy(state, enemy, amount) {
  if (!enemy.alive) return 0;
  let dmg = amount + (state.player.strength || 0);
  if (state.player.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (dmg < 0) dmg = 0;
  let hpDmg = dmg;
  if (enemy.block > 0) {
    const blocked = Math.min(enemy.block, hpDmg);
    enemy.block -= blocked;
    hpDmg -= blocked;
  }
  enemy.hp -= hpDmg;
  enemy.flash = 10;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    state.stats.enemiesSlain += 1;
  }
  state.stats.damageDealt += dmg;
  return dmg;
}

function dealDamageToPlayer(state, amount) {
  let dmg = amount + (0); // enemy strength baked in
  if (state.player.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (dmg < 0) dmg = 0;
  let hpDmg = dmg;
  if (state.player.block > 0) {
    const blocked = Math.min(state.player.block, hpDmg);
    state.player.block -= blocked;
    hpDmg -= blocked;
  }
  state.player.hp -= hpDmg;
  if (state.player.hp < 0) state.player.hp = 0;
  return { dmg, hpDmg };
}

export function canPlayCard(state, card) {
  const c = state.combat;
  if (!c || c.over) return false;
  if (state.screen !== 'combat') return false;
  if (c.energy < card.cost) return false;
  return true;
}

export function playCard(state, handIndex, targetIndex) {
  const c = state.combat;
  if (!c || c.over) return false;
  const card = c.hand[handIndex];
  if (!card) return false;
  if (!canPlayCard(state, card)) {
    addFloat(state, 640, 360, c.energy < card.cost ? 'Not enough energy' : 'Cannot play', '#f88', 50);
    return false;
  }
  // spend energy
  c.energy -= card.cost;
  if (card.energyGain) c.energy += card.energyGain;

  // determine target
  let target = null;
  if (targetIndex !== undefined && targetIndex !== null && c.enemies[targetIndex] && c.enemies[targetIndex].alive) {
    target = c.enemies[targetIndex];
    c.selectedTarget = targetIndex;
  } else {
    ensureTarget(state);
    target = c.enemies[c.selectedTarget] || c.enemies.find(e => e.alive) || null;
  }

  // apply effects
  if (card.block > 0) {
    state.player.block += card.block;
    addFloat(state, 260, 300, `+${card.block} Block`, '#7cc8ff', 55);
    addRing(state, 260, 320, '#7cc8ff');
  }

  if (card.damage > 0) {
    if (target) {
      const dealt = dealDamageToEnemy(state, target, card.damage);
      addFloat(state, target.x || (760 + c.selectedTarget * 160), (target.y || 260) - 20, `${dealt}`, '#ffcc66', 60, -0.9);
      addSlash(state, target.x || (760 + c.selectedTarget * 160), target.y || 260, '#ffb050');
      state.shake = Math.min(12, 4 + Math.floor(dealt / 4));
    } else {
      addFloat(state, 640, 300, 'No target', '#aaa', 40);
    }
  }

  if (card.ember > 0 && target) {
    // ember: immediate bonus damage-over-time as small hits? We'll model as "burn" stacks that deal damage now and at turn end is too complex.
    // Simpler: apply as vulnerable-like burn that adds damage next attacks? Better: Ember = immediate extra damage + mark (vuln-lite).
    // To keep it readable: Ember applies "Burn" stacks dealt as immediate damage plus 1 per stack at enemy turn start. We'll store burn.
    target.burn = (target.burn || 0) + card.ember;
    const burnDmg = card.ember;
    // small immediate tick
    dealDamageToEnemy(state, target, burnDmg);
    addFloat(state, (target.x || 760) + 20, (target.y || 260) - 50, `Ember ${card.ember}`, '#ff7a3a', 55, -0.7);
  }

  if (card.weak > 0 && target) {
    target.weak = (target.weak || 0) + card.weak;
    addFloat(state, (target.x || 760), (target.y || 260) - 70, `Weak +${card.weak}`, '#c99cff', 55, -0.6);
  }
  if (card.vuln > 0 && target) {
    target.vuln = (target.vuln || 0) + card.vuln;
    addFloat(state, (target.x || 760), (target.y || 260) - 70, `Vuln +${card.vuln}`, '#ffb36a', 55, -0.6);
  }
  if (card.heal > 0) {
    const before = state.player.hp;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + card.heal);
    const healed = state.player.hp - before;
    if (healed > 0) addFloat(state, 260, 270, `+${healed} HP`, '#7ee07e', 55);
  }

  // move card to discard
  discardCardFromHand(state.combat, card.uid);
  state.stats.cardsPlayed += 1;

  // draw
  if (card.draw > 0) {
    drawCards(state.combat, card.draw);
  }

  // cleanup dead
  ensureTarget(state);
  checkCombatEnd(state);
  return true;
}

export function endPlayerTurn(state) {
  const c = state.combat;
  if (!c || c.over || state.screen !== 'combat') return;
  discardHand(c);
  // enemy turn
  enemyTurn(state);
  if (state.screen !== 'combat') return;
  // start new turn
  c.turn += 1;
  state.stats.turns += 1;
  state.player.block = 0;
  // tick down player debuffs? (keep simple: weak/vuln decay)
  if (state.player.weak > 0) state.player.weak -= 1;
  if (state.player.vuln > 0) state.player.vuln -= 1;
  c.energy = c.maxEnergy;
  drawCards(c, 5);
  ensureTarget(state);
  addFloat(state, 640, 340, `Turn ${c.turn}`, '#d8c8a0', 45, -0.4);
}

function enemyTurn(state) {
  const c = state.combat;
  const enemies = c.enemies.filter(e => e.alive);
  for (const e of enemies) {
    // burn ticks
    if (e.burn && e.burn > 0) {
      const b = e.burn;
      const dealt = dealDamageToEnemy(state, e, b);
      addFloat(state, (e.x || 760), (e.y || 260) - 90, `Burn ${dealt}`, '#ff7a3a', 50, -0.5);
      e.burn = Math.max(0, e.burn - 1);
      if (!e.alive) continue;
    }

    const move = e.nextMove;
    if (!move) continue;
    if (move.intent === 'attack') {
      let dmg = move.value + (e.strength || 0);
      if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      const res = dealDamageToPlayer(state, dmg);
      addFloat(state, 260, 260 - 10, `-${res.dmg}`, '#ff6a5a', 60, -0.9);
      addSlash(state, 260, 320, '#ff5a4a');
      state.shake = Math.min(14, 5 + Math.floor(res.dmg / 4));
      c.message = `${e.name} uses ${move.label}!`;
    } else if (move.intent === 'defend') {
      e.block += move.value;
      addFloat(state, (e.x || 760), (e.y || 260) - 40, `+${move.value} Block`, '#7cc8ff', 50);
      c.message = `${e.name} braces.`;
    } else if (move.intent === 'buff') {
      if (move.buff && move.buff.strength) e.strength = (e.strength || 0) + move.buff.strength;
      addFloat(state, (e.x || 760), (e.y || 260) - 60, `Buff!`, '#ffb060', 50);
      c.message = `${e.name} gathers power.`;
    } else if (move.intent === 'debuff') {
      if (move.debuff) {
        if (move.debuff.weak) state.player.weak = (state.player.weak || 0) + move.debuff.weak;
        if (move.debuff.vuln) state.player.vuln = (state.player.vuln || 0) + move.debuff.vuln;
      }
      addFloat(state, 260, 240, `Hexed!`, '#c99cff', 55);
      c.message = `${e.name} casts ${move.label}.`;
    }

    // decay enemy debuffs
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
    // reset enemy block each turn (common deckbuilder rule)
    e.block = 0;
    advanceIntent(e);

    if (state.player.hp <= 0) {
      state.player.hp = 0;
      endRunDefeat(state);
      return;
    }
  }
  checkCombatEnd(state);
}

function checkCombatEnd(state) {
  const c = state.combat;
  if (!c || c.over) return;
  const alive = c.enemies.some(e => e.alive);
  if (!alive) {
    c.over = true;
    c.message = 'Victory!';
    state.stats.floorsCleared += 1;
    addFloat(state, 640, 260, 'Enemies slain!', '#ffd070', 80, -0.4);
    // prepare rewards (unless boss)
    if (c.roomType === 'boss') {
      state.victory = true;
      state.runOver = true;
      state.screen = 'victory';
    } else {
      setupRewards(state, c.roomType);
      state.screen = 'reward';
    }
  }
}

function setupRewards(state, roomType) {
  const count = 3;
  const pool = REWARD_POOL.slice();
  const choices = [];
  for (let i = 0; i < count; i++) {
    const defId = pool.length ? pool.splice(Math.floor(state.rng() * pool.length), 1)[0] : 'strike';
    choices.push(makeCardInstance(defId, state.nextUid()));
  }
  // gold reward
  const gold = roomType === 'elite' ? 35 : 20;
  state.rewards = { choices, gold, picked: false };
  state.gold += gold;
}

export function pickReward(state, index) {
  if (state.screen !== 'reward' || !state.rewards || state.rewards.picked) return false;
  if (index === -1) {
    // skip
    state.rewards.picked = true;
    state.screen = 'map';
    return true;
  }
  const card = state.rewards.choices[index];
  if (!card) return false;
  state.player.deck.push(card);
  state.rewards.picked = true;
  state.screen = 'map';
  return true;
}

export function endRunDefeat(state) {
  state.runOver = true;
  state.victory = false;
  state.screen = 'defeat';
}

export function healPlayer(state, amount) {
  const before = state.player.hp;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + amount);
  return state.player.hp - before;
}
