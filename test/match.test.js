import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { applyTap } from '../game/conquest.js';
import { publishRoundResults } from '../game/match.js';
import { finishRound, startRound } from '../game/rounds.js';
import Game from '../models/Game.js';

const creatorId = new mongoose.Types.ObjectId();
const guestId = new mongoose.Types.ObjectId();
const miniGameId = new mongoose.Types.ObjectId();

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

// Remplace Socket.IO : garde la liste des événements envoyés.
function createFakeIo() {
    const events = [];

    return {
        events,
        to(room) {
            return {
                emit(name, payload) {
                    events.push({ room, name, payload });
                }
            };
        }
    };
}

// Joue une manche terminée : le créateur peint une croix au milieu du plateau.
function playFinishedRound(gameId, index, total) {
    const round = startRound(gameId, [creatorId.toString(), guestId.toString()], {
        index,
        total
    });

    applyTap(round, creatorId.toString(), { x: 4, y: 4 }, round.startsAt);

    return finishRound(gameId, round.endsAt);
}

function createGameInProgress(rounds) {
    return Game.create({
        createdBy: creatorId,
        players: [creatorId, guestId],
        miniGames: [miniGameId],
        settings: { rounds },
        status: 'in_progress'
    });
}

test('publishRoundResults annonce la manche suivante s’il en reste', async () => {
    const game = await createGameInProgress(3);
    const io = createFakeIo();
    const round = playFinishedRound(game.id, 0, 3);

    await publishRoundResults(io, game.id, round);

    const [event] = io.events;
    assert.equal(event.name, 'round:results');
    assert.equal(event.room, `game:${game.id}`);
    assert.equal(event.payload.status, 'in_progress');
    assert.equal(event.payload.roundIndex, 0);
    assert.equal(event.payload.totalRounds, 3);
    assert.ok(event.payload.nextRoundAt > event.payload.serverNow);
    assert.deepEqual(event.payload.leaderboard, [
        { rank: 1, playerId: creatorId.toString(), totalPoints: '5' },
        { rank: 2, playerId: guestId.toString(), totalPoints: '0' }
    ]);
});

test('publishRoundResults termine la partie après la dernière manche', async () => {
    const game = await createGameInProgress(1);
    const io = createFakeIo();
    const round = playFinishedRound(game.id, 0, 1);

    await publishRoundResults(io, game.id, round);

    const [event] = io.events;
    assert.equal(event.payload.status, 'finished');
    assert.equal(event.payload.nextRoundAt, null);

    const stored = await Game.findById(game.id);
    assert.equal(stored.status, 'finished');
});

test('publishRoundResults n’envoie rien si la manche est déjà enregistrée', async () => {
    const game = await createGameInProgress(1);
    const io = createFakeIo();
    const round = playFinishedRound(game.id, 0, 1);

    await publishRoundResults(io, game.id, round);
    await publishRoundResults(io, game.id, round);

    assert.equal(io.events.length, 1);
});

test('publishRoundResults ignore une partie absente', async () => {
    const io = createFakeIo();
    const missingId = new mongoose.Types.ObjectId().toString();
    const round = playFinishedRound(randomUUID(), 0, 1);

    await publishRoundResults(io, missingId, round);

    assert.equal(io.events.length, 0);
});
