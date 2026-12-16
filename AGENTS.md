# Guide de travail — Couleurs

Ce fichier s’adresse aux membres du groupe et aux assistants IA.

## Documents de référence

Lire avant de commencer :
- README.md : installation et commandes.
- ETAT_DU_PROJET.md : fonctionnalités réalisées et validations.
- A_FAIRE.md : vérifications restantes.
- docs/API.md : contrat REST et Socket.IO.
- REGLES_CONQUETE.md : règles du jeu.
- docs/DEPLOIEMENT.md : hébergement.
- docs/DEMO.md : scénario de démonstration.

Les consignes officielles du cours priment pour l’évaluation :
https://github.com/mediacomem/comem-archioweb#evaluation

Le code de la branche de travail détermine le comportement actuellement implémenté. Signaler tout écart avec la documentation.

## Périmètre actuel

Le jeu propose Conquête de couleurs pour 2 à 4 joueurs.

Une partie comporte de 1 à 5 manches du même mini-jeu :
- Durée : de 20 à 60 secondes par manche.
- Plateau : small, medium, large ou dimensions personnalisées.
- Un appui peint la case et ses quatre voisines orthogonales.
- Le serveur valide les actions et calcule les scores.
- Une case possédée à la fin d’une manche vaut un point.
- Les points sont cumulés sur les manches.
- Les égalités partagent le même rang.
- Une pause de 8 secondes sépare les manches.

Les autres mini-jeux envisagés initialement ne font pas partie du périmètre actuel.

Les résultats sont persistés dans MongoDB. Les grilles et timers sont conservés en mémoire et ne reprennent pas automatiquement après un redémarrage.

## Installation locale

Versions de référence : Node.js 24 et npm 11.
MongoDB doit fonctionner sur 127.0.0.1:27017.

```bash
git clone https://github.com/DidiEko/ArchiOWeb_CiInMa.git
cd ArchiOWeb_CiInMa
npm ci
cp .env.example .env
```

Ne pas remplacer un .env existant sans en vérifier le contenu.

Configurer dans .env :
- DATABASE_URL : base de développement locale.
- JWT_SECRET : secret local aléatoire.
- PORT : 3000.

Exemple d’URL locale :
mongodb://127.0.0.1:27017/archioweb_ciinma

Génération d’un secret :

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Préparer le catalogue et démarrer :

```bash
npm run seed
npm start
```

Ouvrir http://localhost:3000/play/

Créer deux comptes distincts dans une fenêtre normale et une fenêtre privée pour tester à deux joueurs.

Le seed ajoute Conquête de couleurs s’il manque. Il ne modifie pas les mini-jeux déjà présents.

## Tests

Avec MongoDB local démarré :

```bash
npm test
npm run test:coverage
npm audit
```

Les tests utilisent archioweb_ciinma_test. Cette base est réservée aux tests et ses données peuvent être supprimées.

Le cours exige au moins 75 % de couverture, avec des tests de qualité couvrant succès et erreurs.

Dernière mesure consignée :
- 87 tests réussis.
- 82,45 % des lignes couvertes dans les fichiers mesurés.
- server.js absent du rapport actuel.

Ne pas présenter ce pourcentage comme une mesure de tous les fichiers serveur. La validation manuelle du temps réel complète les tests automatisés, sans les remplacer.

Pour une modification documentaire uniquement, vérifier les commandes, les liens et leur cohérence avec le code.

## Travail en relais

Le groupe travaille à la suite, sans développement parallèle.

Avant de commencer :
1. Confirmer qui possède la tâche en cours.
2. Attendre la transmission des changements nécessaires.
3. Vérifier la branche et les modifications locales.
4. Partir de main à jour pour une nouvelle tâche.

```bash
git status -sb
git switch main
git pull --ff-only
git switch -c feature/nom-de-la-tache
```

Ces commandes supposent que les changements précédents ont été enregistrés. Ne jamais effacer les modifications d’une autre personne.

Préfixes de branches :
- feature/ : fonctionnalité.
- fix/ : correction.
- test/ : tests.
- docs/ : documentation.

## Commits et pull requests

Faire un commit après chaque étape fonctionnelle vérifiée.

```bash
git status -sb
git diff
git add chemin/du/fichier
git diff --cached
git commit -m "Describe the completed change"
git push -u origin nom-de-la-branche
```

Ajouter explicitement les fichiers concernés. Les messages de commit sont en anglais.

Ouvrir une PR vers main avec :
- Le problème ou la fonctionnalité.
- Le comportement obtenu.
- Les vérifications réellement réalisées.
- Les éventuelles limites.

Vérifier le diff et les conflits avant de fusionner. Une relecture par un collègue est utile ; la personne responsable peut procéder elle-même à la vérification et à la fusion selon l’organisation convenue.

Après fusion :
- Mettre main à jour.
- Mettre à jour les documents concernés.
- Prévenir la personne suivante qu’elle peut reprendre.

Ne pas déclarer une PR fusionnée sans confirmation.

## Règles techniques

- Réutiliser les modèles et middlewares existants.
- Protéger les écritures sensibles avec authentification et autorisation.
- Vérifier les entrées, les ressources référencées et les transitions d’état.
- Garder le serveur comme autorité pour les appuis, le chrono et les scores.
- Préserver les contrats REST et Socket.IO, sauf modification explicitement prévue.
- Documenter les changements de paramètres, réponses, erreurs et événements.
- Ne pas ajouter de fonctionnalité hors périmètre sans décision du groupe.

## Secrets et bases de données

- Ne jamais committer .env, .env.render, mots de passe ou jetons.
- Vérifier que les fichiers contenant des secrets sont ignorés par Git.
- Ne pas afficher les secrets dans les captures, issues ou PR.
- Garder les bases de développement, de test et Atlas distinctes.
- Ne pas lancer les tests contre la base Atlas.
- Ne pas remplacer la configuration locale pour initialiser la production.
- Suivre docs/DEPLOIEMENT.md pour les opérations sur Atlas.

## Consignes pour les assistants IA

1. Vérifier la branche, le statut Git et les fichiers concernés.
2. Travailler sur une tâche précise et respecter le relais du groupe.
3. Inspecter le code avant de proposer une modification.
4. Expliquer clairement où coller le code et quelles commandes lancer.
5. Distinguer terminal, console du navigateur et configuration d’hébergement.
6. Ne pas inventer de résultat de test ou de validation.
7. Proposer un commit après une étape vérifiée.
8. Signaler les limites connues et mettre la documentation à jour.
9. Ne pas imposer une nouvelle relecture obligatoire si le groupe a convenu d’une autre organisation.