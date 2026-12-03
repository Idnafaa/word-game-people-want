// Input wiring: pointer taps on tiles plus a physical keyboard.
// Letters type the word (nearest matching tile), Enter submits, Backspace
// undoes one tile, Escape clears, Space starts/restarts, M mutes.

export function bindInput(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.key !== 'Backspace') return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      handlers.onLetter(key);
    } else if (key === 'Enter') {
      event.preventDefault();
      handlers.onSubmit();
    } else if (key === 'Backspace') {
      event.preventDefault();
      handlers.onBackspace();
    } else if (key === 'Escape') {
      handlers.onClear();
    } else if (key === ' ') {
      event.preventDefault();
      handlers.onSpace();
    } else if (key === 'm' || key === 'M') {
      handlers.onMute();
    }
  });
}

/** Pointer input is bound per tile by the renderer; this is the helper. */
export function bindTile(tileElement, index, onTap) {
  tileElement.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    onTap(index);
  });
}
