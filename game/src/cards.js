// Card definitions. All names/art/lore are original.
export const CARD_DEFS = {
  strike: {
    id: 'strike', name: 'Cinder Strike', cost: 1, type: 'attack', color: '#c45a2a',
    desc: 'Deal 6 damage.',
    damage: 6, block: 0, draw: 0, ember: 0, vuln: 0, weak: 0, heal: 0,
  },
  ironWard: {
    id: 'ironWard', name: 'Iron Ward', cost: 1, type: 'skill', color: '#6a7a8a',
    desc: 'Gain 5 block.',
    damage: 0, block: 5, draw: 0, ember: 0, vuln: 0, weak: 0, heal: 0,
  },
  ember: {
    id: 'ember', name: 'Ember Lash', cost: 1, type: 'attack', color: '#e07a2f',
    desc: 'Deal 4 damage.\nApply 2 Ember.',
    damage: 4, block: 0, draw: 0, ember: 2, vuln: 0, weak: 0, heal: 0,
  },
  hex: {
    id: 'hex', name: 'Ash Hex', cost: 1, type: 'skill', color: '#8a5fa8',
    desc: 'Apply 2 Weak.\nDraw 1 card.',
    damage: 0, block: 0, draw: 1, ember: 0, vuln: 0, weak: 2, heal: 0,
  },
  channel: {
    id: 'channel', name: 'Channel Pyre', cost: 0, type: 'skill', color: '#d9a040',
    desc: 'Gain 1 energy.\nDraw 1 card.',
    damage: 0, block: 0, draw: 1, ember: 0, vuln: 0, weak: 0, heal: 0, energyGain: 1,
  },
  heavyBlow: {
    id: 'heavyBlow', name: 'Sunder Blow', cost: 2, type: 'attack', color: '#b04030',
    desc: 'Deal 14 damage.',
    damage: 14, block: 0, draw: 0, ember: 0, vuln: 0, weak: 0, heal: 0,
  },
  barricade: {
    id: 'barricade', name: 'Basalt Shell', cost: 2, type: 'skill', color: '#708090',
    desc: 'Gain 12 block.',
    damage: 0, block: 12, draw: 0, ember: 0, vuln: 0, weak: 0, heal: 0,
  },
  cinderStorm: {
    id: 'cinderStorm', name: 'Cinder Storm', cost: 2, type: 'attack', color: '#ff6a3a',
    desc: 'Deal 8 damage.\nApply 1 Vuln.',
    damage: 8, block: 0, draw: 0, ember: 0, vuln: 1, weak: 0, heal: 0,
  },
  siphon: {
    id: 'siphon', name: 'Soul Siphon', cost: 1, type: 'attack', color: '#7ab070',
    desc: 'Deal 5 damage.\nHeal 3 HP.',
    damage: 5, block: 0, draw: 0, ember: 0, vuln: 0, weak: 0, heal: 3,
  },
  flare: {
    id: 'flare', name: 'Blinding Flare', cost: 1, type: 'skill', color: '#e8c060',
    desc: 'Gain 4 block.\nApply 1 Weak.',
    damage: 0, block: 4, draw: 0, ember: 0, vuln: 0, weak: 1, heal: 0,
  },
};

export const STARTER_DECK = [
  'strike','strike','strike','strike','strike',
  'ironWard','ironWard','ironWard','ironWard',
  'ember',
];

export const REWARD_POOL = ['ember','hex','channel','heavyBlow','barricade','cinderStorm','siphon','flare','strike','ironWard'];

export function makeCardInstance(defId, uid) {
  const def = CARD_DEFS[defId];
  return {
    uid,
    defId: def.id,
    name: def.name,
    cost: def.cost,
    type: def.type,
    color: def.color,
    desc: def.desc,
    damage: def.damage,
    block: def.block,
    draw: def.draw,
    ember: def.ember,
    vuln: def.vuln,
    weak: def.weak,
    heal: def.heal,
    energyGain: def.energyGain || 0,
    upgraded: false,
  };
}

export function upgradeCard(card) {
  if (card.upgraded) return card;
  const up = { ...card, upgraded: true, name: card.name + '+' };
  if (up.damage > 0) up.damage += 3;
  if (up.block > 0) up.block += 3;
  if (up.ember > 0) up.ember += 1;
  if (up.weak > 0) up.weak += 1;
  if (up.heal > 0) up.heal += 2;
  if (up.draw > 0 && up.defId === 'hex') up.draw = 2;
  if (up.cost > 1) up.cost -= 1;
  return up;
}

export function cardLabel(card) {
  return card.name;
}
