# Démo : une partie à deux joueurs

Cette démo part d'une base locale neuve et montre une partie complète de deux manches.

## Préparation

1. Lancer MongoDB en local, sur le port 27017.
2. Copier `.env.example` vers `.env` et vérifier `DATABASE_URL`.
3. Installer les dépendances : `npm ci`.
4. Créer le catalogue de départ : `npm run seed`.
5. Lancer le serveur : `npm start`.

## Scénario

1. **Créer deux comptes.** Ouvrir `http://localhost:3000/play/` dans deux fenêtres (une par joueur). Créer le compte « joueur1 », puis « joueur2 », chacun avec un mot de passe d'au moins 12 caractères.
2. **Créer le salon.** Dans la fenêtre de « joueur1 », cliquer sur « Créer un salon ». Le salon s'affiche en attente.
3. **Rejoindre le salon.** Dans la fenêtre de « joueur2 », actualiser la liste des salons et ouvrir le salon. Dans la fenêtre de « joueur1 », les deux joueurs s'affichent sans rafraîchir la page.
4. **Lancer la partie.** « joueur1 » clique sur « Lancer la partie ». Les deux fenêtres passent à « Manche en cours » et affichent la même grille.
5. **Jouer la première manche.** Chaque joueur touche des cases. Chaque appui apparaît sur les deux fenêtres. Le chrono décompte jusqu'à zéro.
6. **Fin de manche.** Le classement provisoire s'affiche, la grille est bloquée, puis la deuxième manche démarre automatiquement.
7. **Fin de partie.** Après la dernière manche, le classement final s'affiche sur les deux fenêtres.
8. **Vérifier l'historique.** Dans un terminal, `curl -s http://localhost:3000/games?status=finished -H "Authorization: Bearer <token>"` renvoie la partie terminée. Le classement général se consulte avec `GET /users/leaderboard`.

## Points à vérifier pendant la démo

- Les deux fenêtres affichent la même grille et le même chrono.
- Un appui hors de la grille est refusé.
- Après une reconnexion (recharger la page pendant la manche), la grille revient dans son état actuel.
- Le classement final est identique sur les deux fenêtres.
