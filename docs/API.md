# API de Couleurs

## Accès

- Production : https://archioweb-ciinma.onrender.com
- Local : http://localhost:3000
- Interface de jeu : `/play/`

Les chemins ci-dessous sont relatifs à l’adresse du serveur.

Les corps des requêtes sont du JSON avec l’en-tête :

```http
Content-Type: application/json
```

Les réponses sont du JSON, sauf les réponses `204`, qui n’ont pas de corps.

Les identifiants sont des chaînes MongoDB ObjectId de 24 caractères hexadécimaux. Les dates REST sont au format ISO 8601.

Les erreurs applicatives renvoient :

```json
{ "message": "Description de l’erreur." }
```

Une erreur interne `500` est possible pour toutes les routes.

## Authentification et droits

Les routes « connecté » exigent :

```http
Authorization: Bearer <token>
```

Le JWT est obtenu avec `POST /users/login` et expire après une heure.

Toutes les routes protégées peuvent renvoyer `401` si le jeton est absent, invalide, expiré ou associé à un compte inexistant.

Les routes « admin » exigent le rôle `admin`. Un joueur connecté reçoit `403`. L’inscription publique crée toujours un compte `player`.

Les routes « créateur » sont réservées au compte qui a créé la partie.

Tout compte connecté peut consulter les parties et les classements REST. L’abonnement Socket.IO à une partie exige d’en être participant.

## Formats communs

### Mini-jeu

```json
{
  "id": "507f1f77bcf86cd799439011",
  "name": "Conquête de couleurs",
  "slug": "conquete-de-couleurs",
  "description": "Chaque appui peint une zone."
}
```

`archivedAt` n’est pas exposé.

### Salon détaillé

```json
{
  "id": "507f1f77bcf86cd799439012",
  "createdBy": "507f1f77bcf86cd799439013",
  "players": ["507f1f77bcf86cd799439013"],
  "miniGames": ["507f1f77bcf86cd799439011"],
  "settings": {
    "rounds": 2,
    "roundSeconds": 30,
    "board": { "width": 10, "height": 14 }
  },
  "status": "waiting"
}
```

Les identifiants des exemples sont illustratifs : utiliser les véritables identifiants obtenus par l’API.

Les statuts possibles sont `waiting`, `in_progress` et `finished`.

### Classement de partie

Chaque entrée contient :

```json
{
  "rank": 1,
  "playerId": "507f1f77bcf86cd799439013",
  "totalPoints": "43"
}
```

Les points cumulés sont des chaînes décimales. Les égalités partagent un rang, avec décalage du suivant : 1, 1, 3.

## Disponibilité

### GET /

Public. Aucun corps ni paramètre.

Réponse `200` :

```json
{ "message": "Bienvenue sur notre API !" }
```

## Comptes

### POST /users

Public. Crée un compte joueur.

| Champ obligatoire | Contraintes |
| --- | --- |
| `username` | Chaîne de 3 à 30 caractères après suppression des espaces extérieurs. |
| `email` | Chaîne au format email, unique, nettoyée et passée en minuscules. |
| `password` | Chaîne de 12 à 128 caractères. |

Réponse `201` : `{ id, username, role, createdAt }`, avec `role: "player"`.

Le mot de passe et son hash ne sont jamais renvoyés.

Erreurs :
- `400` : données absentes, types ou valeurs invalides.
- `409` : email déjà utilisé.

### POST /users/login

Public. Corps obligatoire : `email` et `password`, chaînes.

L’email est nettoyé et passé en minuscules. Le mot de passe doit être non vide et ne pas dépasser 128 caractères.

Réponse `200` :

```json
{
  "token": "<JWT>",
  "user": {
    "id": "<identifiant>",
    "username": "joueur1",
    "role": "player"
  }
}
```

En-tête de réponse : `Cache-Control: no-store`.

Erreurs :
- `400` : champs absents ou mal formés.
- `401` : identifiants incorrects. Même message pour un email inconnu et un mauvais mot de passe.

### GET /users/me

Connecté. Aucun corps ni paramètre.

Réponse `200` : `{ id, username, role, createdAt }`.

En-tête : `Cache-Control: no-store`.

Erreur : `401` selon les règles communes.

### GET /users/leaderboard

Connecté. Aucun corps ni paramètre.

Réponse `200` :

```json
{
  "items": [
    {
      "playerId": "<identifiant>",
      "username": "joueur1",
      "gamesPlayed": 2,
      "wins": 1,
      "totalPoints": "43"
    }
  ]
}
```

