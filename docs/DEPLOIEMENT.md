# Déploiement

## Accès au jeu

https://archioweb-ciinma.onrender.com/play/

## Hébergement

- Serveur Node.js sur Render, offre Free, région Frankfurt.
- Base MongoDB sur Atlas.
- Branche déployée : main.
- Build Command : npm ci
- Start Command : node server.js

## Variables Render

- DATABASE_URL : connexion à la base Atlas archioweb_ciinma.
- JWT_SECRET : clé privée de signature des jetons.

Les valeurs des secrets ne doivent jamais être ajoutées au dépôt.

## Catalogue initial

Depuis un poste autorisé dans Atlas, avec un fichier .env.render
ignoré par Git contenant DATABASE_URL :

node --env-file=.env.render scripts/seed.js

Le script ajoute le mini-jeu manquant et conserve les données existantes.

## Vérifications réalisées

- 87 tests automatisés réussis.
- npm audit : aucune vulnérabilité signalée lors de la validation.
- Partie en ligne avec deux comptes distincts.
- Création et connexion au salon.
- Synchronisation des cases sur les deux écrans.
- Enchaînement de deux manches.
- Classement final identique sur les deux écrans.

## Limites connues

- L’offre gratuite Render se met en veille après inactivité :
  la première ouverture peut prendre du temps.
- Les manches en cours sont conservées en mémoire :
  un redémarrage du serveur interrompt leur état.
- Les comptes et parties locaux sont distincts de ceux sur Atlas.
