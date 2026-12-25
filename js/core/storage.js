// localStorage can fail (for example in private mode), so every call is guarded
const SCORES = 'gravelight.scores';
const MUTED = 'gravelight.muted';   // old key, kept only for migration
const PROFILE = 'gravelight.profile';

const DEFAULT_PROFILE = {
  coins: 0,
  outfits: { wanderer: true },   // owned outfits
  equipped: 'wanderer',
  upgrades: {},                  // e.g. { shield: { level: 1, runs: 4 } }
  volume: 80                     // 0 to 100
};

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The game still works, the value just isn't saved
  }
}

export const loadScores = () => read(SCORES, []);
export const loadMuted = () => read(MUTED, false);
export const saveMuted = (muted) => write(MUTED, muted);

// Keeps the best five and says whether this one is a new record
export function addScore(score) {
  const scores = loadScores();
  const isRecord = score > (scores[0] ?? 0);
  const best = [...scores, score].sort((a, b) => b - a).slice(0, 5);
  write(SCORES, best);
  return { isRecord, best: best[0] };
}

// --- Profile: coins, outfits, upgrades and volume -------------------------

// Merge saved data onto the defaults so missing fields never crash anything
function cleanProfile(saved) {
  const p = { ...DEFAULT_PROFILE, ...(saved || {}) };
  p.coins = Math.max(0, Math.floor(Number(p.coins) || 0));
  p.volume = Math.max(0, Math.min(100, Number(p.volume ?? DEFAULT_PROFILE.volume)));
  p.outfits = { wanderer: true, ...(p.outfits || {}) };
  p.equipped = typeof p.equipped === 'string' && p.outfits[p.equipped] ? p.equipped : 'wanderer';
  p.upgrades = p.upgrades && typeof p.upgrades === 'object' ? p.upgrades : {};
  return p;
}

export function loadProfile() {
  const saved = read(PROFILE, null);
  if (saved) return cleanProfile(saved);

  // First time with the new save format: migrate the old muted flag
  const profile = cleanProfile(null);
  if (loadMuted() === true) profile.volume = 0;
  write(PROFILE, profile);
  return profile;
}

export function saveProfile(profile) {
  write(PROFILE, cleanProfile(profile));
}

export function loadVolume() {
  return loadProfile().volume;
}

export function saveVolume(volume) {
  const profile = loadProfile();
  profile.volume = Math.max(0, Math.min(100, Number(volume) || 0));
  saveProfile(profile);
}

// Delete coins, outfits, upgrades and high scores, but keep the volume
export function resetProgress() {
  const current = loadProfile();
  write(PROFILE, cleanProfile({ ...DEFAULT_PROFILE, volume: current.volume }));
  write(SCORES, []);
}

// Add coins to the saved total and return the new total
export function bankCoins(amount) {
  if (!amount) return loadProfile().coins;
  const profile = loadProfile();
  profile.coins += Math.max(0, Math.floor(amount));
  saveProfile(profile);
  return profile.coins;
}

// Spend coins if affordable. Returns true on success.
export function spendCoins(amount) {
  const profile = loadProfile();
  if (profile.coins < amount) return false;
  profile.coins -= amount;
  saveProfile(profile);
  return true;
}

export function buyOutfit(id, price) {
  const profile = loadProfile();
  if (profile.outfits[id]) return false;
  if (profile.coins < price) return false;
  profile.coins -= price;
  profile.outfits[id] = true;
  saveProfile(profile);
  return true;
}

export function equipOutfit(id) {
  const profile = loadProfile();
  if (!profile.outfits[id]) return false;
  profile.equipped = id;
  saveProfile(profile);
  return true;
}

// Buy or refresh an upgrade to the given level for a number of runs.
export function buyUpgrade(id, price, level, runs) {
  const profile = loadProfile();
  if (profile.coins < price) return false;
  profile.coins -= price;
  profile.upgrades[id] = { level, runs };
  saveProfile(profile);
  return true;
}

// Use one run of an active upgrade. Returns the level (0 if none left).
export function consumeUpgradeRun(id) {
  const profile = loadProfile();
  const up = profile.upgrades[id];
  if (!up || up.runs <= 0) return 0;
  up.runs -= 1;
  if (up.runs <= 0) up.level = 0;
  saveProfile(profile);
  return up.level;
}