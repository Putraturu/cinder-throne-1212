import { drawPanel, drawText } from './render.js';
import { computeNodePositions, canSelectNode, getNode } from './map.js';

function typeColor(type) {
  if (type === 'combat') return '#c86a40';
  if (type === 'elite') return '#d06090';
  if (type === 'rest') return '#70c080';
  if (type === 'treasure') return '#e0c060';
  if (type === 'boss') return '#ff6040';
  return '#aaa';
}

function typeLabel(type) {
  if (type === 'combat') return 'COMBAT';
  if (type === 'elite') return 'ELITE';
  if (type === 'rest') return 'REST';
  if (type === 'treasure') return 'TREASURE';
  if (type === 'boss') return 'BOSS';
  return type;
}

function drawNodeIcon(ctx, type, x, y) {
  ctx.save();
  ctx.strokeStyle = '#f0e0c8';
  ctx.lineWidth = 2;
  if (type === 'combat') {
    // crossed swords
    ctx.beginPath(); ctx.moveTo(x-8,y+8); ctx.lineTo(x+8,y-8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+8,y+8); ctx.lineTo(x-8,y-8); ctx.stroke();
  } else if (type === 'elite') {
    // skull-ish
    ctx.beginPath(); ctx.arc(x, y-2, 7, Math.PI, 0); ctx.lineTo(x+7,y+6); ctx.lineTo(x-7,y+6); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#f0e0c8'; ctx.fillRect(x-4,y+1,2,4); ctx.fillRect(x+2,y+1,2,4);
  } else if (type === 'rest') {
    // campfire
    ctx.strokeStyle = '#ffd080';
    ctx.beginPath(); ctx.moveTo(x-8,y+8); ctx.lineTo(x,y-8); ctx.lineTo(x+8,y+8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x-5,y+8); ctx.lineTo(x+5,y+8); ctx.stroke();
  } else if (type === 'treasure') {
    // chest
    ctx.strokeStyle = '#ffe090';
    ctx.strokeRect(x-9,y-4,18,12);
    ctx.beginPath(); ctx.moveTo(x-9,y-4); ctx.lineTo(x,y-10); ctx.lineTo(x+9,y-4); ctx.stroke();
  } else if (type === 'boss') {
    // crown
    ctx.strokeStyle = '#ffd070';
    ctx.beginPath(); ctx.moveTo(x-10,y+8); ctx.lineTo(x-10,y-4); ctx.lineTo(x-4,y+2); ctx.lineTo(x,y-8); ctx.lineTo(x+4,y+2); ctx.lineTo(x+10,y-4); ctx.lineTo(x+10,y+8); ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}

export function drawMapScreen(ctx, state) {
  const map = state.map;
  if (!map) return;
  const layout = { x: 240, y: 70, w: 800, h: 360 };
  const positions = computeNodePositions(map, layout);

  drawPanel(ctx, 180, 60, 920, 390, { fill:'#181412', stroke:'#6a442c', radius:10 });
  drawText(ctx, 'THE ASHEN PATH', 640, 86, { size: 24, color:'#f0d090', align:'center', baseline:'middle', weight:'800', shadow:true });
  drawText(ctx, 'Choose your next room. Each step leads closer to the Cinder Throne.', 640, 112, { size: 12, color:'#c8b090', align:'center', baseline:'middle' });

  // edges
  ctx.save();
  for (const node of map.nodes) {
    const from = positions[node.id];
    if (!from) continue;
    for (const nid of node.next) {
      const to = positions[nid];
      if (!to) continue;
      const active = node.done || canSelectNode(map, node.id);
      ctx.strokeStyle = active ? '#8a5a3a' : '#3a2e28';
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // nodes
  for (const node of map.nodes) {
    const pos = positions[node.id];
    if (!pos) continue;
    const selectable = canSelectNode(map, node.id);
    const current = map.currentId === node.id;
    const done = node.done;
    const color = typeColor(node.type);

    ctx.save();
    if (selectable) { ctx.shadowColor = color; ctx.shadowBlur = 18; }
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, pos.r, 0, Math.PI*2);
    ctx.fillStyle = done ? '#2a2522' : (selectable ? '#2a1e18' : '#1a1715');
    ctx.fill();
    ctx.lineWidth = current ? 4 : 2;
    ctx.strokeStyle = current ? '#ffd070' : (selectable ? color : (done ? '#5a4a40' : '#3a3230'));
    ctx.stroke();
    ctx.restore();

    drawNodeIcon(ctx, node.type, pos.x, pos.y);

    const labelColor = selectable ? '#f0e0c8' : (done ? '#7a6a60' : '#6a6058');
    drawText(ctx, typeLabel(node.type), pos.x, pos.y + pos.r + 14, { size: 10, color: labelColor, align:'center', baseline:'middle', weight:'700' });
    if (done) {
      drawText(ctx, 'cleared', pos.x, pos.y + pos.r + 26, { size: 9, color:'#7a8a70', align:'center', baseline:'middle' });
    } else if (selectable) {
      drawText(ctx, 'choose', pos.x, pos.y + pos.r + 26, { size: 9, color:'#f0c080', align:'center', baseline:'middle' });
    }
  }

  // legend
  const legend = [
    { type:'combat', label:'Combat' },
    { type:'elite', label:'Elite' },
    { type:'rest', label:'Rest' },
    { type:'treasure', label:'Treasure' },
    { type:'boss', label:'Boss' },
  ];
  let lx = 260;
  for (const item of legend) {
    ctx.fillStyle = typeColor(item.type);
    ctx.fillRect(lx, 430, 10, 10);
    drawText(ctx, item.label, lx + 16, 436, { size: 10, color:'#c8b8a0', align:'left', baseline:'middle' });
    lx += 110;
  }

  return positions;
}
