// Chainspell — rendering: turns game state into what the player sees.
// Every function here only touches the DOM; the rules live in engine.js.
import { needLetter, WIN_CHAIN } from './engine.js';

const $ = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const s of ['menu', 'play', 'over']) {
    $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
}

export function renderMenu(best) {
  $('menu-best').textContent = String(best.chain);
  $('menu-best-score').textContent = String(best.score);
  showScreen('menu');
}

export function renderPlay(state) {
  $('hud-score').textContent = String(state.score);
  $('hud-level').textContent = String(state.level);
  $('hud-chain').textContent = String(state.chain.length - 1);
  $('hud-hearts').textContent = '♥'.repeat(state.hearts) + '♡'.repeat(3 - state.hearts);
  $('need-letter').textContent = needLetter(state);
  $('spark-letter').textContent = state.spark;
  $('streak').textContent = String(state.streak);
  $('streak-note').textContent =
    state.streak >= 6 ? '×3 bonus — you are on fire!' :
    state.streak >= 3 ? '×2 bonus active — keep it going!' :
    'play 3 in a row for a ×2 bonus';
  $('shuffle-count').textContent = `(${state.shufflesLeft} left)`;
  renderTimer(state);
  renderChainList($('chain-list'), state.chain);
}

export function renderTimer(state) {
  const bar = $('timer-bar');
  const pct = state.timeMax > 0 ? (state.timeLeft / state.timeMax) * 100 : 0;
  bar.style.width = `${pct}%`;
  bar.classList.toggle('low', state.timeLeft <= 5);
  $('timer-text').textContent = `${Math.ceil(state.timeLeft)}s`;
}

export function renderChainList(el, chain) {
  el.innerHTML = '';
  chain.forEach((entry, i) => {
    if (i > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      el.appendChild(arrow);
    }
    const chip = document.createElement('span');
    chip.className = 'chain-word' + (entry.start ? ' start' : '');
    chip.textContent = entry.word;
    if (!entry.start) {
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = `+${entry.points}`;
      chip.appendChild(pts);
    }
    el.appendChild(chip);
  });
}

/** Feedback line under the input: 'good' | 'bad' | 'info'. */
export function feedback(text, kind = 'info') {
  const el = $('feedback');
  el.textContent = text;
  el.className = `feedback ${kind}`;
}

export function renderOver(state, best) {
  const won = state.phase === 'won';
  const title = $('over-title');
  title.textContent = won ? '👑 WORD MASTER!' : "⏱️ Time's up!";
  title.classList.toggle('win', won);
  $('over-sub').textContent = won
    ? `You chained ${WIN_CHAIN} words — the full chain, start to finish!`
    : `Your chain ended at ${state.chain.length - 1} word${state.chain.length - 1 === 1 ? '' : 's'}. So close — chain again!`;
  $('over-score').textContent = String(state.score);
  $('over-chain').textContent = String(state.chain.length - 1);
  $('over-level').textContent = String(state.level);
  $('over-best-word').textContent = state.bestWord
    ? `${state.bestWord.word} (+${state.bestWord.points})` : '—';
  $('over-best-score').textContent = String(best.score);
  renderChainList($('over-chain-list'), state.chain);
  showScreen('over');
}
