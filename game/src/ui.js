import { W, H, drawPanel, drawText, drawCard } from './render.js';

export function drawRewardScreen(ctx, state) {
  const r = state.rewards;
  if (!r) return;
  drawPanel(ctx, 140, 60, 1000, 390, { fill:'#181412', stroke:'#8a5a30', radius:12, glow:true });
  drawText(ctx, 'VICTORY - CHOOSE A REWARD', 640, 92, { size: 30, color:'#f0d080', align:'center', baseline:'middle', weight:'800', shadow:true });
  drawText(ctx, `Pick 1 card to add to your deck, or skip.  (+${r.gold} gold earned)`, 640, 124, { size: 14, color:'#d8c8a8', align:'center', baseline:'middle' });

  const cards = r.choices;
  const cardW = 150, cardH = 210;
  const totalW = cards.length * cardW + (cards.length - 1) * 30;
  const startX = 640 - totalW / 2;
  const y = 160;
  for (let i = 0; i < cards.length; i++) {
    const x = startX + i * (cardW + 30);
    const hovered = state.hover && state.hover.type === 'reward' && state.hover.index === i;
    drawCard(ctx, cards[i], x, y, cardW, cardH, { hovered, selected: false });
  }

  // skip button
  const skipHovered = state.hover && state.hover.type === 'rewardSkip';
  const bx = 570, by = 398, bw = 140, bh = 36;
  ctx.save();
  if (skipHovered) { ctx.shadowColor = '#aaa'; ctx.shadowBlur = 10; }
  ctx.fillStyle = skipHovered ? '#3a3430' : '#2a2624';
  ctx.strokeStyle = '#7a6a5a';
  ctx.lineWidth = 2;
  // rounded rect
  const rrad = 6;
  ctx.beginPath();
  ctx.moveTo(bx+rrad, by);
  ctx.arcTo(bx+bw, by, bx+bw, by+bh, rrad);
  ctx.arcTo(bx+bw, by+bh, bx, by+bh, rrad);
  ctx.arcTo(bx, by+bh, bx, by, rrad);
  ctx.arcTo(bx, by, bx+bw, by, rrad);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  drawText(ctx, 'Skip (+0)', 640, by + bh/2 + 1, { size: 14, color:'#d8c8b8', align:'center', baseline:'middle', weight:'700' });
}

export function drawRestScreen(ctx, state) {
  const rest = state.rest;
  drawPanel(ctx, 260, 80, 760, 320, { fill:'#181412', stroke:'#6a8a60', radius:12 });
  drawText(ctx, 'CAMPFIRE REST', 640, 120, { size: 32, color:'#f0d090', align:'center', baseline:'middle', weight:'800', shadow:true });
  drawText(ctx, 'The embers are warm. Choose one.', 640, 154, { size: 14, color:'#c8d0b8', align:'center', baseline:'middle' });

  // Heal option
  const healHover = state.hover && state.hover.type === 'restHeal';
  drawOption(ctx, 360, 200, 240, 140, 'REST', 'Heal 30% max HP', '#70b070', healHover, rest && rest.used);
  // Upgrade option
  const upHover = state.hover && state.hover.type === 'restUpgrade';
  const upLabel = rest && rest.upgrading ? 'Pick a card...' : 'Upgrade a card';
  drawOption(ctx, 680, 200, 240, 140, 'FORGE', upLabel, '#d0a060', upHover, rest && rest.used);

  if (rest && rest.message) {
    drawText(ctx, rest.message, 640, 370, { size: 14, color:'#e8d8b0', align:'center', baseline:'middle' });
  }
}

function drawOption(ctx, x, y, w, h, title, desc, color, hovered, disabled) {
  ctx.save();
  if (hovered && !disabled) { ctx.shadowColor = color; ctx.shadowBlur = 16; }
  const rrad = 10;
  ctx.beginPath();
  ctx.moveTo(x+rrad, y);
  ctx.arcTo(x+w, y, x+w, y+h, rrad);
  ctx.arcTo(x+w, y+h, x, y+h, rrad);
  ctx.arcTo(x, y+h, x, y, rrad);
  ctx.arcTo(x, y, x+w, y, rrad);
  ctx.closePath();
  ctx.fillStyle = disabled ? '#1a1816' : (hovered ? '#2a2420' : '#211d1a');
  ctx.fill();
  ctx.strokeStyle = disabled ? '#4a4440' : color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  drawText(ctx, title, x + w/2, y + 45, { size: 24, color: disabled ? '#666' : color, align:'center', baseline:'middle', weight:'800' });
  drawText(ctx, desc, x + w/2, y + 85, { size: 13, color: disabled ? '#666' : '#e0d8c8', align:'center', baseline:'middle' });
  if (disabled) drawText(ctx, '(used)', x+w/2, y+112, { size: 11, color:'#888', align:'center', baseline:'middle' });
}

