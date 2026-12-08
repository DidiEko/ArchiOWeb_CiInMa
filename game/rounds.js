import { createRound } from './conquest.js';

// Manche en cours (ou dernière manche jouée) de chaque partie, en mémoire.
const rounds = new Map();

// Démarre une manche pour une partie.
// options : { size, durationMs, index, total } (index commence à 0).
// Refuse si la manche précédente de cette partie n'est pas terminée.
export function startRound(gameId, playerIds, options = {}) {
  const current = rounds.get(gameId);

  if (current && current.finishedAt === undefined) {
    throw new Error('Une manche existe déjà pour cette partie.');
  }

  const { size, durationMs, index = 0, total = 1 } = options;
  const round = createRound({ playerIds, size, durationMs });

  round.index = index;
  round.total = total;
  rounds.set(gameId, round);

  return round;
}

export function getRound(gameId) {
  return rounds.get(gameId) ?? null;
}

export function finishRound(gameId, now = Date.now()) {
  const round = getRound(gameId);

  if (!round || round.finishedAt !== undefined || now < round.endsAt) {
    return null;
  }

  round.finishedAt = now;
  return round;
}
