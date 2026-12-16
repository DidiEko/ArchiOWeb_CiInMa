# Couleurs — ArchiOWeb_CiInMa

Jeu multijoueur de Conquête de couleurs développé par Cindy, Ines et Matteo.

De 2 à 4 joueurs peignent une grille en temps réel. Le serveur valide les appuis, calcule les scores et enregistre les résultats. Une partie comporte de 1 à 5 manches.

## Jouer en ligne

https://archioweb-ciinma.onrender.com/play/

Le service gratuit Render peut prendre du temps à démarrer après une période d’inactivité.

Les comptes locaux sont distincts des comptes créés sur la version en ligne.

## Technologies

- Node.js et Express.
- MongoDB et Mongoose.
- Socket.IO pour le temps réel.
- JWT pour l’authentification.
- Argon2 pour le hachage des mots de passe.
- HTML, CSS et JavaScript pour l’interface.
- Render et MongoDB Atlas pour le déploiement.

## Installation locale

Prérequis :
- Node.js 24 et npm.
- MongoDB démarré sur le port 27017.
- Git.

Cloner le dépôt et installer les dépendances :

```bash
git clone https://github.com/DidiEko/ArchiOWeb_CiInMa.git
cd ArchiOWeb_CiInMa
npm ci
cp .env.example .env
```

Dans `.env`, configurer :
- `DATABASE_URL` : par exemple `mongodb://127.0.0.1:27017/archioweb_ciinma`.
- `JWT_SECRET` : une clé aléatoire privée.
- `PORT` : 3000 pour le développement local.

Générer une clé avec :

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copier la valeur obtenue dans `JWT_SECRET`, sans la publier.

Préparer le catalogue puis démarrer :

```bash
npm run seed
npm start
```

Ouvrir http://localhost:3000/play/

Le seed peut être relancé : il ajoute le mini-jeu s’il manque et conserve les données existantes.

## Tester

Avec MongoDB local démarré :

```bash
npm test
npm run test:coverage
```

Les tests utilisent la base locale `archioweb_ciinma_test`.
Cette base est réservée aux tests et ses données peuvent être supprimées.

Dernière validation, le 16 décembre 2026 :
- 87 tests réussis.
- 82,45 % des lignes couvertes dans les fichiers mesurés.
- Seuil automatique de couverture fixé à 75 %.
- Aucun problème signalé par `npm audit` lors de la validation.

`server.js` n’apparaît pas dans le rapport actuel : ses handlers Socket.IO ne sont pas inclus dans ce pourcentage. Le temps réel a également été vérifié manuellement avec deux comptes.

## Documentation

| Fichier | Contenu |
| --- | --- |
| `docs/API.md` | Routes REST, paramètres, permissions, réponses, erreurs et événements Socket.IO. |
| `docs/DEMO.md` | Scénario de démonstration à deux joueurs. |
| `docs/DEPLOIEMENT.md` | Configuration de Render et MongoDB Atlas. |
| `REGLES_CONQUETE.md` | Règles et calcul des scores. |
| `ETAT_DU_PROJET.md` | Fonctionnalités réalisées et validations. |
| `A_FAIRE.md` | Vérifications restantes avant le rendu. |
| `AGENTS.md` | Consignes de travail pour les collaborateurs et les assistants IA. |

## Organisation du code

| Emplacement | Rôle |
| --- | --- |
| `server.js` | Connexion MongoDB, serveur HTTP et handlers Socket.IO. |
| `app.js` | Application Express, routes et interface statique. |
| `routes/` | API des utilisateurs, mini-jeux et parties. |
| `models/` | Modèles Mongoose. |
| `middlewares/` | Authentification et contrôle du rôle administrateur. |
| `game/` | Règles, manches, enchaînement et résultats. |
| `public/` | Interface du jeu. |
| `scripts/seed.js` | Initialisation du catalogue. |
| `test/` | Tests automatisés. |

## Travail en groupe

Le groupe travaille en relais : une personne termine et transmet avant que la suivante commence.

1. Mettre `main` à jour et créer une branche pour la tâche.
2. Faire des commits après chaque changement fonctionnel vérifié.
3. Exécuter les tests adaptés.
4. Pousser la branche et ouvrir une pull request vers `main`.
5. Vérifier les modifications, fusionner et prévenir la personne suivante.
6. Mettre la documentation à jour si le comportement change.

Ne jamais publier les secrets ou les fichiers de connexion `.env` et `.env.render`. Vérifier qu’ils sont ignorés par Git.

## Limites connues

- Un seul mini-jeu est actuellement jouable.
- Les résultats enregistrés persistent dans MongoDB.
- Les grilles et timers sont conservés en mémoire : un redémarrage du serveur interrompt les parties en cours.
- Une déconnexion ne suspend pas le chrono et ne libère pas la place du joueur.
- Les lectures REST des parties et classements sont accessibles aux comptes connectés ; les abonnements temps réel exigent de participer à la partie.