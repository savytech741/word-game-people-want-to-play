// Chainspell — the rules engine: chain validation, scoring, timer, levels.
// No DOM here: pure game state, so the rules can be tested on their own.
import { START_WORDS, isWord, wordValue } from './words.js';

export const WIN_CHAIN = 25;        // chain this many words to become Word Master
export const WORDS_PER_LEVEL = 5;   // level up every 5 chained words
export const START_HEARTS = 3;
export const BASE_TIME = 30;        // seconds for a word at level 1
export const TIME_STEP = 2;         // seconds shaved off per level
export const MIN_TIME = 12;         // timer never goes below this
export const WRONG_WORD_PENALTY = 3; // seconds lost on an invalid word
export const SHUFFLES_PER_LEVEL = 1;

const SPARK_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function randomSpark(rng = Math.random) {
  return SPARK_POOL[Math.floor(rng() * SPARK_POOL.length)];
}

export function timeForLevel(level) {
  return Math.max(MIN_TIME, BASE_TIME - (level - 1) * TIME_STEP);
}

export function levelForChain(chainLength) {
  return 1 + Math.floor(chainLength / WORDS_PER_LEVEL);
}

/** Points for a word: letter values + length bonus, times the streak multiplier. */
export function scoreWord(word, streak) {
  const base = wordValue(word) + Math.max(0, word.length - 3) * 2;
  const mult = streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
  return base * mult;
}

export function newGame(rng = Math.random) {
  const start = START_WORDS[Math.floor(rng() * START_WORDS.length)];
  return {
    phase: 'play', // play | won | lost
    chain: [{ word: start, points: 0, start: true }],
    used: new Set([start]),
    spark: randomSpark(rng),
    hearts: START_HEARTS,
    score: 0,
    streak: 0,
    bestStreak: 0,
    level: 1,
    shufflesLeft: SHUFFLES_PER_LEVEL,
    timeLeft: timeForLevel(1),
    timeMax: timeForLevel(1),
    bestWord: null, // { word, points }
    message: null,
  };
}

/** The letter the next word must start with: last letter of the chain's last word. */
export function needLetter(state) {
  const last = state.chain[state.chain.length - 1].word;
  return last[last.length - 1];
}

/**
 * Validate a candidate word. Returns { ok: true } or { ok: false, reason }.
 * Rules: real word, right first letter, contains the spark, not used before.
 */
export function validateWord(state, raw) {
  const word = raw.trim().toUpperCase();
  if (word.length < 3) return { ok: false, reason: 'Too short — words need at least 3 letters.' };
  if (word.length > 12) return { ok: false, reason: 'Too long — 12 letters max.' };
  if (!/^[A-Z]+$/.test(word)) return { ok: false, reason: 'Letters only, please.' };
  if (!isWord(word)) return { ok: false, reason: `"${word}" isn't in the word list — try another.` };
  if (word[0] !== needLetter(state)) {
    return { ok: false, reason: `"${word}" must start with ${needLetter(state)} — the last letter of ${state.chain[state.chain.length - 1].word}.` };
  }
  if (!word.includes(state.spark)) {
    return { ok: false, reason: `"${word}" has no spark letter ${state.spark} — every word needs the spark.` };
  }
  if (state.used.has(word)) {
    return { ok: false, reason: `"${word}" is already in your chain — find a fresh one.` };
  }
  return { ok: true, word };
}

/** Play a word. Assumes it validated. Returns a summary for the UI. */
export function playWord(state, word, rng = Math.random) {
  const streak = state.streak + 1;
  const points = scoreWord(word, streak);
  state.chain.push({ word, points, start: false });
  state.used.add(word);
  state.score += points;
  state.streak = streak;
  state.bestStreak = Math.max(state.bestStreak, streak);
  if (!state.bestWord || points > state.bestWord.points) state.bestWord = { word, points };

  const chainLength = state.chain.length - 1; // words the player chained
  const level = levelForChain(chainLength);
  const leveledUp = level > state.level;
  state.level = level;
  if (leveledUp) state.shufflesLeft = SHUFFLES_PER_LEVEL;

  state.spark = randomSpark(rng);
  state.timeMax = timeForLevel(level);
  state.timeLeft = state.timeMax;

  if (chainLength >= WIN_CHAIN) {
    state.phase = 'won';
    return { ok: true, points, leveledUp, won: true };
  }
  return { ok: true, points, leveledUp, won: false };
}

/** A word failed validation: small time penalty, streak resets. */
export function rejectWord(state) {
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - WRONG_WORD_PENALTY);
}

/** The timer ran out: lose a heart, new spark, fresh timer (or game over). */
export function timeOut(state, rng = Math.random) {
  state.hearts -= 1;
  state.streak = 0;
  if (state.hearts <= 0) {
    state.phase = 'lost';
    return { lost: true };
  }
  state.spark = randomSpark(rng);
  state.timeLeft = state.timeMax;
  return { lost: false };
}

/** Swap the spark letter (limited per level). Returns false when none left. */
export function shuffleSpark(state, rng = Math.random) {
  if (state.shufflesLeft <= 0) return false;
  let next = state.spark;
  while (next === state.spark) next = randomSpark(rng);
  state.spark = next;
  state.shufflesLeft -= 1;
  return true;
}

/** Tick the clock down by dt seconds. Returns 'timeout' when the word's time is up. */
export function tick(state, dt) {
  if (state.phase !== 'play') return null;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft <= 0) return 'timeout';
  return null;
}
