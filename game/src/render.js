// DOM rendering for Chainspell: the tile grid, the HUD, the chain banner,
// the found-words ribbon and the title / game-over panels. All styling lives
// in index.html; this file only builds and updates elements.

import { LETTER_VALUES, MAX_SECONDS } from './config.js';
import { bindTile } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export class Renderer {
  constructor(root, onTileTap) {
    this.root = root;
    this.onTileTap = onTileTap;
    this.tileEls = [];
    this.build();
  }

  build() {
    const doc = this.root.ownerDocument;
    const make = (tag, className, text) => {
      const el = doc.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    this.make = make;

    this.hud = make('div', 'hud');
    this.scoreEl = make('div', 'hud-score', '0');
    this.scoreLabel = make('div', 'hud-label', 'SCORE');
    const scoreBox = make('div', 'hud-box');
    scoreBox.append(this.scoreLabel, this.scoreEl);
    this.levelEl = make('div', 'hud-value', 'Level 1');
    this.streakEl = make('div', 'hud-value', 'Streak 0');
    const midBox = make('div', 'hud-box');
    const midLabel = make('div', 'hud-label', 'LEVEL · STREAK');
    midBox.append(midLabel, this.levelEl, this.streakEl);
    this.timeEl = make('div', 'hud-value', '75s');
    const timeBox = make('div', 'hud-box');
    const timeLabel = make('div', 'hud-label', 'TIME');
    timeBox.append(timeLabel, this.timeEl);
    this.hud.append(scoreBox, midBox, timeBox);

    this.timeBar = make('div', 'timebar');
    this.timeFill = make('div', 'timebar-fill');
    this.timeBar.append(this.timeFill);

    this.chainEl = make('div', 'chain-banner', 'Free start — spell any word!');
    this.wordEl = make('div', 'current-word', '· · ·');
    this.messageEl = make('div', 'message', '');

    this.gridEl = make('div', 'grid');
    for (let i = 0; i < 16; i += 1) {
      const tile = make('button', 'tile', '');
      tile.type = 'button';
      const letter = make('span', 'tile-letter', '');
      const value = make('span', 'tile-value', '');
      tile.append(letter, value);
      bindTile(tile, i, (index) => this.onTileTap(index));
      this.gridEl.append(tile);
      this.tileEls.push({ tile, letter, value });
    }

    this.controlsEl = make('div', 'controls');
    this.submitBtn = make('button', 'btn btn-main', 'Submit word (Enter)');
    this.submitBtn.type = 'button';
    this.clearBtn = make('button', 'btn', 'Clear (Esc)');
    this.clearBtn.type = 'button';
    this.controlsEl.append(this.submitBtn, this.clearBtn);

    this.foundEl = make('div', 'found-ribbon');

    this.titlePanel = this.buildTitlePanel();
    this.overPanel = this.buildOverPanel();

    this.root.append(
      this.hud, this.timeBar, this.chainEl, this.wordEl, this.messageEl,
      this.gridEl, this.controlsEl, this.foundEl, this.titlePanel, this.overPanel,
    );
  }

  buildTitlePanel() {
    const make = this.make;
    const panel = make('section', 'panel panel-title');
    panel.append(make('h1', 'game-title', 'CHAINSPELL'));
    panel.append(make('p', 'tagline', 'The word game with a chain reaction.'));
    const rules = make('div', 'rules');
    const lines = [
      'Tap neighbouring tiles (diagonals count) or type letters to spell a word.',
      'THE TWIST: your next word must START with the LAST letter of the word you just played. STONE chains into EAGLE, EAGLE into EEL…',
      'Words score letter points × length × streak multiplier. Every 3rd word in a row raises the multiplier, up to ×4.',
      'Each word found adds seconds — but every level (4 words) the minimum word length grows and the bonus shrinks.',
      'You have 75 seconds. When the clock dies, the chain breaks. How long can you keep it alive?',
    ];
    for (const line of lines) rules.append(make('p', 'rule', line));
    panel.append(rules);
    panel.append(make('p', 'controls-line', 'Controls: mouse / touch / keyboard · Enter = submit · Backspace = undo · Esc = clear · M = mute'));
    this.startBtn = make('button', 'btn btn-main btn-big', 'Start the chain');
    this.startBtn.type = 'button';
    panel.append(this.startBtn);
    return panel;
  }

  buildOverPanel() {
    const make = this.make;
    const panel = make('section', 'panel panel-over');
    panel.append(make('h2', 'over-title', 'THE CHAIN BREAKS'));
    this.overScore = make('p', 'over-score', '');
    this.overDetail = make('p', 'over-detail', '');
    this.overWords = make('div', 'found-ribbon found-ribbon-over');
    this.againBtn = make('button', 'btn btn-main btn-big', 'Play again (Space)');
    this.againBtn.type = 'button';
    panel.append(this.overScore, this.overDetail, this.overWords, this.againBtn);
    return panel;
  }

  showScreen(screen) {
    this.titlePanel.style.display = screen === SCREEN_TITLE ? 'flex' : 'none';
    this.overPanel.style.display = screen === SCREEN_OVER ? 'flex' : 'none';
    const playing = screen === SCREEN_PLAY;
    this.gridEl.style.visibility = playing || screen === SCREEN_OVER ? 'visible' : 'hidden';
    this.controlsEl.style.visibility = playing ? 'visible' : 'hidden';
  }

  /** Repaint everything from the world state. */
  draw(world, screen) {
    this.scoreEl.textContent = String(world.score);
    this.levelEl.textContent = `Level ${world.level} · needs ${world.minLength}+ letters`;
    this.streakEl.textContent = world.streak > 0
      ? `Streak ${world.streak} · ×${world.multiplier}`
      : 'Streak 0 · ×1';
    this.timeEl.textContent = `${Math.ceil(world.timeLeft)}s`;
    const frac = Math.max(0, Math.min(1, world.timeLeft / MAX_SECONDS));
    this.timeFill.style.width = `${frac * 100}%`;
    this.timeFill.classList.toggle('time-low', world.timeLeft <= 10 && !world.over);

    if (world.chainLetter) {
      this.chainEl.textContent = `CHAIN: next word must start with “${world.chainLetter}”`;
      this.chainEl.classList.add('chain-live');
    } else {
      this.chainEl.textContent = 'Free start — spell any word to light the chain!';
      this.chainEl.classList.remove('chain-live');
    }

    const word = world.currentWord();
    this.wordEl.textContent = word || '· · ·';
    this.wordEl.classList.toggle('word-ready', word.length >= world.minLength);
    this.messageEl.textContent = world.message;

    for (let i = 0; i < 16; i += 1) {
      const cell = this.tileEls[i];
      const letter = world.grid[i] || '?';
      cell.letter.textContent = letter;
      cell.value.textContent = String(LETTER_VALUES[letter] ?? '');
      const order = world.selection.indexOf(i);
      cell.tile.classList.toggle('tile-picked', order >= 0);
      cell.tile.classList.toggle('tile-tail', order === world.selection.length - 1 && order >= 0);
      cell.tile.classList.toggle('tile-chain', world.chainLetter === letter && order < 0);
    }

    this.foundEl.replaceChildren();
    for (const entry of world.found.slice(0, 8)) {
      const chip = this.make('span', 'chip', `${entry.word} +${entry.gain}`);
      this.foundEl.append(chip);
    }

    if (screen === SCREEN_OVER) {
      const best = world.bestWord();
      this.overScore.textContent = `Final score ${world.score}`;
      this.overDetail.textContent =
        `${world.found.length} words chained · best streak ${world.bestStreak}` +
        (best ? ` · best word ${best.word} (+${best.gain})` : '');
      this.overWords.replaceChildren();
      for (const entry of world.found.slice(0, 10)) {
        const chip = this.make('span', 'chip', `${entry.word} +${entry.gain}`);
        this.overWords.append(chip);
      }
    }
  }
}
