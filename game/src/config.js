// Chainspell tuning: every number that shapes a run lives here so the rest of
// the game reads as rules, not magic constants.

export const GRID_COLS = 4;
export const GRID_ROWS = 4;
export const TILE_COUNT = GRID_COLS * GRID_ROWS;

/** Seconds on the clock when a run starts. */
export const START_SECONDS = 75;
/** The clock can never hold more than this, however fast you spell. */
export const MAX_SECONDS = 99;
/** Words needed to climb one level. */
export const WORDS_PER_LEVEL = 4;
/** Longest minimum word length the levels ever demand. */
export const MIN_LENGTH_CAP = 6;

/** Minimum word length at a level: 3 at level 1, then +1 a level. */
export function minLengthForLevel(level) {
  return Math.min(2 + level, MIN_LENGTH_CAP);
}

/** Clock seconds a found word earns back: generous early, tight late. */
export function timeBonusForLevel(level) {
  return Math.max(3, 8 - level);
}

/** Streak multiplier: every third word in a row raises it, capped at x4. */
export function streakMultiplier(streak) {
  return Math.min(1 + Math.floor(streak / 3), 4);
}

/**
 * Letter frequency bag for fresh tiles: common letters turn up often, rare
 * letters stay special. Vowels are plentiful so grids stay spellable.
 */
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

/** Scrabble-style letter values: rare letters are worth spelling. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** Points for one accepted word before the streak multiplier is applied. */
export function wordBaseScore(word) {
  let letters = 0;
  for (const ch of word) letters += LETTER_VALUES[ch] ?? 1;
  // Length is the real prize: each extra letter past three doubles back.
  return letters * word.length;
}
