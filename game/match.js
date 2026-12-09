import { computeScores } from './conquest.js';
import { buildLeaderboard, saveRoundResult } from './results.js';
import { finishRound, startRound } from './rounds.js';

// Temps d'affichage du classement provisoire entre deux manches.
export const PAUSE_BETWEEN_ROUNDS_MS = 8_000;

// Déroulement d'une partie de Conquête de couleurs :
// manche 1 → classement provisoire → manche 2 → … → classement final.
// game : la partie, avec ses joueurs et ses réglages figés.
// roundIndex : numéro de la manche à jouer, à partir de 0.
export function playRound(io, game, roundIndex = 0) {
    const room = `game:${game.id}`;
    const { rounds, roundSeconds, board } = game.settings;

    const round = startRound(game.id, game.players.map(String), {
        size: { width: board.width, height: board.height },
        durationMs: roundSeconds * 1000,
        index: roundIndex,
        total: rounds
    });

    io?.to(room).emit('round:state', {
        gameId: game.id,
        serverNow: Date.now(),
        round
    });

    function endWhenReady() {
        const remaining = round.endsAt - Date.now();

        if (remaining > 0) {
            setTimeout(endWhenReady, remaining).unref();
            return;
        }

        const endedRound = finishRound(game.id);

        if (!endedRound) return;

        io?.to(room).emit('round:ended', {
            gameId: game.id,
            serverNow: Date.now(),
            endsAt: endedRound.endsAt
        });

        publishRoundResults(io, game.id, endedRound);
    }

    setTimeout(endWhenReady, Math.max(0, round.endsAt - Date.now())).unref();

    return round;
}

// Fin d'une manche : calcule les scores à partir de la grille du serveur,
// les enregistre une seule fois, publie le classement, puis lance
// la manche suivante après la pause s'il en reste une.
export async function publishRoundResults(io, gameId, round) {
    try {
        const scores = computeScores(round);
        const savedGame = await saveRoundResult(gameId, round.index, scores);

        if (!savedGame) return;

        const hasNextRound = savedGame.status === 'in_progress';
        const serverNow = Date.now();

        io?.to(`game:${gameId}`).emit('round:results', {
            gameId,
            status: savedGame.status,
            roundIndex: round.index,
            totalRounds: round.total,
            scores,
            leaderboard: buildLeaderboard(savedGame),
            serverNow,
            nextRoundAt: hasNextRound ? serverNow + PAUSE_BETWEEN_ROUNDS_MS : null
        });

        if (hasNextRound) {
            setTimeout(() => {
                try {
                    playRound(io, savedGame, round.index + 1);
                } catch (error) {
                    console.error('Impossible de lancer la manche suivante.', error);
                }
            }, PAUSE_BETWEEN_ROUNDS_MS).unref();
        }
    } catch (error) {
        console.error('Impossible d’enregistrer les résultats de la manche.', error);
    }
}
