# État du projet

Dernière mise à jour : 16 décembre 2026.

## Fonctionnalités réalisées

| Domaine | Éléments présents |
| --- | --- |
| Comptes | Inscription, connexion, mots de passe hachés avec Argon2, JWT et profil connecté. |
| Catalogue | Consultation, création et modification administrateur, archivage et seed relançable. |
| Salons | Création, liste paginée, filtres par statut, mini-jeu et participant, participation jusqu’à 4 joueurs. |
| Permissions | Administration du catalogue et lancement/annulation réservés au créateur. |
| Temps réel | Connexions authentifiées, abonnement limité aux participants, synchronisation du salon et des appuis. |
| Conquête de couleurs | Grille serveur, peinture en croix, contrôle des coordonnées et du chrono, couleurs par joueur. |
| Réglages | De 1 à 5 manches, durée de 20 à 60 secondes, tailles prédéfinies ou personnalisées. |
| Enchaînement | Résultats provisoires puis prochaine manche après une pause de 8 secondes. |
| Scores | Calcul côté serveur, enregistrement unique et classement cumulé avec égalités. |
| Historique | Consultation des parties terminées et récupération du classement d’une partie par REST. |
| Classement général | Pipeline MongoDB calculant les parties jouées, victoires et points. |
| Interface | Inscription, connexion, liste des salons, création, participation, attente, lancement, grille et résultats. |
| Hébergement | Serveur Render et base MongoDB Atlas, catalogue initialisé en ligne. |

Les scores manuels de Conquête sont refusés. La route historique de soumission de résultats ne sert pas au parcours normal du jeu.

## Validations réalisées

- 87 tests automatisés réussis sur le poste local de Cindy.
- Couverture mesurée : lignes 82,45 %, branches 75,94 %, fonctions 92,73 %.
- Commande `npm run test:coverage` disponible avec un seuil de 75 % des lignes.
- `server.js` absent du rapport actuel : le pourcentage ne couvre pas ses handlers Socket.IO.
- `npm audit` ne signalait aucune vulnérabilité après mise à jour des dépendances.
- Une partie complète de deux manches a été vérifiée avec deux comptes en local.
- Une partie complète de deux manches a été vérifiée avec deux comptes sur Render.
- Synchronisation des cases, enchaînement et classement final identique vérifiés.
- Historique, classement général et classement enregistré d’une partie consultés par REST.

## Accès en ligne

https://archioweb-ciinma.onrender.com/play/

La version en ligne utilise une base distincte du développement local.

## Documentation

- `README.md` : présentation, installation et commandes.
- `docs/API.md` : contrat REST et Socket.IO.
- `docs/DEMO.md` : scénario de démonstration.
- `docs/DEPLOIEMENT.md` : configuration de l’hébergement.
- `REGLES_CONQUETE.md` : règles du jeu.
- `A_FAIRE.md` : dernières vérifications et préparation du rendu.
- `AGENTS.md` : consignes de collaboration.

Les modifications documentaires doivent être poussées et fusionnées avant le rendu.

## Limites connues

- Les manches en mémoire ne reprennent pas après un redémarrage du serveur.
- Une déconnexion ne retire pas le joueur et ne suspend pas la manche.
- Le service gratuit Render peut nécessiter un délai de réveil.
- Un seul mini-jeu est jouable.
- La validation sur les appareils mobiles prévus pour la démonstration reste à consigner.