import { randInt, pick, shuffle } from './rng.js';

const NODE_TYPES = ['combat', 'combat', 'combat', 'rest', 'treasure', 'elite'];

function makeNode(id, floor, col, type) {
  return { id, floor, col, type, next: [], done: false, accessible: false };
}

export function generateMap(rng) {
  // 3 floors of 3 nodes + boss
  const floors = [];
  let id = 0;
  for (let f = 0; f < 3; f++) {
    const floor = [];
    // ensure some variety per floor
    const types = shuffle(rng, NODE_TYPES.slice());
    // guarantee at least one combat and no duplicate rest/treasure heavy weirdness
    const picked = [types[0], types[1], types[2]];
    if (!picked.includes('combat')) picked[0] = 'combat';
    for (let c = 0; c < 3; c++) {
      floor.push(makeNode('n' + (id++), f, c, picked[c]));
    }
    floors.push(floor);
  }
  // boss floor
  const boss = makeNode('boss', 3, 1, 'boss');
  floors.push([boss]);

  // connect floors: each node connects to 1-2 nodes in next floor, ensure coverage
  for (let f = 0; f < floors.length - 1; f++) {
    const cur = floors[f];
    const next = floors[f + 1];
    // ensure every next node has at least one incoming
    for (const n of next) {
      const from = pick(rng, cur);
      if (!from.next.includes(n.id)) from.next.push(n.id);
    }
    // ensure every current node has at least one outgoing
    for (const node of cur) {
      if (node.next.length === 0) {
        const to = pick(rng, next);
        node.next.push(to.id);
      }
      // maybe add extra edge
      if (next.length > 1 && rng() < 0.45) {
        const to = pick(rng, next);
        if (!to.next) {}
        if (!node.next.includes(to.id)) node.next.push(to.id);
      }
    }
  }

  // flatten & set accessibility
  const nodes = [];
  for (const f of floors) for (const n of f) nodes.push(n);
  // floor 0 accessible
  for (const n of floors[0]) n.accessible = true;

  return { floors, nodes, currentId: null };
}

export function getNode(map, id) {
  return map.nodes.find(n => n.id === id) || null;
}

export function nodeAt(map, floor, col) {
  return (map.floors[floor] || []).find(n => n.col === col) || null;
}

export function canSelectNode(map, nodeId) {
  const node = getNode(map, nodeId);
  if (!node) return false;
  if (node.done) return false;
  if (map.currentId === null) return node.floor === 0;
  const cur = getNode(map, map.currentId);
  if (!cur) return node.floor === 0;
  if (!cur.done) return false;
  return cur.next.includes(nodeId);
}

export function markNodeDone(map, nodeId) {
  const node = getNode(map, nodeId);
  if (!node) return;
  node.done = true;
  map.currentId = nodeId;
  // unlock next
  for (const id of node.next) {
    const n = getNode(map, id);
    if (n) n.accessible = true;
  }
}

export function mapAllDone(map) {
  const boss = map.nodes.find(n => n.type === 'boss');
  return !!(boss && boss.done);
}

export function nodeCenter(node, layout) {
  // layout: {x,y,w,h}
  const floorCount = layout.floorCount;
  const f = node.floor;
  const y = layout.y + layout.h - 60 - f * layout.floorGap;
  let x;
  const count = layout.floorSizes[f] || 1;
  const spacing = layout.w / (count + 1);
  // find index among floor
  x = layout.x + spacing * (node.colIndex + 1);
  return { x, y };
}

export function computeNodePositions(map, layout) {
  const positions = {};
  const { x, y, w, h } = layout;
  const floorCount = map.floors.length;
  const floorGap = (h - 120) / Math.max(1, floorCount - 1);
  for (let f = 0; f < map.floors.length; f++) {
    const floor = map.floors[f];
    const yy = y + h - 60 - f * floorGap;
    const spacing = w / (floor.length + 1);
    for (let i = 0; i < floor.length; i++) {
      const n = floor[i];
      positions[n.id] = { x: x + spacing * (i + 1), y: yy, r: 28 };
    }
  }
  return positions;
}