Le calcul utilise une pipeline MongoDB sur les parties terminées ayant des scores.

Tri par victoires décroissantes, puis points décroissants. Aucun départage supplémentaire n’est garanti.

Une égalité au meilleur total d’une partie donne une victoire à chaque joueur concerné.

Sans résultat, `items` est vide.

Erreur : `401` selon les règles communes.

## Mini-jeux

### GET /minigames

Public. Aucun corps ni paramètre.

Réponse `200` : tableau de mini-jeux actifs, triés par nom, ou `[]`.

Les mini-jeux archivés sont exclus.

### GET /minigames/:id

Public. Paramètre de chemin obligatoire : `id`.

Réponse `200` : un mini-jeu, y compris s’il est archivé.

Erreurs :
- `400` : identifiant invalide.
- `404` : mini-jeu absent.

### POST /minigames

Admin.

Corps : `name`, `slug`, `description`, trois chaînes obligatoires non vides après nettoyage.

Le slug est unique, passé en minuscules et doit correspondre à :

```text
^[a-z0-9]+(?:-[a-z0-9]+)*$
```

Exemple : `conquete-de-couleurs`.

Aucune longueur maximale supplémentaire n’est définie pour ces champs.

Réponse `201` : un mini-jeu.

En-tête : `Location: /minigames/<id>`.

Erreurs :
- `400` : données absentes ou invalides.
- `401` : authentification.
- `403` : compte non admin.
- `409` : slug déjà utilisé.

### PATCH /minigames/:id

Admin. Paramètre de chemin : `id`.

Corps : au moins un champ parmi `name`, `slug`, `description`, avec les mêmes contraintes que pour la création.

Seuls les champs fournis sont modifiés. Les champs inconnus sont ignorés et ne suffisent pas à constituer une modification valide.

Un mini-jeu archivé peut aussi être modifié.

Réponse `200` : mini-jeu mis à jour.

Erreurs :
- `400` : identifiant invalide, aucun champ reconnu ou valeur invalide.
- `401` : authentification.
- `403` : compte non admin.
- `404` : mini-jeu absent.
- `409` : slug déjà utilisé.

### DELETE /minigames/:id

Admin. Paramètre de chemin : `id`. Aucun corps requis.

Archive le mini-jeu en renseignant `archivedAt`.

Réponse `204`, sans corps.

Le mini-jeu reste consultable par son identifiant, mais ne peut plus être sélectionné dans un nouveau salon.

Erreurs :
- `400` : identifiant invalide.
- `401` : authentification.
- `403` : compte non admin.
- `404` : mini-jeu absent ou déjà archivé.

## Parties

### POST /games

Connecté.

| Champ | Contraintes |
| --- | --- |
| `miniGameIds` | Tableau obligatoire de 1 à 3 ObjectId distincts de mini-jeux actifs. |
| `settings` | Objet facultatif. |
| `settings.rounds` | Entier de 1 à 5, défaut 1. |
| `settings.roundSeconds` | Entier de 20 à 60, défaut 30. |
| `settings.board` | `small`, `medium`, `large`, ou `{ width, height }` avec deux entiers de 6 à 20. Défaut `medium`. |

Tailles :
- `small` : 8 × 10.
- `medium` : 10 × 14.
- `large` : 14 × 20.

Le seul slug jouable est actuellement `conquete-de-couleurs`. Dans le catalogue actuel, sélectionner uniquement son identifiant.

Exemple de corps :

```json
{
  "miniGameIds": ["507f1f77bcf86cd799439011"],
  "settings": {
    "rounds": 2,
    "roundSeconds": 30,
    "board": "medium"
  }
}
```

Réponse `201` : salon détaillé, statut `waiting`, avec le créateur comme premier joueur.

Les réglages sont normalisés et figés pour la partie.

Erreurs :
- `400` : identifiants absents, invalides ou dupliqués, réglages invalides.
- `401` : authentification.
- `404` : mini-jeu absent ou archivé.
- `422` : mini-jeu existant mais non jouable.

### GET /games

Connecté. Aucun corps requis.

| Paramètre de requête facultatif | Contraintes |
| --- | --- |
| `page` | Entier positif écrit sans zéro initial, défaut 1. |
| `limit` | Entier de 1 à 50 écrit sans zéro initial, défaut 20. |
| `status` | `waiting`, `in_progress` ou `finished`. |
| `miniGameId` | ObjectId d’un mini-jeu. |
| `participant` | ObjectId d’un participant. |

