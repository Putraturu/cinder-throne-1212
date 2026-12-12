import { randInt, pick } from './rng.js';

export const ENEMY_DEFS = {
  ashHound: {
    id: 'ashHound', name: 'Ash Hound', maxHp: 28, art: 'hound',
    // pattern cycles
    moves: [
      { intent: 'attack', value: 6, label: 'Bite' },
      { intent: 'attack', value: 6, label: 'Bite' },
      { intent: 'debuff',  value: 1, label: 'Howl', debuff: { weak: 1 } },
    ],
  },
  cinderWisp: {
    id: 'cinderWisp', name: 'Cinder Wisp', maxHp: 20, art: 'wisp',
    moves: [
      { intent: 'attack', value: 5, label: 'Singe' },
      { intent: 'buff',   value: 3, label: 'Kindle', buff: { strength: 2 } },
      { intent: 'attack', value: 8, label: 'Flare' },
    ],
  },
  ironSentinel: {
    id: 'ironSentinel', name: 'Iron Sentinel', maxHp: 40, art: 'sentinel',
    moves: [
      { intent: 'defend', value: 6, label: 'Guard' },
      { intent: 'attack', value: 9, label: 'Slam' },
      { intent: 'attack', value: 5, label: 'Jab' },
    ],
  },
  emberKnight: {
    id: 'emberKnight', name: 'Ember Knight', maxHp: 55, art: 'knight',
    moves: [
      { intent: 'attack', value: 7, label: 'Cleave' },
      { intent: 'defend', value: 8, label: 'Shield' },
      { intent: 'buff',   value: 2, label: 'Stoke', buff: { strength: 2 } },
      { intent: 'attack', value: 12, label: 'Execute' },
    ],
  },
  sootLord: {
    id: 'sootLord', name: 'The Soot Lord', maxHp: 90, art: 'boss',
    moves: [
      { intent: 'attack', value: 10, label: 'Throne Smash' },
      { intent: 'debuff', value: 2, label: 'Ash Cloud', debuff: { weak: 2, vuln: 1 } },
      { intent: 'defend', value: 10, label: 'Cinder Wall' },
      { intent: 'buff',   value: 3, label: 'Inferno', buff: { strength: 3 } },
      { intent: 'attack', value: 16, label: 'Eruption' },
    ],
  },
};

function cloneMove(m) {
  return {
    intent: m.intent,
    value: m.value,
    label: m.label,
    debuff: m.debuff ? { ...m.debuff } : null,
    buff: m.buff ? { ...m.buff } : null,
  };
}

export function createEnemy(defId, uid, rng, tier) {
  const def = ENEMY_DEFS[defId];
  const scale = tier === 0 ? 0 : (tier === 1 ? 6 : 12);
  const maxHp = def.maxHp + scale;
  const start = randInt(rng, 0, def.moves.length - 1);
  return {
    uid,
    defId: def.id,
    name: def.name,
    art: def.art,
    maxHp,
    hp: maxHp,
    block: 0,
    strength: 0,
    weak: 0,
    vuln: 0,
    moveIndex: start,
    moves: def.moves.map(cloneMove),
    nextMove: cloneMove(def.moves[start]),
    alive: true,
    flash: 0,
  };
}

export function rollIntent(enemy) {
  enemy.nextMove = cloneMove(enemy.moves[enemy.moveIndex % enemy.moves.length]);
}

export function advanceIntent(enemy) {
  enemy.moveIndex = (enemy.moveIndex + 1) % enemy.moves.length;
  rollIntent(enemy);
}

export function pickEncounter(rng, roomType, floor) {
  if (roomType === 'boss') return ['sootLord'];
  if (roomType === 'elite') {
    return [pick(rng, ['ironSentinel', 'emberKnight'])];
  }
  // normal combat: 1 or 2 enemies depending on floor
  const pool = ['ashHound', 'cinderWisp', 'ashHound', 'cinderWisp'];
  if (floor >= 2) pool.push('ironSentinel');
  const count = (floor >= 2 && rng() < 0.45) ? 2 : 1;
  const res = [];
  for (let i = 0; i < count; i++) res.push(pick(rng, pool));
  // avoid double boss-like weirdness (not possible here) but keep small
  return res.slice(0, 2);
}
