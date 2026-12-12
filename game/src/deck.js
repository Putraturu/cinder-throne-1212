import { shuffle } from './rng.js';

export function createPile(cards) {
  return cards.slice();
}

export function drawCards(state, count) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.rng, state.discardPile);
      state.discardPile = [];
      state.shuffles += 1;
    }
    if (state.drawPile.length === 0) break;
    drawn.push(state.drawPile.pop());
  }
  state.hand.push(...drawn);
  return drawn;
}

export function discardHand(state) {
  while (state.hand.length > 0) {
    state.discardPile.push(state.hand.pop());
  }
}

export function discardCardFromHand(state, uid) {
  const idx = state.hand.findIndex(c => c.uid === uid);
  if (idx < 0) return null;
  const [card] = state.hand.splice(idx, 1);
  state.discardPile.push(card);
  return card;
}

export function exhaustCardFromHand(state, uid) {
  const idx = state.hand.findIndex(c => c.uid === uid);
  if (idx < 0) return null;
  const [card] = state.hand.splice(idx, 1);
  state.exhaustPile.push(card);
  return card;
}