La page et l’offset calculé doivent être des entiers sûrs JavaScript.

Les filtres se combinent par ET. Un identifiant de filtre bien formé mais sans correspondance renvoie une liste vide.

Exemple :

```text
/games?status=finished&page=1&limit=10
```

Réponse `200` : `{ items, page, limit, total, totalPages }`.

Chaque élément contient `id`, `createdBy`, `players`, `miniGames`, `status`. Les réglages ne sont pas inclus dans cette liste.

Tri par date de création décroissante, puis identifiant décroissant.

Sans résultat, `totalPages` vaut 0. Une page au-delà des résultats renvoie `items: []`.

Erreurs :
- `400` : pagination, statut ou identifiant de filtre invalide.
- `401` : authentification.

### GET /games/:id

Connecté. Paramètre de chemin : `id`. Aucun corps requis.

Réponse `200` : salon détaillé. La grille et les résultats ne sont pas inclus.

Erreurs :
- `400` : identifiant invalide.
- `401` : authentification.
- `404` : partie absente.

### POST /games/:id/join

Connecté. Paramètre de chemin : `id`. Aucun corps requis.

Inscrit le compte authentifié dans le salon.

Réponse `200` : salon détaillé mis à jour.

Diffuse `lobby:updated` aux abonnés.

Erreurs :
- `400` : identifiant invalide.
- `401` : authentification.
- `404` : partie absente.
- `409` : salon non en attente, complet à 4 joueurs, ou joueur déjà inscrit.

### POST /games/:id/start

Créateur. Paramètre de chemin : `id`. Aucun corps requis.

Exige un salon en attente avec au moins deux joueurs.

Réponse `200` : salon détaillé, statut `in_progress`.

Diffuse `game:started`, puis commence la première manche avec `round:state`.

Erreurs :
- `400` : identifiant invalide.
- `401` : authentification.
- `403` : compte différent du créateur.
- `404` : partie absente.
- `409` : salon non en attente ou moins de deux joueurs.

### DELETE /games/:id

Créateur. Paramètre de chemin : `id`. Aucun corps requis.

Supprime de la base un salon en attente.

Réponse `204`, sans corps. Aucun événement d’annulation n’est actuellement diffusé.

Erreurs :
- `400` : identifiant invalide.
- `401` : authentification.
- `403` : compte différent du créateur.
- `404` : partie absente.
- `409` : partie déjà démarrée ou terminée.

### POST /games/:id/results

Créateur. Paramètre de chemin : `id`.

Route héritée de soumission de scores manuels. Elle n’est pas utilisée pour jouer à Conquête de couleurs.

Corps :
- `miniGameId` : ObjectId obligatoire.
- `scores` : 2 à 4 objets `{ playerId, points }`.
- `playerId` : ObjectId.
- `points` : nombre entier sûr JavaScript, positif ou nul.
- Exactement un score par participant, sans doublon.

La partie doit être en cours et le mini-jeu doit correspondre à celui attendu par cette route pour le prochain résultat.

Pour Conquête, les scores sont calculés par le serveur. La soumission manuelle est refusée avec `403`, après validation du corps, du créateur et de l’état de la partie.

Aucun autre mini-jeu n’est actuellement sélectionnable dans un nouveau salon. Cette route ne permet donc pas de terminer les parties du parcours normal.

Réponse historique de succès `201` : `{ id, status, results }`.

Chaque résultat stocké contient `miniGame` et `scores: [{ player, points }]`.

Erreurs :
- `400` : identifiant, corps ou liste de scores invalides.
- `401` : authentification.
- `403` : compte différent du créateur ou scores manuels de Conquête.
- `404` : partie ou mini-jeu attendu absent.
- `409` : état ou manche incorrect, résultat déjà enregistré ou conflit de finalisation.

### GET /games/:id/leaderboard

Connecté. Paramètre de chemin : `id`. Aucun corps requis.

Réponse `200` : `{ id, leaderboard }`.

`leaderboard` contient les entrées de classement de partie. Les points sont cumulés sur les manches.

Erreurs :
- `400` : identifiant invalide.
- `401` : authentification.
- `404` : partie absente.
- `409` : partie non terminée, aucun résultat ou nombre de résultats différent du nombre de manches prévu.

## Temps réel — Socket.IO

### Connexion

Même origine que l’API. Chemin par défaut : `/socket.io/`.

Avec le client Socket.IO chargé par l’interface :

