# Conquête de couleurs — Règles et logique serveur

Étape 03 du calendrier en relais. Le code est dans [`game/conquest.js`](game/conquest.js) et les tests dans [`test/conquest.test.js`](test/conquest.test.js).

## Règles d’une manche

| Règle | Valeur | Où la changer |
| --- | --- | --- |
| Tailles de plateau | Petit 8 × 10, moyen 10 × 14 (par défaut), grand 14 × 20 | `BOARD_SIZES` |
| Taille personnalisée | Largeur et hauteur entières, de 6 à 20 cases | `MIN_SIDE`, `MAX_SIDE` |
| Durée de la manche | Choisie par le créateur, de 20 à 60 s (30 s par défaut) | `game/settings.js` |
| Joueurs | 2 à 4, tous différents | `createRound` |
| Couleurs | Une par joueur, dans l’ordre d’arrivée dans le salon. Palette Okabe-Ito, lisible par les daltoniens | `PLAYER_COLORS` |
| Zone peinte par appui | La case touchée et ses 4 voisines (croix). Au bord, seules les cases dans la grille sont peintes | `PAINT_PATTERN` |
| Appuis autorisés | Par un joueur de la manche, dans la grille, entre le début et la fin du chrono | `applyTap` |
| Cases adverses | Un appui repeint les cases des autres joueurs | `applyTap` |

## Déroulement d’une partie (étape 08)

Décision du groupe : on garde un seul mini-jeu, Conquête de couleurs, joué en plusieurs manches. Réflexes colorés et Mémoire des couleurs ne sont pas développés.

### Réglages choisis par le créateur

Le créateur choisit les réglages **une seule fois**, à la création du salon. Ils valent pour toutes les manches et ne changent plus ensuite (ils sont enregistrés dans `game.settings`).

| Réglage | Valeurs | Par défaut |
| --- | --- | --- |
| `rounds` : nombre de manches | 1 à 5 | 1 |
| `roundSeconds` : durée de chaque manche | 20 à 60 secondes | 30 |
| `board` : taille du plateau | `small` (8 × 10), `medium` (10 × 14), `large` (14 × 20) ou `{ width, height }` de 6 à 20 cases | `medium` |

```http
POST /games
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "miniGameIds": ["<id de Conquête de couleurs>"],
  "settings": { "rounds": 3, "roundSeconds": 40, "board": "large" }
}
```

Réponses : `201` avec `settings` complétés (`board` est toujours renvoyé en `{ width, height }`), `400` si un réglage est invalide, `422` si le mini-jeu n’est pas Conquête de couleurs (le serveur ne sait pas en faire jouer d’autres). Les limites sont dans `game/settings.js`.

### Enchaînement des manches

manche 1 → classement provisoire (8 s) → manche 2 → … → dernière manche → classement final

- `game/match.js` lance chaque manche, attend la fin du chrono, enregistre le résultat, publie le classement, puis lance la manche suivante après `PAUSE_BETWEEN_ROUNDS_MS` (8 s).
- Le classement additionne les cases peintes de toutes les manches déjà jouées. Les joueurs à égalité partagent le même rang (1, 1, 3).
- Chaque manche n’est enregistrée qu’une fois : `saveRoundResult(gameId, roundIndex, scores)` refuse une manche déjà enregistrée ou qui n’est pas la suivante.
- La partie passe à `finished` après la dernière manche. `GET /games/:id/leaderboard` donne alors le classement final.

## Utilisation

```js
import { applyTap, createRound } from './game/conquest.js';

// Au lancement de la manche, avec les joueurs dans l’ordre du salon
const round = createRound({
    playerIds: game.players.map(String),
    size: game.settings.board,
    durationMs: game.settings.roundSeconds * 1000
});

// À chaque appui reçu ; playerId vient du JWT, jamais du client
const result = applyTap(round, socket.data.userId, tap);
```

`size` accepte `'small'`, `'medium'`, `'large'` ou `{ width, height }`. Pour valider un choix de taille dans une route, `resolveBoardSize(size)` renvoie `{ width, height }` ou `null`.

## Format d’un appui

Le client envoie seulement la case touchée. `x` est la colonne et `y` la ligne, en partant de 0 en haut à gauche.

```json
{ "x": 4, "y": 4 }
```

