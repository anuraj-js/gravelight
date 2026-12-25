// Shop prices and items live in this single data file.

export const OUTFITS = [
  { id: 'wanderer',   name: 'Wanderer',   price: 0,   palette: { body: '#d9d4c4', far: '#76705f', scarf: '#f0a640', wound: '#8c2f2f' } },
  { id: 'gravedigger', name: 'Gravedigger', price: 150, palette: { body: '#8d8a80', far: '#4e4c46', scarf: '#b07a3a', wound: '#6f2323' } },
  { id: 'crimson',    name: 'Crimson',    price: 300, palette: { body: '#c23b3b', far: '#6d2020', scarf: '#ffb347', wound: '#3a0d0d' } },
  { id: 'spectre',    name: 'Spectre',    price: 600, palette: { body: '#b9e2f2', far: '#6f97a8', scarf: '#e8f7ff', wound: '#4a2a5a' } }
];

export const UPGRADES = [
  { id: 'shield',   name: 'Shield',     prices: [100, 220] },
  { id: 'magnet',   name: 'Magnet',     prices: [100, 220] },
  { id: 'immortal', name: 'Immortality', prices: [100, 220] }
];