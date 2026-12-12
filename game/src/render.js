// Canvas rendering. All drawing is vector/rect/text; no external assets.
import { computeNodePositions } from './map.js';

export const W = 1280;
export const H = 480;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

export function clear(ctx) {
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle = '#14110f';
  ctx.fillRect(0,0,W,H);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+rr, y);
  ctx.arcTo(x+w, y, x+w, y+h, rr);
  ctx.arcTo(x+w, y+h, x, y+h, rr);
  ctx.arcTo(x, y+h, x, y, rr);
  ctx.arcTo(x, y, x+w, y, rr);
  ctx.closePath();
}

export function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0, '#1b1715');
  g.addColorStop(0.5, '#14110f');
  g.addColorStop(1, '#100d0b');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,W,H);

  ctx.save();
  ctx.globalAlpha = 0.12;
  const rg = ctx.createRadialGradient(980, 420, 20, 980, 420, 260);
  rg.addColorStop(0, '#ff7a30');
  rg.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(600,100,680,380);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#3a3430';
  for (let i = 0; i < 40; i++) {
    const x = (i * 97 + ((t * 0.15) % (W + 40))) % (W + 40) - 20;
    const y = (i * 53 + 20 + (t * 0.02 * ((i % 3) + 1))) % H;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  ctx.fillStyle = '#201a17';
  ctx.fillRect(0,0,W,44);
  ctx.fillStyle = '#5a2e1a';
  ctx.fillRect(0,42,W,2);
}

export function drawPanel(ctx, x,y,w,h, opts={}) {
  const { fill='#1d1917', stroke='#5a3a28', radius=8, glow=false, alpha=1 } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glow) { ctx.shadowColor = '#ff7a30'; ctx.shadowBlur = 18; }
  roundRect(ctx,x,y,w,h,radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  roundRect(ctx,x+3,y+3,w-6,h-6,Math.max(2,radius-3));
  ctx.strokeStyle = 'rgba(255,160,90,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawText(ctx, text, x, y, opts={}) {
  const { size=16, color='#e8dcc8', align='left', baseline='alphabetic', font='serif', weight='700', alpha=1, shadow=false, maxWidth } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1; }
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
  ctx.restore();
}

function drawCardArt(ctx, card, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  roundRect(ctx,x,y,w,h,6);
  ctx.clip();
  const cx = x + w/2;
  const cy = y + h/2;
  const id = card.defId;
  if (id === 'strike' || id === 'heavyBlow') {
    ctx.strokeStyle = '#ffb060'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx-22, cy+18); ctx.lineTo(cx+18, cy-18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+22, cy+18); ctx.lineTo(cx-18, cy-18); ctx.stroke();
    ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx-20, cy+16); ctx.lineTo(cx+16, cy-16); ctx.stroke();
    ctx.fillStyle = '#ff8030'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI*2); ctx.fill();
  } else if (id === 'ironWard' || id === 'barricade') {
    ctx.fillStyle = '#7a8a98';
    ctx.beginPath();
    ctx.moveTo(cx, cy-24); ctx.lineTo(cx+22, cy-10); ctx.lineTo(cx+18, cy+16); ctx.lineTo(cx, cy+26); ctx.lineTo(cx-18, cy+16); ctx.lineTo(cx-22, cy-10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c8d8e8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy-18); ctx.lineTo(cx, cy+18); ctx.stroke();
  } else if (id === 'ember' || id === 'cinderStorm') {
    for (let i=0;i<5;i++){
      ctx.fillStyle = i%2===0 ? '#ff7a2a' : '#ffb040';
      ctx.beginPath();
      const px = cx - 16 + i*8;
      const ph = 18 + (i===2?10:0);
      ctx.ellipse(px, cy+8 - ph/2, 7, ph/2, 0, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe090'; ctx.beginPath(); ctx.ellipse(cx, cy+6, 5, 8, 0, 0, Math.PI*2); ctx.fill();
  } else if (id === 'hex') {
    ctx.strokeStyle = '#c08ae8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = '#d8a8ff'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI*2); ctx.fill();
    for (let i=0;i<6;i++){ const a=i*Math.PI/3; ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*10, cy+Math.sin(a)*10); ctx.lineTo(cx+Math.cos(a)*18, cy+Math.sin(a)*18); ctx.stroke(); }
  } else if (id === 'channel') {
    ctx.strokeStyle = '#ffd060'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0.2, Math.PI*1.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 9, Math.PI+0.2, Math.PI*2.7); ctx.stroke();
    ctx.fillStyle = '#ffe8a0'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI*2); ctx.fill();
  } else if (id === 'siphon') {
    ctx.strokeStyle = '#7ed08a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx-18, cy); ctx.quadraticCurveTo(cx, cy-22, cx+18, cy); ctx.quadraticCurveTo(cx, cy+22, cx-18, cy); ctx.stroke();
    ctx.fillStyle = '#a0f0a8'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI*2); ctx.fill();
  } else if (id === 'flare') {
    for (let i=0;i<8;i++){ const a=i*Math.PI/4; ctx.strokeStyle = i%2===0 ? '#ffe080' : '#ffb040'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*6, cy+Math.sin(a)*6); ctx.lineTo(cx+Math.cos(a)*20, cy+Math.sin(a)*20); ctx.stroke(); }
    ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI*2); ctx.fill();
  } else {
    ctx.fillStyle = '#aa8866'; ctx.fillRect(cx-10, cy-10, 20, 20);
  }
  ctx.restore();
}

