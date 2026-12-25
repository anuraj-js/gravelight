// Obstacle sizes. "bottom" is the height of its lower edge above the ground.
export const TYPES = {
  root:   { width: 30, bottom: 0,  height: 18 },   // jump
  spikes: { width: 44, bottom: 0,  height: 22 },   // jump
  gap:    { width: 80, bottom: 0,  height: 0 },    // jump
  branch: { width: 40, bottom: 36, height: 500 },  // slide
  tree:   { width: 36, bottom: 0,  height: 26 }    // jump (falling tree event)
};

// Fairness rules, in seconds of running time (so they hold at any speed)
export const EDGE_WAIT = 0.45;    // clear path at the start and end of a chunk
export const INNER_WAIT = 0.85;   // clear path between obstacles in a chunk

// Each step is [obstacle, seconds of clear path before it].
// "level" says how far into the run the chunk can appear.
export const CHUNKS = [
  { level: 0, steps: [['root', 0.8]] },
  { level: 0, steps: [['gap', 0.8]] },
  { level: 0, steps: [['branch', 0.8]] },
  { level: 0, steps: [['spikes', 1.0]] },
  { level: 1, steps: [['root', 0.5], ['branch', 0.95]] },
  { level: 1, steps: [['branch', 0.5], ['gap', 0.9]] },
  { level: 1, steps: [['spikes', 0.5], ['spikes', 0.95]] },
  { level: 2, steps: [['gap', 0.45], ['branch', 0.9], ['root', 0.85]] },
  { level: 2, steps: [['root', 0.45], ['gap', 0.85], ['spikes', 0.85]] }
];

// Stop straight away if a chunk we add later breaks the rules
CHUNKS.forEach((chunk, i) => {
  chunk.steps.forEach(([type, wait], n) => {
    const minimum = n === 0 ? EDGE_WAIT : INNER_WAIT;
    if (!TYPES[type] || wait < minimum) throw new Error(`Chunk ${i} is unfair at step ${n}`);
  });
});
