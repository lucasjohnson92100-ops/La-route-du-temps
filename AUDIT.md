# La Route du Temps

Audit du 1er décembre 2026 à partir de la branche `main` (`c54d9ca`) et de la refonte des routes illustrées.

## État du projet

| Partie | État observé |
| --- | --- |
| Créateur | Parcours en sept étapes, aperçu, brouillon local, personnages, souvenirs, cadres, trois formats classiques et une toise. Le format graphite de 30 × 60 cm couvre désormais les cinq occasions, avec changement de décor dans l’étape Style. |
| Galerie | Cinq fonds graphite et cinq affiches d’exemple. Chaque modèle part d’un fond sans texte. Le créateur ajoute le titre, les dates et les médaillons. |
| Précommande | Formulaire d’intérêt sans paiement. Le code cible Netlify Forms. La configuration et la réception sur une version publiée restent à vérifier. |
| Commande | `functions/order.js` écrit la demande dans les journaux, coordonnées et récit compris, puis renvoie un succès. Le dépôt ne contient ni enregistrement de commande, ni notification, ni paiement. |
| Dessins personnalisés | L’API Netlify appelle Cloudflare Workers AI quand les variables sont configurées. Le brouillon retire les images générées. Le comportement sur l’hébergement et le coût par affiche restent à mesurer. |
| Production imprimée | Le moteur affiche un aperçu et propose un brief JSON en mode `?pro`. Les nouveaux fonds font 887 × 1 774 px, soit environ 75 pixels par pouce à 30 × 60 cm. Le dépôt ne contient pas de fichier d’impression définitif pour ces fonds. |

## Travail restant

| Priorité | Chantier | Critère de validation |
| --- | --- | --- |
| P0 | Hébergement et précommande | Une version de test accessible sur mobile. Une inscription de test apparaît dans Netlify avec son horodatage et déclenche la notification prévue. |
| P0 | Demandes et confidentialité | Une demande enregistrée reçoit un identifiant. Le propriétaire reçoit une notification. Le site affiche la confirmation après enregistrement et traite les erreurs et doubles clics. Retirer les coordonnées et récits des journaux, limiter les champs transmis et documenter la conservation. |
| P0 | Informations commerciales | Définir les prix, les délais, la livraison et les conditions du produit personnalisé. Ajouter les informations de contact, les documents de vente et la notice de confidentialité avant d’ouvrir les commandes. |
| P1 | Dessins par souvenir | Valider le parcours Cloudflare sur l’hébergement, y compris les délais et erreurs. Choisir comment conserver les images avec le projet. Vérifier les champs libres envoyés au fournisseur, qui peuvent contenir des informations saisies par le client. |
| P1 | Export et impression | Générer un fichier à la taille et à la définition demandées par l’imprimeur, avec marges et typographie intégrées. Faire tirer une affiche 30 × 60 cm et la toise pour vérifier la lisibilité et l’échelle. |
| P1 | Vente et livraison | Calculer le coût réel de fabrication et d’expédition. Relier le paiement à la commande avec un suivi du règlement, de la validation de l’épreuve et de l’expédition. Tester un achat de bout en bout en mode test. |
| P1 | Tests du créateur | Couvrir les cinq occasions, les formats, les dates et limites de souvenirs, la reprise, les erreurs réseau et le clavier sur plusieurs tailles d’écran. Tester aussi le parcours quand le navigateur réduit les animations. |
| P2 | Offre animée | Décider du format de livraison, du temps de production et du prix avant de la proposer à l’achat. |

Pour lancer le test de demande, utiliser le formulaire d’intérêt après avoir vérifié sa réception. L’ouverture des commandes dépend ensuite de la réception des demandes, de l’épreuve imprimée et du parcours de vente.
