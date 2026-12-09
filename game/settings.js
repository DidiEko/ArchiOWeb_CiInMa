import { resolveBoardSize } from './conquest.js';

// Réglages qu'un créateur choisit une seule fois, à la création du salon.
// Ils valent pour toutes les manches de la partie et ne changent plus ensuite.
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 5;
export const MIN_ROUND_SECONDS = 20;
export const MAX_ROUND_SECONDS = 60;

export const DEFAULT_SETTINGS = {
    rounds: 1,
    roundSeconds: 30,
    board: 'medium'
};

// Lit les réglages envoyés par le client et applique les valeurs par défaut.
// Renvoie { settings } si tout est valable, sinon { message }.
export function parseGameSettings({
    rounds = DEFAULT_SETTINGS.rounds,
    roundSeconds = DEFAULT_SETTINGS.roundSeconds,
    board = DEFAULT_SETTINGS.board
} = {}) {
    if (!isIntegerBetween(rounds, MIN_ROUNDS, MAX_ROUNDS)) {
        return {
            message: `Choisis entre ${MIN_ROUNDS} et ${MAX_ROUNDS} manches.`
        };
    }

    if (!isIntegerBetween(roundSeconds, MIN_ROUND_SECONDS, MAX_ROUND_SECONDS)) {
        return {
            message: `Une manche dure entre ${MIN_ROUND_SECONDS} et ${MAX_ROUND_SECONDS} secondes.`
        };
    }

    const boardSize = resolveBoardSize(board);

    if (!boardSize) {
        return {
            message: 'Choisis un plateau small, medium, large ou { width, height } entre 6 et 20 cases.'
        };
    }

    return {
        settings: {
            rounds,
            roundSeconds,
            board: boardSize
        }
    };
}

function isIntegerBetween(value, min, max) {
    return Number.isInteger(value) && value >= min && value <= max;
}
