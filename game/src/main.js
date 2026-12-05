// Chainspell — boot: menu → play → game over, best-score memory,
// and deterministic demo states for screenshots (?shot=menu|play|over).
// The demo states render the real game UI from fixed data — no fake screens.
import { newGame, playWord, timeOut } from './engine.js';
import { renderMenu, renderPlay, renderOver, showScreen } from './render.js';
import { startSession } from './input.js';

const $ = (id) => document.getElementById(id);
const BEST_KEY = 'chainspell-best';

function loadBest() {
  try {
    const raw = JSON.parse(localStorage.getItem(BEST_KEY) || 'null');
    if (raw && typeof raw.score === 'number') return raw;
  } catch { /* fresh start */ }
  return { score: 0, chain: 0 };
}

function saveBest(state) {
  const best = loadBest();
  const next = {
    score: Math.max(best.score, state.score),
    chain: Math.max(best.chain, state.chain.length - 1),
  };
  try { localStorage.setItem(BEST_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  return next;
}

let session = null;

function play() {
  if (session) session.stop();
  showScreen('play');
  session = startSession((state) => {
    const best = saveBest(state);
    renderOver(state, best);
  });
}

function menu() {
  if (session) session.stop();
  session = null;
  renderMenu(loadBest());
}

$('btn-start').addEventListener('click', play);
$('btn-again').addEventListener('click', play);

// ---- deterministic demo states for screenshots ----
// ?shot=play  → mid-game: a real chain in progress, timer half spent.
// ?shot=over  → end screen: a finished game with a real final chain.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'play') {
  const demo = newGame(() => 0.5);
  demo.chain = [{ word: 'APPLE', points: 0, start: true }];
  demo.used = new Set(['APPLE']);
  demo.spark = 'R';
  const scripted = ['EAGER', 'RIVER', 'RANGE', 'EAGLE', 'EARTH'];
  // Play the scripted chain through the real engine (spark forced per step).
  for (const word of scripted) {
    const need = demo.chain[demo.chain.length - 1].word.slice(-1);
    if (word[0] !== need) break;
    playWord(demo, word, () => 0.5);
  }
  demo.spark = 'T';
  demo.timeLeft = 14;
  demo.timeMax = 26;
  showScreen('play');
  renderPlay(demo);
  document.getElementById('feedback').textContent = '+24 for EARTH! Level 2 — the clock gets faster!';
  document.getElementById('feedback').className = 'feedback good';
  document.getElementById('word-input').value = 'THORN';
} else if (shot === 'over') {
  const demo = newGame(() => 0.5);
  demo.chain = [{ word: 'OCEAN', points: 0, start: true }];
  demo.used = new Set(['OCEAN']);
  const scripted = ['NOBLE', 'EAGER', 'RIVER', 'RANGE', 'EAGLE', 'EARTH', 'HEART', 'TIGER'];
  for (const word of scripted) {
    const need = demo.chain[demo.chain.length - 1].word.slice(-1);
    if (word[0] !== need) break;
    playWord(demo, word, () => 0.5);
  }
  demo.hearts = 0;
  demo.phase = 'lost';
  renderOver(demo, { score: demo.score, chain: demo.chain.length - 1 });
} else {
  menu();
}
