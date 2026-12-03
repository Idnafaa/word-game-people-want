// Chainspell's rules engine: the grid, the chain, scoring and the clock.
// Pure state and rules — rendering and input live in their own files.

import {
  GRID_COLS, GRID_ROWS, LETTER_BAG, MAX_SECONDS, START_SECONDS,
  WORDS_PER_LEVEL, minLengthForLevel, streakMultiplier, timeBonusForLevel,
  wordBaseScore,
} from './config.js';
import { isKnownWord, WORDS } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_FOUND = 1;
export const EVENT_OVER = 2;

/** Words grouped by first letter, built once, for planting continuations. */
const WORDS_BY_START = new Map();
for (const word of WORDS) {
  if (word.length < 3 || word.length > 7) continue;
  const bucket = WORDS_BY_START.get(word[0]);
  if (bucket) bucket.push(word);
  else WORDS_BY_START.set(word[0], [word]);
}

/** True when tiles a and b sit next to each other (diagonals count). */
export function tilesAdjacent(a, b) {
  const ax = a % GRID_COLS, ay = Math.floor(a / GRID_COLS);
  const bx = b % GRID_COLS, by = Math.floor(b / GRID_COLS);
  return Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1 && a !== b;
}

export class World {
  constructor(random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.grid = [];
    this.selection = [];
    this.found = [];
    this.usedWords = new Set();
    this.score = 0;
    this.best = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.chainLetter = null;
    this.level = 1;
    this.timeLeft = START_SECONDS;
    this.over = false;
    this.message = 'Spell any word of 3+ letters to start the chain.';
    this.lastGain = 0;
    this.dealGrid(null);
  }

  get minLength() {
    return minLengthForLevel(this.level);
  }

  get multiplier() {
    return streakMultiplier(this.streak);
  }

  /** A fresh letter from the frequency bag. */
  dealLetter() {
    return LETTER_BAG[this.random.int(LETTER_BAG.length)];
  }

  /**
   * Deal a whole grid. One real dictionary word is planted along a wandering
   * path so the grid always holds at least one playable word; when a chain
   * letter is set, the planted word starts with it, so a continuation always
   * exists. Remaining tiles come from the letter bag.
   */
  dealGrid(chainLetter) {
    const tiles = new Array(GRID_COLS * GRID_ROWS).fill(null);
    const word = this.plantWord(chainLetter);
    if (word) {
      const path = this.wanderPath(word.length);
      for (let i = 0; i < path.length; i += 1) tiles[path[i]] = word[i];
    }
    for (let i = 0; i < tiles.length; i += 1) {
      if (tiles[i] === null) tiles[i] = this.dealLetter();
    }
    // Keep the grid vowel-friendly: at least four vowels, or respell tiles.
    let vowels = tiles.filter((t) => 'AEIOU'.includes(t)).length;
    for (let i = 0; vowels < 4 && i < tiles.length; i += 1) {
      if (!'AEIOU'.includes(tiles[i])) {
        tiles[i] = this.random.pick(['A', 'E', 'I', 'O', 'U']);
        vowels += 1;
      }
    }
    this.grid = tiles;
    this.selection = [];
  }

  /** Pick a plantable word: starts with the chain letter when there is one. */
  plantWord(chainLetter) {
    const starts = chainLetter ? [chainLetter] : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    for (const start of starts) {
      const bucket = WORDS_BY_START.get(start);
      if (!bucket || bucket.length === 0) continue;
      for (let tries = 0; tries < 12; tries += 1) {
        const candidate = this.random.pick(bucket);
        if (!this.usedWords.has(candidate)) return candidate;
      }
    }
    return null;
  }

