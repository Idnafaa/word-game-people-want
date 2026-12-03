// Staged screenshot scenes behind ?shot=start|play|chain|end. Each scene
// sets the world to a believable mid-run state on a fixed, readable grid,
// so the same seed always renders the same frame for the screenshots.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// A hand-set grid with real words running through it (RAIN across the top,
// STONE, PLAY, DREAM and more), so staged frames show genuine wordplay.
const STAGE_GRID = [
  'R', 'A', 'I', 'N',
  'O', 'S', 'T', 'E',
  'P', 'L', 'A', 'Y',
  'D', 'R', 'E', 'M',
];

function stageCommon(world, found, score, streak, chainLetter, timeLeft) {
  world.grid = [...STAGE_GRID];
  world.found = found;
  world.usedWords = new Set(found.map((entry) => entry.word));
  world.score = score;
  world.best = score;
  world.streak = streak;
  world.bestStreak = Math.max(streak, found.length);
  world.chainLetter = chainLetter;
  world.level = 1 + Math.floor(found.length / 4);
  world.timeLeft = timeLeft;
  world.over = false;
  world.selection = [];
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // WATER chained into RIVER; the player is spelling RAIN to keep it going.
    stageCommon(world, [
      { word: 'RIVER', gain: 80 },
      { word: 'WATER', gain: 40 },
    ], 120, 2, 'R', 48);
    world.selection = [0, 1, 2, 3];
    world.message = 'RAIN is ready — press Enter to bank it and move the chain to N.';
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'chain') {
    // A six-word chain at level 2: STONE → EAGLE → EEL → LION → NEST → TIGER.
    stageCommon(world, [
      { word: 'TIGER', gain: 150 },
      { word: 'NEST', gain: 96 },
      { word: 'LION', gain: 72 },
      { word: 'EEL', gain: 36 },
      { word: 'EAGLE', gain: 110 },
      { word: 'STONE', gain: 100 },
    ], 564, 6, 'R', 31);
    world.selection = [0, 1];
    world.message = 'Six links strong at ×3 — the chain demands R. RA… spells toward RAIN or RARE.';
    return { screen: SCREEN_PLAY, best: 564 };
  }
  if (name === 'end') {
    stageCommon(world, [
      { word: 'TIGER', gain: 150 },
      { word: 'NEST', gain: 96 },
      { word: 'LION', gain: 72 },
      { word: 'EEL', gain: 36 },
      { word: 'EAGLE', gain: 110 },
      { word: 'STONE', gain: 100 },
    ], 564, 0, 'R', 0);
    world.over = true;
    world.bestStreak = 6;
    world.message = 'Time! The chain breaks.';
    return { screen: SCREEN_OVER, best: 564 };
  }
  world.message = 'Spell any word of 3+ letters to start the chain.';
  return { screen: SCREEN_TITLE, best: 0 };
}