export function drawCard(ctx, card, x, y, w, h, opts={}) {
  const { hovered=false, disabled=false, selected=false, indexLabel=null, small=false } = opts;
  const lift = hovered ? -10 : 0;
  const yy = y + lift;
  ctx.save();
  if (hovered) { ctx.shadowColor = '#ff9a50'; ctx.shadowBlur = 20; }
  roundRect(ctx, x, yy, w, h, 10);
  const bg = ctx.createLinearGradient(x, yy, x, yy+h);
  bg.addColorStop(0, '#2a231d'); bg.addColorStop(1, '#1a1512');
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = selected ? '#ffd070' : (hovered ? '#ff9a50' : '#7a5a3a');
  ctx.lineWidth = selected ? 3 : 2; ctx.stroke();

  roundRect(ctx, x+4, yy+4, w-8, 28, 6);
  ctx.fillStyle = card.color || '#6a4a30'; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;

  ctx.beginPath(); ctx.arc(x+18, yy+18, 14, 0, Math.PI*2);
  const cg = ctx.createRadialGradient(x+15, yy+15, 2, x+18, yy+18, 14);
  cg.addColorStop(0, '#ffe8a0'); cg.addColorStop(1, '#d09030');
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 2; ctx.stroke();
  drawText(ctx, String(card.cost), x+18, yy+19, { size: 16, color:'#2a1808', align:'center', baseline:'middle', weight:'800' });

  drawText(ctx, card.name, x + 38, yy + 20, { size: small?12:13, color: '#f3e6c8', align:'left', baseline:'middle', weight:'800', maxWidth: w-44 });

  const ax = x+10, ay = yy+38, aw = w-20, ah = small?50:64;
  roundRect(ctx, ax, ay, aw, ah, 6);
  const ag = ctx.createLinearGradient(ax, ay, ax, ay+ah);
  ag.addColorStop(0, '#3a2a22'); ag.addColorStop(1, '#1a1412');
  ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = 'rgba(255,140,70,0.25)'; ctx.lineWidth = 1; ctx.stroke();
  drawCardArt(ctx, card, ax, ay, aw, ah);

  drawText(ctx, card.type.toUpperCase(), x + w/2, yy+ (small?96:112), { size: 9, color:'#c9a87a', align:'center', baseline:'middle', weight:'700' });
  const lines = String(card.desc).split('\n');
  for (let i = 0; i < lines.length; i++) {
    drawText(ctx, lines[i], x + w/2, yy + (small?112:132) + i*16, { size: 12, color:'#efe2c6', align:'center', baseline:'middle', weight:'600', maxWidth: w-16 });
  }
  if (card.upgraded) drawText(ctx, 'UPGRADED', x + w/2, yy + h - 10, { size: 9, color:'#9be07a', align:'center', baseline:'middle' });
  if (indexLabel !== null && indexLabel !== undefined) drawText(ctx, String(indexLabel), x + w/2, yy + h + 14, { size: 12, color:'#d8c090', align:'center', baseline:'middle' });
  if (disabled) { ctx.globalAlpha = 0.45; roundRect(ctx, x, yy, w, h, 10); ctx.fillStyle = '#000'; ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore();
}

function drawIntentIcon(ctx, intent, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  if (intent === 'attack') {
    ctx.strokeStyle = '#ff7a5a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-size*0.6, size*0.6); ctx.lineTo(size*0.6, -size*0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(size*0.1, -size*0.6); ctx.lineTo(size*0.6, -size*0.6); ctx.lineTo(size*0.6, -size*0.1); ctx.stroke();
  } else if (intent === 'defend') {
    ctx.strokeStyle = '#7cc8ff'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -size*0.7); ctx.lineTo(size*0.6, -size*0.2); ctx.lineTo(size*0.4, size*0.6); ctx.lineTo(0, size*0.8); ctx.lineTo(-size*0.4, size*0.6); ctx.lineTo(-size*0.6, -size*0.2);
    ctx.closePath(); ctx.stroke();
  } else if (intent === 'buff') {
    ctx.strokeStyle = '#ffbf60'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -size*0.7); ctx.lineTo(0, size*0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-size*0.5, -size*0.1); ctx.lineTo(0, -size*0.7); ctx.lineTo(size*0.5, -size*0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-size*0.4, 0.2*size); ctx.lineTo(size*0.4, 0.2*size); ctx.stroke();
  } else if (intent === 'debuff') {
    ctx.strokeStyle = '#c99cff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0,0,size*0.45,0,Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-size*0.55, -size*0.55); ctx.lineTo(size*0.55, size*0.55); ctx.stroke();
  } else {
    ctx.strokeStyle = '#ccc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0,0,size*0.4,0,Math.PI*2); ctx.stroke();
  }
  ctx.restore();
}

