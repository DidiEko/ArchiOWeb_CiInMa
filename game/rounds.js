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