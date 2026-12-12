// Screenshot shot definitions for deterministic demo states.
// Used by demo.js to render stable ?shot=... scenes.
import { makeCardInstance } from './cards.js';
import { createEnemy } from './enemies.js';
import { playCard } from './combat.js';

export const SHOT_NAMES = {
  title: ['title', '1', '1-title'],
  combat: ['combat', '2', '2-combat'],
  map: ['map', '3', '3-map'],
  boss: ['boss', '4', '4-boss'],
};

export function normalizeShot(name) {
  const s = String(name || '').toLowerCase();
  for (const [key, list] of Object.entries(SHOT_NAMES)) {
    if (list.includes(s)) return key;
  }
  return 'title';
}

// Build a mid-combat scene: 3/3 energy, 5 varied cards in hand, two enemies with
// distinct intents (one attack, one defend), and no overlapping banner text.
export function scriptCombatShot(state) {
  const c = state.combat;
  if (!c) return;

  // Force two enemies for a readable screenshot: one attacks, one blocks.
  const e1 = createEnemy('ashHound', state.nextUid(), state.rng, 0);
  e1.name = 'Ash Hound';
  e1.nextMove = { intent: 'attack', value: 6, label: 'Bite', debuff: null, buff: null };
  e1.hp = 22; e1.maxHp = 28;

  const e2 = createEnemy('ironSentinel', state.nextUid(), state.rng, 0);
  e2.name = 'Iron Sentinel';
  e2.nextMove = { intent: 'defend', value: 6, label: 'Guard', debuff: null, buff: null };
  e2.hp = 34; e2.maxHp = 40;
  e2.block = 6;

  c.enemies = [e1, e2];
  c.selectedTarget = 0;

  // Hand: 5 varied cards (attack + block + specials).
  c.hand = [
    makeCardInstance('strike', state.nextUid()),
    makeCardInstance('ironWard', state.nextUid()),
    makeCardInstance('ember', state.nextUid()),
    makeCardInstance('hex', state.nextUid()),
    makeCardInstance('channel', state.nextUid()),
  ];
  c.drawPile = [
    makeCardInstance('strike', state.nextUid()),
    makeCardInstance('heavyBlow', state.nextUid()),
    makeCardInstance('siphon', state.nextUid()),
    makeCardInstance('ironWard', state.nextUid()),
  ];
  c.discardPile = [
    makeCardInstance('strike', state.nextUid()),
    makeCardInstance('ironWard', state.nextUid()),
  ];
  c.energy = 3;
  c.maxEnergy = 3;
  c.turn = 1;

  // Show a bit of combat history without clutter.
  state.player.hp = 65;
  state.player.maxHp = 72;
  state.player.block = 0;

  // Message is intentionally empty to avoid overlap with hand cards.
  c.message = '';
}