export function drawEnemy(ctx, enemy, x, y, selected) {
  enemy.x = x; enemy.y = y;
  const w = 150, h = 140;
  const bob = 0;
  ctx.save();
  if (selected && enemy.alive) { ctx.shadowColor = '#ffb060'; ctx.shadowBlur = 18; }
  // body panel
  drawPanel(ctx, x - w/2, y - h/2 + bob, w, h, { fill: enemy.alive ? '#221a18' : '#1a1615', stroke: selected ? '#ffb060' : '#5a3a2a', radius: 10, alpha: enemy.alive ? 1 : 0.45 });
  ctx.restore();

  // art glyph
  ctx.save();
  ctx.globalAlpha = enemy.alive ? 1 : 0.35;
  const cy = y + 10;
  if (enemy.art === 'hound') {
    ctx.fillStyle = '#8a6a58';
    ctx.beginPath(); ctx.ellipse(x, cy, 42, 24, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#6a4a3a';
    ctx.beginPath(); ctx.moveTo(x+28, cy-10); ctx.lineTo(x+58, cy-18); ctx.lineTo(x+50, cy+6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c44'; ctx.beginPath(); ctx.arc(x+40, cy-6, 3, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#b09080'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x-30, cy+10); ctx.lineTo(x-48, cy+28); ctx.stroke();
  } else if (enemy.art === 'wisp') {
    ctx.fillStyle = '#ff8a40';
    ctx.beginPath(); ctx.arc(x, cy, 28, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffd080';
    ctx.beginPath(); ctx.arc(x, cy, 16, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ff5a20';
    for(let i=0;i<5;i++){ ctx.beginPath(); ctx.ellipse(x-20+i*10, cy+22-i%2*4, 6, 14, 0, 0, Math.PI*2); ctx.fill(); }
  } else if (enemy.art === 'sentinel') {
    ctx.fillStyle = '#7a8690';
    ctx.fillRect(x-28, cy-28, 56, 56);
    ctx.fillStyle = '#9aa6b0';
    ctx.fillRect(x-18, cy-38, 36, 14);
    ctx.fillStyle = '#556068';
    ctx.fillRect(x-10, cy-10, 20, 28);
    ctx.strokeStyle = '#c8d4de'; ctx.lineWidth=2; ctx.strokeRect(x-28, cy-28, 56, 56);
  } else if (enemy.art === 'knight') {
    ctx.fillStyle = '#8a5a4a';
    ctx.beginPath(); ctx.moveTo(x, cy-40); ctx.lineTo(x+28, cy-10); ctx.lineTo(x+20, cy+28); ctx.lineTo(x-20, cy+28); ctx.lineTo(x-28, cy-10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c07050'; ctx.fillRect(x-8, cy-48, 16, 18);
    ctx.fillStyle = '#ffd080'; ctx.fillRect(x-3, cy-42, 6, 4);
    ctx.strokeStyle = '#d8a080'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(x+20, cy-20); ctx.lineTo(x+44, cy+24); ctx.stroke();
  } else if (enemy.art === 'boss') {
    ctx.fillStyle = '#5a3a32';
    ctx.beginPath(); ctx.moveTo(x, cy-52); ctx.lineTo(x+46, cy-10); ctx.lineTo(x+38, cy+40); ctx.lineTo(x-38, cy+40); ctx.lineTo(x-46, cy-10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a4a3a';
    ctx.beginPath(); ctx.moveTo(x-24, cy-20); ctx.lineTo(x, cy-56); ctx.lineTo(x+24, cy-20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7040'; ctx.beginPath(); ctx.arc(x, cy-6, 10, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffd090'; ctx.beginPath(); ctx.arc(x, cy-6, 4, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#d8a070'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x-46, cy-10); ctx.lineTo(x-58, cy-44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+46, cy-10); ctx.lineTo(x+58, cy-44); ctx.stroke();
  } else {
    ctx.fillStyle = '#886'; ctx.fillRect(x-20, cy-20, 40, 40);
  }
  ctx.restore();

  // intent (above name, with clear spacing)
  if (enemy.alive && enemy.nextMove) {
    const iy = y - h/2 - 46;
    drawPanel(ctx, x-50, iy-16, 100, 32, { fill:'#221916', stroke:'#6a4a30', radius:6 });
    drawIntentIcon(ctx, enemy.nextMove.intent, x-30, iy, 10);
    const label = enemy.nextMove.intent === 'attack' ? `${enemy.nextMove.value}` :
                  enemy.nextMove.intent === 'defend' ? `${enemy.nextMove.value}` :
                  enemy.nextMove.intent;
    drawText(ctx, label, x-12, iy+1, { size: 12, color:'#f0dcc0', align:'left', baseline:'middle', weight:'800' });
    drawText(ctx, enemy.nextMove.label, x+10, iy+1, { size: 9, color:'#c8aa88', align:'left', baseline:'middle', maxWidth: 34 });
  }

  // name (below intent)
  drawText(ctx, enemy.name, x, y - h/2 - 14, { size: 14, color: enemy.alive ? '#f0dfc8' : '#777', align:'center', baseline:'middle', weight:'800', shadow:true });

  // HP bar
  const bw = 140, bh = 14;
  const bx = x - bw/2, by = y + h/2 - 10;
  ctx.fillStyle = '#2a1210'; roundRect(ctx,bx,by,bw,bh,4); ctx.fill();
  const ratio = clamp(enemy.hp / enemy.maxHp, 0, 1);
  ctx.fillStyle = '#b03028'; roundRect(ctx,bx,by,bw*ratio,bh,4); ctx.fill();
  ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth=1; roundRect(ctx,bx,by,bw,bh,4); ctx.stroke();
  drawText(ctx, `${Math.max(0, enemy.hp)}/${enemy.maxHp} HP`, x, by + bh/2 + 1, { size: 10, color:'#ffe8d0', align:'center', baseline:'middle', weight:'700' });

  // block (offset above-left of HP bar to avoid overlap)
  if (enemy.block > 0) {
    const bbx = bx - 16;
    const bby = by - 10;
    ctx.fillStyle = '#3a78b0'; ctx.beginPath(); ctx.arc(bbx, bby, 13, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#9cd0ff'; ctx.lineWidth=1.5; ctx.stroke();
    drawText(ctx, String(enemy.block), bbx, bby + 1, { size: 10, color:'#fff', align:'center', baseline:'middle', weight:'800' });
  }

  // status badges
  let sx = x - 40;
  const sy = y + h/2 + 18;
  if (enemy.weak > 0) { drawBadge(ctx, sx, sy, `W${enemy.weak}`, '#9a6ac8'); sx += 34; }
  if (enemy.vuln > 0) { drawBadge(ctx, sx, sy, `V${enemy.vuln}`, '#d89050'); sx += 34; }
  if (enemy.burn > 0) { drawBadge(ctx, sx, sy, `B${enemy.burn}`, '#e06030'); sx += 34; }
  if (enemy.strength > 0) { drawBadge(ctx, sx, sy, `S${enemy.strength}`, '#d06050'); sx += 34; }

  if (!enemy.alive) {
    drawText(ctx, 'DEFEATED', x, y, { size: 16, color:'#a09080', align:'center', baseline:'middle', weight:'800' });
  }
}

function drawBadge(ctx, x, y, text, color) {
  ctx.save();
  roundRect(ctx, x-14, y-9, 28, 18, 5);
  ctx.fillStyle = color; ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke();
  drawText(ctx, text, x, y+1, { size: 10, color: '#f0e0d0', align:'center', baseline:'middle', weight:'800' });
  ctx.restore();
}

export function drawPlayer(ctx, player, x, y) {
  // player panel
  drawPanel(ctx, x-90, y-60, 180, 150, { fill:'#1e1917', stroke:'#7a4a30', radius:10 });
  // avatar: ember helm
  ctx.save();
  ctx.fillStyle = '#6a5a50';
  ctx.beginPath(); ctx.moveTo(x, y-30); ctx.lineTo(x+28, y-5); ctx.lineTo(x+22, y+30); ctx.lineTo(x-22, y+30); ctx.lineTo(x-28, y-5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff8a40';
  ctx.beginPath(); ctx.arc(x, y-2, 7, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#ffd090';
  ctx.beginPath(); ctx.arc(x, y-2, 3, 0, Math.PI*2); ctx.fill();
  // shoulders
  ctx.fillStyle = '#5a4a42';
  ctx.fillRect(x-44, y+10, 20, 16); ctx.fillRect(x+24, y+10, 20, 16);
  ctx.restore();

  drawText(ctx, 'The Cinderbound', x, y-48, { size: 13, color:'#f0dcc0', align:'center', baseline:'middle', weight:'800' });

  // HP bar
  const bw = 160, bh = 18;
  const bx = x - bw/2, by = y + 54;
  ctx.fillStyle = '#2a1210'; roundRect(ctx,bx,by,bw,bh,5); ctx.fill();
  const ratio = clamp(player.hp / player.maxHp, 0, 1);
  ctx.fillStyle = '#a83028'; roundRect(ctx,bx,by,bw*ratio,bh,5); ctx.fill();
  ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth=1.5; roundRect(ctx,bx,by,bw,bh,5); ctx.stroke();
  drawText(ctx, `${player.hp}/${player.maxHp} HP`, x, by + bh/2 + 1, { size: 11, color:'#ffe8d0', align:'center', baseline:'middle', weight:'800' });

  // block
  if (player.block > 0) {
    ctx.fillStyle = '#3a78b0'; ctx.beginPath(); ctx.arc(bx - 12, by + 9, 14, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#9cd0ff'; ctx.lineWidth=2; ctx.stroke();
    drawText(ctx, String(player.block), bx - 12, by + 10, { size: 12, color:'#fff', align:'center', baseline:'middle', weight:'800' });
  }

  // statuses
  let sx = x - 50;
  const sy = y + 86;
  if (player.weak > 0) { drawBadge(ctx, sx, sy, `Weak ${player.weak}`, '#9a6ac8'); sx += 58; }
  if (player.vuln > 0) { drawBadge(ctx, sx, sy, `Vuln ${player.vuln}`, '#d89050'); sx += 58; }
  if (player.strength > 0) { drawBadge(ctx, sx, sy, `Str ${player.strength}`, '#d06050'); sx += 58; }
}

export function drawEnergy(ctx, energy, maxEnergy, x, y) {
  drawText(ctx, 'ENERGY', x, y - 26, { size: 11, color:'#d8c090', align:'center', baseline:'middle', weight:'700' });
  for (let i = 0; i < maxEnergy; i++) {
    const cx = x - ((maxEnergy - 1) * 18) / 2 + i * 18;
    ctx.beginPath();
    ctx.arc(cx, y, 12, 0, Math.PI*2);
    if (i < energy) {
      const g = ctx.createRadialGradient(cx-3, y-3, 2, cx, y, 12);
      g.addColorStop(0, '#fff0a0'); g.addColorStop(1, '#e09020');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = '#2a231e';
    }
    ctx.fill();
    ctx.strokeStyle = i < energy ? '#ffcc70' : '#5a4a3a';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawText(ctx, `${energy}/${maxEnergy}`, x, y + 24, { size: 13, color:'#ffe8b0', align:'center', baseline:'middle', weight:'800' });
}

export function drawPileCounters(ctx, drawCount, discardCount, exhaustCount) {
  // draw pile
  drawPanel(ctx, 20, 400, 110, 60, { fill:'#1b1715', stroke:'#5a4332', radius:8 });
  drawText(ctx, 'DRAW', 75, 415, { size: 10, color:'#c8aa88', align:'center', baseline:'middle' });
  drawText(ctx, String(drawCount), 75, 438, { size: 24, color:'#f0dcc0', align:'center', baseline:'middle', weight:'800' });
  // little card stack icon
  ctx.strokeStyle = '#8a6a50'; ctx.lineWidth=1.5;
  ctx.strokeRect(28, 418, 16, 22); ctx.strokeRect(32, 414, 16, 22);

  // discard pile
  drawPanel(ctx, 1150, 400, 110, 60, { fill:'#1b1715', stroke:'#5a4332', radius:8 });
  drawText(ctx, 'DISCARD', 1205, 415, { size: 10, color:'#c8aa88', align:'center', baseline:'middle' });
  drawText(ctx, String(discardCount), 1205, 438, { size: 24, color:'#f0dcc0', align:'center', baseline:'middle', weight:'800' });
  ctx.strokeStyle = '#8a6a50'; ctx.lineWidth=1.5;
  ctx.strokeRect(1232, 418, 16, 22); ctx.strokeRect(1236, 422, 16, 22);

  // exhaust (small)
  drawText(ctx, `Exhaust: ${exhaustCount}`, 640, 468, { size: 10, color:'#8a7a6a', align:'center', baseline:'middle' });
}

export function drawEndTurnButton(ctx, x, y, w, h, hovered, enabled) {
  ctx.save();
  if (hovered && enabled) { ctx.shadowColor = '#ff9a50'; ctx.shadowBlur = 14; }
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = enabled ? (hovered ? '#7a3a22' : '#5a2a18') : '#3a2a24';
  ctx.fill();
  ctx.strokeStyle = enabled ? '#d08050' : '#6a4a3a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'END TURN', x + w/2, y + h/2 + 1, { size: 16, color: enabled ? '#ffe8c8' : '#8a7a6a', align:'center', baseline:'middle', weight:'800' });
  drawText(ctx, '[E]', x + w/2, y + h + 12, { size: 10, color:'#a89078', align:'center', baseline:'middle' });
}

export function drawTopHud(ctx, state) {
  drawText(ctx, 'CINDER THRONE', 20, 28, { size: 20, color:'#f0c888', align:'left', baseline:'middle', weight:'800', shadow:true });
  const floor = state.map ? (state.map.currentId ? (state.map.nodes.find(n=>n.id===state.map.currentId)?.floor ?? -1) + 1 : 0) : 0;
  const floorLabel = state.screen === 'map' ? `Map` : `Floor ${Math.max(1, floor)}`;
  drawText(ctx, floorLabel, 300, 28, { size: 14, color:'#dcc8a8', align:'left', baseline:'middle' });
  drawText(ctx, `HP ${state.player.hp}/${state.player.maxHp}`, 430, 28, { size: 14, color:'#f0a090', align:'left', baseline:'middle', weight:'800' });
  drawText(ctx, `Gold ${state.gold}`, 580, 28, { size: 14, color:'#f0d070', align:'left', baseline:'middle' });
  drawText(ctx, `Deck ${state.player.deck.length}`, 700, 28, { size: 14, color:'#c8d8e8', align:'left', baseline:'middle' });
  drawText(ctx, `Seed ${state.seed}`, 820, 28, { size: 12, color:'#9a8a78', align:'left', baseline:'middle' });
  const hint = state.screen === 'combat' ? '1-5 play card  |  E end turn  |  Click enemies to target' :
               state.screen === 'map' ? 'Click a glowing node to travel' :
               state.screen === 'reward' ? 'Click a card to add it to your deck' :
               state.screen === 'rest' ? 'Choose: Rest or Upgrade' :
               state.screen === 'title' ? 'Press Enter to begin' : '';
  drawText(ctx, hint, 1260, 28, { size: 12, color:'#b8a890', align:'right', baseline:'middle' });
}

export function drawTitle(ctx, state) {
  drawBackground(ctx, state.tick);
  // big emblem
  ctx.save();
  const cx = 640, cy = 210;
  const rg = ctx.createRadialGradient(cx, cy+30, 20, cx, cy+30, 220);
  rg.addColorStop(0, 'rgba(255,100,30,0.25)');
  rg.addColorStop(1, 'rgba(255,60,10,0)');
  ctx.fillStyle = rg; ctx.fillRect(340, 40, 600, 360);

  // throne silhouette
  ctx.fillStyle = '#2a1e1a';
  ctx.beginPath();
  ctx.moveTo(cx, cy-110); ctx.lineTo(cx+90, cy-20); ctx.lineTo(cx+70, cy+100); ctx.lineTo(cx-70, cy+100); ctx.lineTo(cx-90, cy-20);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a4a2a'; ctx.lineWidth = 3; ctx.stroke();
  // ember core
  const eg = ctx.createRadialGradient(cx, cy, 5, cx, cy, 50);
  eg.addColorStop(0, '#ffe0a0'); eg.addColorStop(0.4, '#ff8030'); eg.addColorStop(1, 'rgba(255,60,10,0)');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(cx, cy, 50, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#ffb060'; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI*2); ctx.fill();
  ctx.restore();

  drawText(ctx, 'CINDER THRONE', 640, 120, { size: 64, color:'#f3d090', align:'center', baseline:'middle', weight:'800', shadow:true });
  drawText(ctx, 'A Roguelike Deckbuilder', 640, 168, { size: 20, color:'#d8a870', align:'center', baseline:'middle', weight:'600', shadow:true });

  // prompt
  const pulse = 0.6 + 0.4 * ((Math.sin(state.tick * 0.08) + 1) / 2);
  drawText(ctx, 'Press Enter to begin', 640, 360, { size: 26, color:'#ffe8b8', align:'center', baseline:'middle', weight:'800', alpha:pulse, shadow:true });
  drawText(ctx, 'Build your deck. Climb the ash. Claim the throne.', 640, 400, { size: 14, color:'#b8a090', align:'center', baseline:'middle' });

  // small card fan decoration
  const cards = [
    { name:'Cinder Strike', color:'#c45a2a', cost:1, type:'attack', desc:'Deal 6 damage.', defId:'strike', upgraded:false },
    { name:'Iron Ward', color:'#6a7a8a', cost:1, type:'skill', desc:'Gain 5 block.', defId:'ironWard', upgraded:false },
    { name:'Ember Lash', color:'#e07a2f', cost:1, type:'attack', desc:'Deal 4 damage.\nApply 2 Ember.', defId:'ember', upgraded:false },
  ];
  const baseX = 640 - 170;
  for (let i=0;i<cards.length;i++) {
    ctx.save();
    const dx = baseX + i*120;
    const dy = 420;
    ctx.translate(dx+55, dy+40);
    ctx.rotate((i-1) * 0.08);
    ctx.translate(-(dx+55), -(dy+40));
    drawCard(ctx, cards[i], dx, 250, 110, 150, { small:true });
    ctx.restore();
  }

  drawText(ctx, 'Click / Keys 1-5 play cards  |  E end turn  |  Enter start', 640, 462, { size: 12, color:'#8a7a68', align:'center', baseline:'middle' });
}