`applyTap` répond dans le même format que les réponses Socket.IO du salon :

```json
{
  "ok": true,
  "changedCells": [
    { "x": 4, "y": 4, "playerId": "6650…a1" },
    { "x": 5, "y": 4, "playerId": "6650…a1" }
  ]
}
```

```json
{ "ok": false, "message": "La manche n’est pas en cours." }
```

Seules les cases qui changent de propriétaire sont renvoyées, ce sont elles qu’il faut diffuser aux joueurs. La grille de la manche est modifiée directement.

## Exemple de grille

État renvoyé par `createRound`, sur un petit plateau de 8 × 10 et après deux appuis : A (Alice) en `{ x: 1, y: 1 }`, puis B (Bob) en `{ x: 2, y: 1 }`.

```
   x: 0 1 2 3 4 5 6 7
y 0   . A B . . . . .
y 1   A B B B . . . .
y 2   . A B . . . . .
y 3   . . . . . . . .
…
```

Dans le code, chaque case vaut `null` (vide) ou l’identifiant du joueur. La couleur se lit dans `round.colors[playerId]`.

```js
{
  width: 8,
  height: 10,
  grid: [[null, 'alice', 'bob', null, …], …],
  colors: { alice: '#E69F00', bob: '#56B4E9' },
  startsAt: 1764060000000,
  endsAt: 1764060030000
}
```

## Pour l’étape 04 (Cindy)

- Créer la manche au lancement, la garder en mémoire par `gameId`, et envoyer `round` en entier à la reconnexion pour restaurer la grille.
- Appeler `applyTap` à chaque appui et diffuser `changedCells` dans la salle `game:<id>`.
- À `round.endsAt`, déclencher la finalisation. Le calcul du score à partir de `round.grid` sera fait à l’étape 05.

## Score et classement (étape 05)

À la fin du chrono, le serveur calcule le score à partir de sa propre grille : **1 point par case** qui porte la couleur du joueur. Le client n’envoie jamais de score.

| Étape | Fonction | Fichier |
| --- | --- | --- |
| Calculer les scores | `computeScores(round)` → `[{ playerId, points }]` | `game/conquest.js` |
| Enregistrer une seule fois | `saveRoundResult(gameId, miniGameId, scores)` → partie mise à jour ou `null` | `game/results.js` |
| Calculer le classement | `buildLeaderboard(game)` → `[{ rank, playerId, totalPoints }]` | `game/results.js` |

L’enregistrement passe par une mise à jour MongoDB conditionnelle : si deux finalisations arrivent en même temps, une seule enregistre le résultat, l’autre reçoit `null`. La route `POST /games/:id/results` et la route `GET /games/:id/leaderboard` utilisent les mêmes fonctions.

### Événements Socket.IO de fin de manche

1. `round:state` : une manche commence. `round.index` (à partir de 0) et `round.total` indiquent « manche 2 sur 3 ».
2. `round:ended` : le chrono est terminé.
3. `round:results`, envoyé **après** l’enregistrement du résultat :

```json
{
  "gameId": "6650…f3",
  "status": "in_progress",
  "roundIndex": 0,
  "totalRounds": 3,
  "serverNow": 1765201234000,
  "nextRoundAt": 1765201242000,
  "scores": [
    { "playerId": "6650…a1", "points": 64 },
    { "playerId": "6650…b2", "points": 51 }
  ],
  "leaderboard": [
    { "rank": 1, "playerId": "6650…a1", "totalPoints": "64" },
    { "rank": 2, "playerId": "6650…b2", "totalPoints": "51" }
  ]
}
```

- `scores` : les points de la manche qui vient de se terminer.
- `leaderboard` : le cumul de toutes les manches déjà enregistrées. Les joueurs à égalité partagent le même rang (1, 1, 3).
- `totalPoints` est une chaîne de caractères, comme dans `GET /games/:id/leaderboard`.
- `status` vaut `finished` après la dernière manche, sinon `in_progress`.
- `nextRoundAt` : heure du serveur à laquelle la manche suivante démarre (8 s après), ou `null` après la dernière manche. Avec `serverNow`, le client peut afficher un compte à rebours.

Comme toutes les manches sont des manches de Conquête, les points sont les cases peintes : il n’y a pas besoin de barème de tournoi (N à 1 point) pour comparer des jeux différents.
