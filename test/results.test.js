import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { buildLeaderboard, saveRoundResult } from '../game/results.js';
import Game from '../models/Game.js';

// Identifiants fictifs : ces tests n'ont pas besoin de vrais comptes.
const creatorId = new mongoose.Types.ObjectId();
const guestId = new mongoose.Types.ObjectId();
const miniGameId = new mongoose.Types.ObjectId();

const scores = [
    { playerId: creatorId.toString(), points: 12 },
    { playerId: guestId.toString(), points: 7 }
];

before(async () => {
    await mongoose.connect('mongodb://127.0.0.1:27017/archioweb_ciinma_test');
});

after(async () => {
    try {
        await Game.deleteMany({ createdBy: creatorId });
    } finally {
        await mongoose.disconnect();
    }
});

function createGameInProgress(rounds = 1) {
    return Game.create({
        createdBy: creatorId,
        players: [creatorId, guestId],
        miniGames: [miniGameId],
        settings: { rounds },
        status: 'in_progress'
    });
}

// Enregistrement du résultat

test('saveRoundResult enregistre les scores de la dernière manche', async () => {
    const game = await createGameInProgress();

    const saved = await saveRoundResult(game.id, 0, scores);

    assert.equal(saved.status, 'finished');
    assert.equal(saved.results.length, 1);
    assert.deepEqual(
        saved.results[0].scores.map(({ points }) => points),
        [12, 7]
    );
});

test('saveRoundResult garde la partie en cours s’il reste des manches', async () => {
    const game = await createGameInProgress(3);

    const saved = await saveRoundResult(game.id, 0, scores);

    assert.equal(saved.status, 'in_progress');
    assert.equal(saved.results.length, 1);
});

test('saveRoundResult termine la partie après la dernière manche choisie', async () => {
    const game = await createGameInProgress(3);

    await saveRoundResult(game.id, 0, scores);
    await saveRoundResult(game.id, 1, scores);
    const saved = await saveRoundResult(game.id, 2, scores);

    assert.equal(saved.status, 'finished');
    assert.equal(saved.results.length, 3);
});

test('saveRoundResult n’enregistre qu’un résultat pour deux finalisations', async () => {
    const game = await createGameInProgress();

    const [first, second] = await Promise.all([
        saveRoundResult(game.id, 0, scores),
        saveRoundResult(game.id, 0, scores)
    ]);

    assert.equal([first, second].filter(Boolean).length, 1);

    const stored = await Game.findById(game.id);
    assert.equal(stored.results.length, 1);
});

test('saveRoundResult refuse une partie qui n’est pas en cours', async () => {
    const game = await Game.create({
        createdBy: creatorId,
        players: [creatorId, guestId],
        miniGames: [miniGameId],
        status: 'waiting'
    });

    const saved = await saveRoundResult(game.id, 0, scores);

    assert.equal(saved, null);
});

test('saveRoundResult refuse une manche qui n’est pas la prochaine', async () => {
    const game = await createGameInProgress(3);

    const saved = await saveRoundResult(game.id, 1, scores);

    assert.equal(saved, null);
});

// Classement

test('buildLeaderboard additionne les manches et trie du meilleur au moins bon', () => {
    const game = {
        players: ['alice', 'bob'],
        results: [
            { scores: [{ player: 'alice', points: 3 }, { player: 'bob', points: 5 }] },
            { scores: [{ player: 'alice', points: 4 }, { player: 'bob', points: 1 }] }
        ]
    };

    assert.deepEqual(buildLeaderboard(game), [
        { rank: 1, playerId: 'alice', totalPoints: '7' },
        { rank: 2, playerId: 'bob', totalPoints: '6' }
    ]);
});

test('buildLeaderboard donne le même rang aux joueurs à égalité', () => {
    const game = {
        players: ['alice', 'bob', 'carole'],
        results: [
            {
                scores: [
                    { player: 'alice', points: 5 },
                    { player: 'bob', points: 5 },
                    { player: 'carole', points: 2 }
                ]
            }
        ]
    };

    assert.deepEqual(buildLeaderboard(game), [
        { rank: 1, playerId: 'alice', totalPoints: '5' },
        { rank: 1, playerId: 'bob', totalPoints: '5' },
        { rank: 3, playerId: 'carole', totalPoints: '2' }
    ]);
});
