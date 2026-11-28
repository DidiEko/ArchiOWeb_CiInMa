import { createRound } from './conquest.js';

const rounds = new Map();

export function startRound(gameId, playerIds) {
  if (rounds.has(gameId)) {
    throw new Error('Une manche existe déjà pour cette partie.');
  }

  const round = createRound({ playerIds });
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