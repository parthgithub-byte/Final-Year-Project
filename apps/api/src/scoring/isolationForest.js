// Isolation Forest (Liu et al., 2008), written out in ~100 lines so we can explain every step
// and so training with the same seed always gives the same model (test T2).
//
// Idea: an unusual point is easy to separate from the rest, so random splits isolate it
// after only a few steps. A short average path length => a high anomaly score.

const EULER = 0.5772156649;

// c(n): average path length of an unsuccessful search in a binary tree of n points.
// Used both to normalise the score and to estimate the rest of the path below a leaf.
export function c(n) {
  if (n <= 1) return 0;
  if (n === 2) return 1;
  return 2 * (Math.log(n - 1) + EULER) - (2 * (n - 1)) / n;
}

// Small seeded PRNG (mulberry32). Math.random cannot be seeded.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Trees are stored flat so the model JSON stays small:
//   internal node: [featureIndex, splitValue, leftIndex, rightIndex]
//   leaf:          [-1, size]
function buildTree(points, maxDepth, random) {
  const nodes = [];
  const grow = (pts, depth) => {
    const at = nodes.length;
    nodes.push(null);
    if (depth >= maxDepth || pts.length <= 1) {
      nodes[at] = [-1, pts.length];
      return at;
    }
    // only features that still vary can split this group
    const dims = pts[0].length;
    const usable = [];
    for (let f = 0; f < dims; f++) {
      let min = Infinity;
      let max = -Infinity;
      for (const p of pts) {
        if (p[f] < min) min = p[f];
        if (p[f] > max) max = p[f];
      }
      if (max > min) usable.push([f, min, max]);
    }
    if (usable.length === 0) {
      nodes[at] = [-1, pts.length];
      return at;
    }
    const [f, min, max] = usable[Math.floor(random() * usable.length)];
    const split = round(min + random() * (max - min));
    const left = pts.filter((p) => p[f] < split);
    const right = pts.filter((p) => p[f] >= split);
    const l = grow(left, depth + 1);
    const r = grow(right, depth + 1);
    nodes[at] = [f, split, l, r];
    return at;
  };
  grow(points, 0);
  return nodes;
}

export function train(data, { trees = 100, sampleSize = 256, seed = 42, features = [], version = "1" } = {}) {
  const random = rng(seed);
  const psi = Math.min(sampleSize, data.length);
  const maxDepth = Math.ceil(Math.log2(psi));
  const forest = [];
  for (let t = 0; t < trees; t++) {
    // sample psi points without replacement (partial Fisher-Yates)
    const idx = data.map((_, i) => i);
    for (let i = 0; i < psi; i++) {
      const j = i + Math.floor(random() * (idx.length - i));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    forest.push(buildTree(idx.slice(0, psi).map((i) => data[i]), maxDepth, random));
  }
  return { kind: "isolation-forest", version, features, trees: forest.length, sampleSize: psi, seed, forest };
}

function pathLength(tree, x) {
  let i = 0;
  let depth = 0;
  for (;;) {
    const node = tree[i];
    if (node[0] === -1) return depth + c(node[1]); // unfinished part of the path, estimated
    i = x[node[0]] < node[1] ? node[2] : node[3];
    depth++;
  }
}

// s(x) = 2^(-E[h(x)] / c(psi)): ~1 very unusual, ~0.5 normal, lower = very ordinary
export function score(model, x) {
  const mean = model.forest.reduce((sum, tree) => sum + pathLength(tree, x), 0) / model.forest.length;
  return round(Math.pow(2, -mean / c(model.sampleSize)));
}

function round(v) {
  return Math.round(v * 10000) / 10000;
}
