import Game from '../models/Game.js';

// Enregistre le résultat de la prochaine manche d'une partie.
// La condition de la mise à jour garantit qu'un résultat n'est enregistré
// qu'une seule fois, même si deux finalisations arrivent en même temps.
// scores : [{ playerId, points }]
// Renvoie la partie mise à jour, ou null si rien n'a été enregistré.
export async function saveRoundResult(gameId, miniGameId, scores) {
    const game = await Game.findById(gameId).select('status miniGames results');

    if (!game || game.status !== 'in_progress') {
        return null;
    }

    const roundIndex = game.results.length;
    const expectedMiniGame = game.miniGames[roundIndex];

    if (!expectedMiniGame?.equals(miniGameId)) {
        return null;
    }

    const isLastRound = roundIndex === game.miniGames.length - 1;

    return Game.findOneAndUpdate(
        {
            _id: gameId,
            status: 'in_progress',
            'results.miniGame': { $ne: expectedMiniGame }
        },
        {
            $push: {
                results: {
                    miniGame: expectedMiniGame,
                    scores: scores.map(({ playerId, points }) => ({
                        player: playerId,
                        points
                    }))
                }
            },
            $set: { status: isLastRound ? 'finished' : 'in_progress' }
        },
        { returnDocument: 'after', runValidators: true }
    );
}

// Calcule le classement d'une partie à partir des manches enregistrées.
// Les joueurs à égalité partagent le même rang.
// Renvoie [{ rank, playerId, totalPoints }], totalPoints en texte.
export function buildLeaderboard(game) {
    const totals = new Map(
        game.players.map((playerId) => [playerId.toString(), 0n])
    );

    for (const round of game.results) {
        for (const { player, points } of round.scores) {
            const playerId = player.toString();
            totals.set(playerId, totals.get(playerId) + BigInt(points));
        }
    }

    const sorted = [...totals.entries()].sort(([, a], [, b]) => {
        if (a === b) return 0;
        return a > b ? -1 : 1;
    });

    let rank = 0;

    return sorted.map(([playerId, totalPoints], index) => {
        if (index === 0 || totalPoints !== sorted[index - 1][1]) {
            rank = index + 1;
        }

        return { rank, playerId, totalPoints: totalPoints.toString() };
    });
}
