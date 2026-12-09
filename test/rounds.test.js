import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import {
  finishRound,
  getRound,
  startRound
} from '../game/rounds.js';

test('Une partie retrouve sa manche avec sa grille actuelle', () => {
  const gameId = randomUUID();
  const round = startRound(gameId, ['alice', 'bob']);

  round.grid[0][0] = 'alice';

  const restored = getRound(gameId);

  assert.equal(restored.grid[0][0], 'alice');
  assert.equal(restored.startsAt, round.startsAt);
  assert.equal(restored.endsAt, round.endsAt);
});

test('Deux parties possèdent des grilles indépendantes', () => {
  const first = startRound(randomUUID(), ['alice', 'bob']);
  const second = startRound(randomUUID(), ['carole', 'david']);

  first.grid[0][0] = 'alice';

  assert.equal(second.grid[0][0], null);
});

test('Un deuxième démarrage conserve la manche existante', () => {
  const gameId = randomUUID();
  const original = startRound(gameId, ['alice', 'bob']);

  assert.throws(
    () => startRound(gameId, ['alice', 'bob']),
    /Une manche existe déjà/
  );

  assert.equal(getRound(gameId), original);
});

test('Une partie sans manche renvoie null', () => {
  assert.equal(getRound(randomUUID()), null);
});

test('Une manche se termine une seule fois après son échéance', () => {
  const gameId = randomUUID();
  const round = startRound(gameId, ['alice', 'bob']);

  assert.equal(finishRound(gameId, round.endsAt - 1), null);
  assert.equal(round.finishedAt, undefined);

  const finished = finishRound(gameId, round.endsAt);

  assert.equal(finished, round);
  assert.equal(finished.finishedAt, round.endsAt);

  assert.equal(finishRound(gameId, round.endsAt + 1), null);
  assert.equal(round.finishedAt, round.endsAt);
});

test('Une nouvelle manche démarre après la fin de la précédente', () => {
  const gameId = randomUUID();
  const first = startRound(gameId, ['alice', 'bob'], { index: 0, total: 2 });

  finishRound(gameId, first.endsAt);
  const second = startRound(gameId, ['alice', 'bob'], { index: 1, total: 2 });

  assert.notEqual(second, first);
  assert.equal(getRound(gameId), second);
  assert.equal(second.index, 1);
  assert.equal(second.total, 2);
});

test('Une manche utilise la taille et la durée choisies', () => {
  const round = startRound(randomUUID(), ['alice', 'bob'], {
    size: { width: 12, height: 6 },
    durationMs: 45_000
  });

  assert.equal(round.width, 12);
  assert.equal(round.height, 6);
  assert.equal(round.endsAt - round.startsAt, 45_000);
});