```javascript
const socket = io({ auth: { token } });

socket.on('connect_error', (error) => {
  console.error(error.message);
});

socket.on('connect', () => {
  socket.emit('lobby:subscribe', gameId, (response) => {
    console.log(response);
  });
});
```

`token` est le JWT et `gameId` une partie dont le compte est participant.

Une connexion sans jeton valide est refusée via `connect_error`.

Les événements client suivants exigent un callback. Sans callback, le serveur les ignore.

Les erreurs sont des accusés `{ ok: false, message }`, pas des codes HTTP.

### lobby:subscribe(gameId, reply)

`gameId` doit être une chaîne ObjectId.

Le serveur vérifie la participation et rejoint la salle `game:<id>`.

Succès :

```javascript
{
  ok: true,
  serverNow,
  round,
  lobby
}
```

`lobby` contient `gameId`, `createdBy`, `players`, `miniGames`, `settings`, `status`.

`round` est la manche courante ou la dernière manche encore en mémoire. Il peut s’agir d’une manche terminée. Il vaut `null` si aucune n’est disponible.

Échecs :
- Identifiant invalide.
- Partie absente ou joueur non participant.
- Salon devenu inaccessible.
- Erreur de lecture.

### round:paint(gameId, { x, y }, reply)

Exige d’être abonné au salon et participant à la manche.

`x` et `y` sont des entiers, colonne et ligne à partir de zéro :
- `0 <= x < width`.
- `0 <= y < height`.

L’appui doit arriver pendant la manche :
`startsAt <= heure serveur < endsAt`.

Le serveur peint la case et ses quatre voisines orthogonales, dans les limites du plateau, y compris les cases adverses.

Succès :

```javascript
{
  ok: true,
  changedCells: [{ x, y, playerId }]
}
```

Les cases déjà possédées par le joueur sont omises. Le tableau peut être vide.

Une modification diffuse `round:cellPainted` à tous les abonnés, émetteur inclus.

Échecs :
- Identifiant invalide.
- Absence d’abonnement.
- Aucune manche disponible.
- Joueur extérieur.
- Manche non en cours.
- Coordonnées invalides ou hors grille.

### Format d’une manche

`round` contient :
- `width`, `height`.
- `grid` : tableau de lignes ; `grid[y][x]` vaut `null` ou l’identifiant du propriétaire.
- `colors` : association entre identifiant joueur et couleur hexadécimale.
- `startsAt`, `endsAt`.
- `index` : numéro de manche à partir de 0.
- `total` : nombre de manches.
- `finishedAt` : présent après finalisation.

Les dates Socket.IO sont des nombres en millisecondes depuis l’époque Unix.

### Événements serveur

Envoyés aux sockets abonnées à la partie.

| Événement | Contenu | Déclenchement |
| --- | --- | --- |
| `lobby:updated` | `gameId`, `players`, `status` | Un joueur rejoint le salon. |
| `game:started` | `gameId`, `status` | Le créateur démarre la partie. |
| `round:state` | `gameId`, `serverNow`, `round` | Début de chaque manche. |
| `round:cellPainted` | `gameId`, `changedCells` | Un appui modifie des cases. |
| `round:ended` | `gameId`, `serverNow`, `endsAt` | Fin de manche. |
| `round:results` | `gameId`, `status`, `roundIndex`, `totalRounds`, `scores`, `leaderboard`, `serverNow`, `nextRoundAt` | Résultat enregistré. |

Dans `round:results` :
- `scores` contient `[{ playerId, points }]` pour la manche terminée, avec des points numériques.
- `leaderboard` est le classement cumulé.
- `roundIndex` commence à 0.
- `status` vaut `in_progress` s’il reste une manche, sinon `finished`.
- `nextRoundAt` indique le début prévu après une pause de 8 secondes, ou vaut `null` après la dernière manche.

### Chrono et reconnexion

Le client estime le décalage d’horloge avec `serverNow - Date.now()` et utilise `endsAt` pour calculer le temps restant.

Le serveur valide les appuis et calcule un point par case possédée à la fin de chaque manche.

Après reconnexion Socket.IO, le client doit réémettre `lobby:subscribe`.

Une déconnexion ne retire pas le joueur et ne suspend pas le chrono.

L’abonnement ne republie pas `round:results`. Le classement final enregistré se récupère par REST.

### Persistance

Les résultats enregistrés persistent dans MongoDB.

Les grilles et les timers restent en mémoire du processus. Un redémarrage du serveur les perd et ne reprend pas automatiquement les parties interrompues.