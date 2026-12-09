import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGameSettings } from '../game/settings.js';

test('parseGameSettings applique les réglages par défaut', () => {
    assert.deepEqual(parseGameSettings(), {
        settings: {
            rounds: 1,
            roundSeconds: 30,
            board: { width: 10, height: 14 }
        }
    });
});

test('parseGameSettings accepte les réglages choisis', () => {
    assert.deepEqual(
        parseGameSettings({ rounds: 5, roundSeconds: 20, board: 'small' }),
        {
            settings: {
                rounds: 5,
                roundSeconds: 20,
                board: { width: 8, height: 10 }
            }
        }
    );
});

test('parseGameSettings accepte un plateau personnalisé', () => {
    const { settings } = parseGameSettings({ board: { width: 20, height: 6 } });

    assert.deepEqual(settings.board, { width: 20, height: 6 });
});

test('parseGameSettings refuse un nombre de manches hors limites', () => {
    assert.ok(parseGameSettings({ rounds: 0 }).message);
    assert.ok(parseGameSettings({ rounds: 6 }).message);
    assert.ok(parseGameSettings({ rounds: 2.5 }).message);
    assert.ok(parseGameSettings({ rounds: '3' }).message);
});

test('parseGameSettings refuse une durée hors limites', () => {
    assert.ok(parseGameSettings({ roundSeconds: 19 }).message);
    assert.ok(parseGameSettings({ roundSeconds: 61 }).message);
    assert.ok(parseGameSettings({ roundSeconds: '30' }).message);
});

test('parseGameSettings refuse un plateau invalide', () => {
    assert.ok(parseGameSettings({ board: 'huge' }).message);
    assert.ok(parseGameSettings({ board: { width: 5, height: 10 } }).message);
});
