# Actions restantes avant le rendu

Dernière mise à jour : 16 décembre 2026.

Le jeu fonctionne en local et sur Render avec deux comptes.
Les fonctionnalités réalisées sont décrites dans ETAT_DU_PROJET.md.

## Finaliser la documentation

- [ ] Vérifier que les commandes du README correspondent à package.json.
- [ ] Relire AGENTS.md et corriger les indications devenues obsolètes.
- [ ] Vérifier docs/DEPLOIEMENT.md sans y ajouter de secret.
- [ ] Vérifier la cohérence entre docs/API.md, docs/DEMO.md et REGLES_CONQUETE.md.
- [ ] Pousser les commits documentaires et fusionner la PR dans main.

## Dernières vérifications

- [ ] Vérifier l’installation en suivant le README depuis un nouvel emplacement.
- [ ] Rejouer la démo sur les appareils et navigateurs prévus pour la présentation.
- [ ] Vérifier sur mobile la lisibilité, les appuis et les résultats.
- [ ] Vérifier la reconnexion pendant une manche sur la version déployée.
- [ ] Consigner les limites de reprise après redémarrage du serveur.
- [ ] Conserver les résultats de npm test, npm run test:coverage et npm audit.

Les 87 tests passent actuellement. La couverture mesurée dépasse 75 % des lignes, mais server.js est absent du rapport. Des tests automatisés des handlers Socket.IO et des timers constituent une amélioration identifiée ; la validation manuelle du temps réel est déjà réalisée.

## Préparer la remise

- [ ] Confirmer la date limite auprès des enseignants : le README du cours consulté indique encore « TO BE DETERMINED ».
- [ ] Préparer le message avec les noms du groupe, le dépôt GitHub et l’URL Render.
- [ ] Vérifier que les enseignants ont accès au dépôt.
- [ ] Préparer deux comptes de démonstration sur la version en ligne.
- [ ] Vérifier que main contient les derniers changements destinés au rendu.
- [ ] Envoyer le rendu selon les consignes des enseignants.

## Améliorations possibles après le périmètre actuel

- Reprise des parties après redémarrage du serveur.
- Tests automatisés supplémentaires du temps réel et de l’enchaînement.
- Amélioration des repères visuels en complément des couleurs.
- Interface de consultation de l’historique et du classement général si nécessaire pour le périmètre mobile.
- Ajout d’autres mini-jeux si le groupe décide d’étendre le projet.

Ces améliorations ne sont pas toutes des exigences explicites du cours. Les prioriser selon les consignes et le temps disponible.