  /** A random self-avoiding path of the given length across the grid. */
  wanderPath(length) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const path = [this.random.int(this.grid.length || 16)];
      while (path.length < length) {
        const last = path[path.length - 1];
        const options = [];
        for (let t = 0; t < 16; t += 1) {
          if (!path.includes(t) && tilesAdjacent(last, t)) options.push(t);
        }
        if (options.length === 0) break;
        path.push(this.random.pick(options));
      }
      if (path.length === length) return path;
    }
    return [0, 1, 2, 3].slice(0, length);
  }

  /** The word the current selection spells ('' when nothing is selected). */
  currentWord() {
    return this.selection.map((i) => this.grid[i]).join('');
  }

  /**
   * Tap a tile: extend the selection when it neighbours the last tile,
   * backtrack when it is the last tile, restart when it starts a new chain.
   */
  tapTile(index) {
    if (this.over) return;
    const sel = this.selection;
    if (sel.length > 0 && sel[sel.length - 1] === index) {
      sel.pop();
      return;
    }
    if (sel.includes(index)) return;
    if (sel.length === 0) {
      sel.push(index);
      return;
    }
    if (tilesAdjacent(sel[sel.length - 1], index)) {
      sel.push(index);
      return;
    }
    // A far tile starts a fresh selection — forgiving, never a dead end.
    this.selection = [index];
  }

  /** Type a letter: pick the nearest matching free tile next to the tail. */
  typeLetter(letter) {
    if (this.over) return;
    const wanted = letter.toUpperCase();
    const sel = this.selection;
    let bestIndex = -1;
    for (let i = 0; i < this.grid.length; i += 1) {
      if (this.grid[i] !== wanted || sel.includes(i)) continue;
      if (sel.length === 0) { bestIndex = i; break; }
      if (tilesAdjacent(sel[sel.length - 1], i)) { bestIndex = i; break; }
    }
    if (bestIndex >= 0) sel.push(bestIndex);
  }

  backspace() {
    this.selection.pop();
  }

  clearSelection() {
    this.selection = [];
  }

  /**
   * Judge the current selection. Returns a verdict object; on success the
   * word scores, the chain moves to its last letter and its tiles refresh.
   */
  submitWord() {
    const word = this.currentWord();
    const fail = (why) => {
      this.message = why;
      this.streak = 0;
      return { ok: false, word, why };
    };
    if (word.length < this.minLength) {
      return fail(`Too short — level ${this.level} needs ${this.minLength}+ letters.`);
    }
    if (this.chainLetter && word[0] !== this.chainLetter) {
      return fail(`The chain demands a word starting with ${this.chainLetter}.`);
    }
    if (this.usedWords.has(word)) {
      return fail(`${word} was already played this run.`);
    }
    if (!isKnownWord(word)) {
      return fail(`${word} is not in the Chainspell word list.`);
    }
    const appliedMultiplier = this.multiplier;
    const gain = wordBaseScore(word) * appliedMultiplier;
    this.score += gain;
    this.best = Math.max(this.best, this.score);
    this.lastGain = gain;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.usedWords.add(word);
    this.found.unshift({ word, gain });
    this.chainLetter = word[word.length - 1];
    this.level = 1 + Math.floor(this.usedWords.size / WORDS_PER_LEVEL);
    const bonus = timeBonusForLevel(this.level);
    this.timeLeft = Math.min(MAX_SECONDS, this.timeLeft + bonus);
    this.message = `${word} +${gain} pts (×${appliedMultiplier}), +${bonus}s. Chain: next word starts with ${this.chainLetter}.`;
    this.refreshTiles(this.selection);
    this.selection = [];
    return { ok: true, word, gain };
  }

  /** Replace spent tiles, guaranteeing the new chain letter is on the grid. */
  refreshTiles(spent) {
    for (const index of spent) this.grid[index] = this.dealLetter();
    // Plant a continuation for the new chain letter so a move always exists.
    const word = this.plantWord(this.chainLetter);
    if (word) {
      const path = this.wanderPath(word.length);
      // Only overwrite tiles that were not just planted this pass.
      for (let i = 0; i < path.length; i += 1) this.grid[path[i]] = word[i];
    }
    if (this.chainLetter && !this.grid.includes(this.chainLetter)) {
      this.grid[this.random.int(this.grid.length)] = this.chainLetter;
    }
  }

  /** Advance the clock; returns EVENT_OVER once when time runs out. */
  tick(seconds) {
    if (this.over) return EVENT_NONE;
    this.timeLeft -= seconds;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.over = true;
      this.message = 'Time! The chain breaks.';
      return EVENT_OVER;
    }
    return EVENT_NONE;
  }

  /** The longest / highest-scoring word of the run, for the end screen. */
  bestWord() {
    let top = null;
    for (const entry of this.found) {
      if (!top || entry.gain > top.gain) top = entry;
    }
    return top;
  }
}
