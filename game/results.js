import Game from '../models/Game.js';

// Enregistre le résultat d'une manche d'une partie.
// roundIndex : numéro de la manche, à partir de 0.
// La condition de la mise à jour garantit qu'un résultat n'est enregistré
// qu'une seule fois par manche, même si deux finalisations arrivent en même temps.
// scores : [{ playerId, points }]
// Renvoie la partie mise à jour, ou null si rien n'a été enregistré.
export async function saveRoundResult(gameId, roundIndex, scores) {
    const game = await Game.findById(gameId)
        .select('status miniGames results settings');

    if (
        !game ||
        game.status !== 'in_progress' ||
        game.results.length !== roundIndex ||
        roundIndex >= game.settings.rounds
    ) {
        return null;
    }

    const isLastRound = roundIndex === game.settings.rounds - 1;

    return Game.findOneAndUpdate(
        {
            _id: gameId,
            status: 'in_progress',
            results: { $size: roundIndex }
        },
        {
            $push: {
                results: {
                    miniGame: game.miniGames[0],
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
