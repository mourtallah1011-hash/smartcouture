# Rapport : verre, icônes et abonnement

Ajoutés : `sama-glass.css`, `sama-glass.js`, ce rapport.
Modifiés : `dashboard.html` (2 liens et le rendu des offres), `service-worker.js` (cache v11, 2 fichiers).
Supprimé : rien. Splash, connexion, Supabase et API : inchangés.
Non repris de la démo : la couture liée à la durée d’enregistrement (elle est brève, au clic, pour ne pas simuler une attente).

Vérifié : 46 tests réussis ; essai sur écran 390 px avec la connexion neutralisée (pas d’erreur JavaScript, pas de débordement, navigation vers Clients, offres).
À tester par vous : connexion réelle, commande, modales, assistant vocal, mode hors ligne, iPhone.

Publication : créez une branche, copiez le contenu de ce dossier dans le dépôt (gardez `.git`), commit et push. Testez l’aperçu Vercel, puis fusionnez.

## Version 2
Démarrage sans écran vert (dashboard.html), recherche principale et import de contacts (sama-glass.js), cache v12.
Contacts iPhone : Safari ne fournit pas le sélecteur par défaut ; repli par fiche .vcf. Supabase et API inchangés.

## Version 3
Confirmation puis retour après enregistrement (contact, commande, statut, profil, sécurité), bouton OK sur l’abonnement, couture du bouton corrigée, cache v13.

## Version 4
Confirmation centrée et plus petite, débordement du profil corrigé, recherches et filtres vidés au changement d’écran, Studio vidé après une commande, cache v14.