export function drawUpgradePicker(ctx, state) {
  const rest = state.rest;
  if (!rest || !rest.upgrading) return;
  drawPanel(ctx, 80, 60, 1120, 390, { fill:'#181412', stroke:'#d0a060', radius:12 });
  drawText(ctx, 'FORGE: PICK A CARD TO UPGRADE', 640, 92, { size: 26, color:'#f0d080', align:'center', baseline:'middle', weight:'800' });
  drawText(ctx, 'Upgraded cards glow and hit harder.', 640, 118, { size: 13, color:'#c8b898', align:'center', baseline:'middle' });
  const cards = state.player.deck.filter(c => !c.upgraded);
  const show = cards.slice(0, 7);
  const cardW = 130, cardH = 190;
  const totalW = show.length * cardW + (show.length - 1) * 16;
  const startX = 640 - totalW/2;
  const y = 150;
  rest._upgradeLayout = [];
  for (let i=0;i<show.length;i++){
    const x = startX + i*(cardW+16);
    const hovered = state.hover && state.hover.type === 'upgradeCard' && state.hover.index === i;
    drawCard(ctx, show[i], x, y, cardW, cardH, { hovered, small:true });
    rest._upgradeLayout.push({ x, y, w: cardW, h: cardH, uid: show[i].uid });
  }
  if (show.length === 0) {
    drawText(ctx, 'No upgradable cards left.', 640, 260, { size: 16, color:'#c8b090', align:'center', baseline:'middle' });
  }
  // cancel
  const cancelHover = state.hover && state.hover.type === 'upgradeCancel';
  drawText(ctx, cancelHover ? '[ Cancel ]' : 'Cancel', 640, 420, { size: 14, color: cancelHover ? '#ffe0a0' : '#b0a090', align:'center', baseline:'middle' });
}

export function drawTreasureScreen(ctx, state) {
  const tr = state.treasure;
  if (!tr) return;
  drawPanel(ctx, 260, 90, 760, 300, { fill:'#181412', stroke:'#d0b060', radius:12, glow:true });
  drawText(ctx, 'ANCIENT RELIQUARY', 640, 130, { size: 32, color:'#f0d080', align:'center', baseline:'middle', weight:'800', shadow:true });
  drawText(ctx, 'You find a relic among the ash. Choose a boon.', 640, 164, { size: 14, color:'#d8c8a8', align:'center', baseline:'middle' });

  const healHover = state.hover && state.hover.type === 'treasureHeal';
  drawOption(ctx, 360, 210, 240, 130, 'EMBER VIAL', 'Heal 18 HP', '#80c890', healHover, tr.used);
  const goldHover = state.hover && state.hover.type === 'treasureGold';
  drawOption(ctx, 680, 210, 240, 130, 'GOLD CACHE', 'Gain 50 gold', '#e0c060', goldHover, tr.used);
  if (tr.message) drawText(ctx, tr.message, 640, 370, { size: 14, color:'#e8d8b0', align:'center', baseline:'middle' });
}

export function drawDefeat(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,10,0.72)';
  ctx.fillRect(0,0,W,H);
  ctx.restore();
  drawPanel(ctx, 340, 90, 600, 300, { fill:'#1a1414', stroke:'#8a3a2a', radius:12 });
  drawText(ctx, 'DEFEAT', 640, 150, { size: 56, color:'#e06050', align:'center', baseline:'middle', weight:'800', shadow:true });
  drawText(ctx, 'The cinder throne remains unclaimed.', 640, 196, { size: 16, color:'#d8c0b0', align:'center', baseline:'middle' });
  drawStats(ctx, state, 640, 240);
  drawText(ctx, 'Press Enter to try again', 640, 360, { size: 18, color:'#f0d8b0', align:'center', baseline:'middle', weight:'700' });
}

export function drawVictory(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,10,0.66)';
  ctx.fillRect(0,0,W,H);
  ctx.restore();
  drawPanel(ctx, 320, 70, 640, 340, { fill:'#1c1812', stroke:'#d0a040', radius:12, glow:true });
  drawText(ctx, 'VICTORY', 640, 130, { size: 60, color:'#ffd060', align:'center', baseline:'middle', weight:'800', shadow:true });
  drawText(ctx, 'You claim the Cinder Throne.', 640, 180, { size: 18, color:'#f0e0b8', align:'center', baseline:'middle' });
  drawStats(ctx, state, 640, 228);
  drawText(ctx, 'Press Enter to run again', 640, 380, { size: 18, color:'#f0d8b0', align:'center', baseline:'middle', weight:'700' });
}

function drawStats(ctx, state, x, y) {
  const s = state.stats;
  const lines = [
    `Floors cleared: ${s.floorsCleared}`,
    `Enemies slain: ${s.enemiesSlain}`,
    `Cards played: ${s.cardsPlayed}`,
    `Damage dealt: ${s.damageDealt}`,
    `Deck size: ${state.player.deck.length}`,
  ];
  for (let i=0;i<lines.length;i++) {
    drawText(ctx, lines[i], x, y + i*24, { size: 15, color:'#e8dcc8', align:'center', baseline:'middle' });
  }
}
