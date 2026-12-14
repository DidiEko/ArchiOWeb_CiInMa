# API de Couleurs

Ce document décrit les routes REST et les événements Socket.IO du serveur.

## Authentification

Les routes marquées « connecté » demandent un JWT dans l'en-tête :

```
Authorization: Bearer <token>
```

Le token est renvoyé par `POST /users/login` et reste valable une heure. Les erreurs courantes :

| Code | Sens |
| --- | --- |
| 400 | Données absentes ou invalides. |
| 401 | Token absent ou invalide. |
| 403 | Le compte n'a pas le droit d'agir (par exemple, un joueur qui n'est pas le créateur). |
| 404 | Ressource introuvable. |
| 409 | Conflit d'état, par exemple un salon déjà plein. |

## Comptes

### POST /users

Crée un compte joueur. Accès public.

Corps : `username` (3 à 30 caractères), `email`, `password` (12 à 128 caractères).

Réponse `201` : `id`, `username`, `role` (`player`), `createdAt`.

### POST /users/login

Accès public. Corps : `email`, `password`.

Réponse `200` : `token` et `user` (`id`, `username`, `role`).

### GET /users/me

Connecté. Renvoie le profil du compte authentifié, sans le mot de passe.

### GET /users/leaderboard

Connecté. Classement général calculé sur les parties terminées.

Réponse `200` : `items`, avec pour chaque joueur `playerId`, `username`, `gamesPlayed`, `wins` et `totalPoints` (chaîne de caractères).

Une victoire revient au joueur qui a le plus de points dans une partie. En cas d'égalité, chaque joueur à égalité compte une victoire.

## Mini-jeux

### GET /minigames

Accès public. Liste les mini-jeux actifs.

### GET /minigames/:id

Accès public. Renvoie un mini-jeu, y compris s'il est archivé. Renvoie `400` si l'identifiant est mal formé, `404` s'il est absent.

### POST /minigames

Admin. Corps : `name`, `slug` (unique), `description`. Renvoie `201`.

### PATCH /minigames/:id

Admin. Modifie les champs fournis parmi `name`, `slug` et `description`.

### DELETE /minigames/:id

Admin. Archive le mini-jeu et renvoie `204`. Le document reste consultable par son identifiant.

## Parties

### POST /games

Connecté. Crée un salon en attente. Le créateur est le premier joueur.

Corps :
- `miniGameIds` : de 1 à 3 identifiants de mini-jeux actifs, sans doublon. Seul « Conquête de couleurs » est jouable pour le moment.
- `settings` (facultatif) :
  - `rounds` : de 1 à 5 manches, 1 par défaut ;
  - `roundSeconds` : de 20 à 60 secondes, 30 par défaut ;
  - `board` : `small`, `medium`, `large`, ou `{ "width": 6 à 20, "height": 6 à 20 }`. Par défaut, 10 × 14.

Les réglages sont figés à la création de la partie.

### GET /games

Connecté. Liste paginée, du plus récent au plus ancien.

Paramètres de requête :
- `status` : `waiting`, `in_progress` ou `finished` ;
- `miniGameId` : identifiant d'un mini-jeu ;
- `participant` : identifiant d'un joueur inscrit dans la partie ;
- `page` (1 par défaut) et `limit` (20 par défaut, 50 au maximum).

Les filtres se combinent. Réponse : `items`, `page`, `limit`, `total`, `totalPages`.

### GET /games/:id

Connecté. Renvoie le salon : `id`, `createdBy`, `players`, `miniGames`, `status`, `settings`.

### POST /games/:id/join

Connecté. Ajoute le joueur au salon. Le salon doit être en attente, avoir une place libre (4 joueurs au maximum), et le joueur ne doit pas déjà y figurer.

### POST /games/:id/start

Créateur seulement. Lance la partie avec au moins deux joueurs. Le salon passe à `in_progress`.

### DELETE /games/:id

Créateur seulement. Annule un salon en attente. Renvoie `204`.

### POST /games/:id/results

Créateur seulement. Corps : `miniGameId`, `scores` (`[{ playerId, points }]`).

Pour « Conquête de couleurs », le serveur calcule les scores à partir de la grille : cette route renvoie alors `403` si des scores sont envoyés à la main. Elle reste utile pour les autres mini-jeux.

### GET /games/:id/leaderboard

Connecté. Classement final de la partie : `rank`, `playerId`, `totalPoints` (chaîne de caractères). Les totaux identiques partagent le même rang.

## Temps réel (Socket.IO)

### Connexion

Le client se connecte à Socket.IO avec le JWT dans `auth` :

```js
const socket = io({ auth: { token } });
```

Sans token valide, la connexion est refusée.

### Événements envoyés par le client

| Événement | Arguments | Réponse (accusé) |
| --- | --- | --- |
| `lobby:subscribe` | `gameId` | `{ ok, serverNow, round, lobby }`. `round` est `null` si aucune manche n'est en cours. |
| `round:paint` | `gameId`, `{ x, y }` | `{ ok: true, changedCells }` ou `{ ok: false, message }`. |

`lobby:subscribe` rejoint la salle du salon. Il faut être abonné pour envoyer `round:paint`.

### Événements envoyés par le serveur

| Événement | Contenu | Quand |
| --- | --- | --- |
| `lobby:updated` | `gameId`, `players`, `status` | Un joueur rejoint le salon. |
| `game:started` | `gameId`, `status` | La partie est lancée. |
| `round:state` | `gameId`, `serverNow`, `round` | Une manche commence. `round` contient `width`, `height`, `grid`, `colors`, `startsAt`, `endsAt`. |
| `round:cellPainted` | `gameId`, `changedCells` (`[{ x, y, playerId }]`) | Un appui modifie la grille. |
| `round:ended` | `gameId`, `serverNow`, `endsAt` | Le chrono de la manche arrive à zéro. |
| `round:results` | `gameId`, `status`, `scores`, `leaderboard` | Les scores de la manche sont enregistrés. |

Le temps restant se calcule avec `endsAt` et `serverNow` : l'écran corrige son horloge avec la différence entre `serverNow` et l'heure locale.
