// Chainspell — input: keyboard + mouse, and the per-word countdown loop.
// Wires the DOM to the engine; keeps no game rules of its own.
import {
  newGame, validateWord, playWord, rejectWord, timeOut, shuffleSpark, tick,
} from './engine.js';
import { renderPlay, renderTimer, renderOver, feedback } from './render.js';

const $ = (id) => document.getElementById(id);

/**
 * Start one game session. `onEnd(state)` runs when the game is won or lost.
 * Returns a handle with `stop()` to end the session (quit / restart).
 */
export function startSession(onEnd) {
  let state = newGame();
  let timerId = null;
  let lastTick = Date.now();

  function end() {
    if (timerId !== null) clearInterval(timerId);
    timerId = null;
    onEnd(state);
  }

  function loop() {
    const now = Date.now();
    const dt = (now - lastTick) / 1000;
    lastTick = now;
    if (tick(state, dt) === 'timeout') {
      const result = timeOut(state);
      if (result.lost) {
        renderPlay(state);
        feedback("Out of time — and out of hearts.", 'bad');
        end();
        return;
      }
      renderPlay(state);
      feedback(`Out of time! You lose a heart — new spark: ${state.spark}.`, 'bad');
    }
    renderTimer(state);
  }

  function submitWord() {
    const input = $('word-input');
    const raw = input.value;
    if (!raw.trim()) return;
    const check = validateWord(state, raw);
    if (!check.ok) {
      rejectWord(state);
      renderPlay(state);
      feedback(check.reason, 'bad');
      input.classList.remove('shake');
      void input.offsetWidth; // restart the shake animation
      input.classList.add('shake');
      input.select();
      return;
    }
    const result = playWord(state, check.word);
    input.value = '';
    input.focus();
    renderPlay(state);
    if (result.won) {
      feedback(`🎉 ${check.word} seals the chain — WORD MASTER!`, 'good');
      end();
      return;
    }
    feedback(
      `+${result.points} for ${check.word}!${result.leveledUp ? ` Level ${state.level} — the clock gets faster!` : ''}`,
      'good',
    );
  }

  $('btn-play-word').addEventListener('click', submitWord);
  $('word-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitWord();
  });
  $('btn-shuffle').addEventListener('click', () => {
    if (shuffleSpark(state)) {
      renderPlay(state);
      feedback(`Spark shuffled — your words must now contain ${state.spark}.`, 'info');
    } else {
      feedback('No shuffles left this level — level up to earn another.', 'bad');
    }
  });
  $('btn-quit').addEventListener('click', () => {
    state.phase = 'lost';
    end();
  });

  renderPlay(state);
  feedback(`Start word: ${state.chain[0].word}. Your word must start with ${state.chain[0].word.slice(-1)} and contain ${state.spark}.`, 'info');
  $('word-input').value = '';
  $('word-input').focus();
  lastTick = Date.now();
  timerId = setInterval(loop, 200);

  return { stop: () => { if (timerId !== null) clearInterval(timerId); timerId = null; } };
}
