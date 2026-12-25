// localStorage can fail (for example in private mode), so every call is guarded
const SCORES = 'gravelight.scores';
const MUTED = 'gravelight.muted';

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
