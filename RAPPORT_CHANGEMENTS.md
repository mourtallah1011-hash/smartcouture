# SmartCouture — rapport des changements (26 décembre 2026)

## À faire avant tout
1. **Avant le 14 janvier 2027**, publiez cette version : selon les annonces de dépréciation d'OpenAI, `gpt-4.1-mini` (ancien modèle de l'assistant) est arrêté à cette date. Le nouveau modèle par défaut est `gpt-6-luna`.
2. Ni `gpt-6-luna` ni `gpt-transcribe` n'ont été appelés réellement (aucune clé, pas d'accès à OpenAI) : faites un essai après déploiement.

## Comparaison avant / après
| | Avant | Après |
|---|---|---|
| Fichiers | 47 | 54 |
| Dossiers (hors racine smartcouture-main) | 6 | 6 |
| Fichiers supprimés | — | **0** |
| Tests automatiques | 37 réussis, 1 échec (sur 38) | 46 réussis sur 46 |

**Lignes :** aucune fonction ni fonctionnalité n'a été retirée. Quelques lignes existantes ont dû être **réécrites** (le comparateur les compte comme « - » puis « + ») ; la liste complète est ci-dessous.

## Fichiers modifiés (11)
| Fichier | Ce qui change | Lignes réécrites |
|---|---|---|
| `voice-recognition.js` | Enregistrement de secours, annulation, iPhone, bascule après blocage, micro en attente relancé après une erreur | virgule après le message `language` ; `interimResults` ; `return { start, stop, cancel }` |
| `dashboard.html` | Badge Prêt / Écoute / Transcription / Erreur, fermeture qui coupe le micro, micros de la fenêtre « Pré-enregistrer un client », bandeau de dictée qui disparaît, références de commande sans doublon, guillemets dans le profil, suivi sans commande | les 4 champs du profil (échappement) |
| `api/assistant.js` | Modèle `gpt-6-luna`, surchargeable | la ligne `model` |
| `auth.js` | Session refusée par le serveur : le formulaire reste utilisable ; délai de 8 s sur `/api/auth-status` | appel `syncServerSession`, condition de redirection, appel `fetch` |
| `index.html` | Nouveau splash ; `lucide` en `defer` pour ne plus bloquer l'affichage | la ligne `lucide` |
| `auth.css` | Styles du splash ajoutés à la fin ; correction du débordement de l'écran | aucune (ajout d'un saut de ligne final) |
| `service-worker.js` | Cache `v2`, ajout de `startup-screen.js` | nom du cache |
| `manifest.webmanifest` | Couleur de lancement assortie au splash | `background_color` |
| `vercel.json` | `/dashboard.html` redirigé vers `/dashboard` (le fichier statique contournait le contrôle de session) | aucune |
| `tests/assistant.test.js` | Nouveau modèle attendu | la ligne du modèle |
| `ASSISTANT_SETUP.md` | Section ajoutée | aucune |

## Fichiers ajoutés
`api/transcribe.js`, `voice-server.js`, `startup-screen.js`, `tests/voice-fallback.test.js`, `tests/transcribe.test.js`, `tests/auth-session-sync.test.js`, `RAPPORT_CHANGEMENTS.md`.

## Fonctionnalités conservées
Connexion, inscription, vérification e-mail, mot de passe oublié, déconnexion, clients, commandes, factures et impression, WhatsApp, suivi public, catalogue et favoris, Studio, paramètres, assistant IA, dictée des champs, PWA. Elles sont conservées dans le code ; toutes n'ont pas été rejouées une par une (voir ci-dessous).

## Tests réellement exécutés
- `node --test tests/*.test.js` : **46 / 46**. L'échec initial venait de `interimResults`, désormais activé seulement quand l'interface affiche le texte intermédiaire.
- Syntaxe (`node --check`) de tous les fichiers JavaScript, des scripts intégrés aux pages HTML, et lecture JSON de `vercel.json` et du manifest.
- Chromium avec un faux microphone et **Supabase / API simulés** : splash en 4 tailles d'écran, bouton de secours quand le réseau bloque, affichage de la connexion, consentement, écoute, transcription, correction, envoi, réponse, fermeture du panneau, micros de la fenêtre client. Aucune erreur JavaScript.

## Non testé
- Vrai iPhone / Safari, vraie application installée, vrai Android.
- Vrai projet Supabase (connexion, RLS, stockage, migrations) : les fichiers SQL ont été relus, pas exécutés.
- Vrai déploiement Vercel, donc la redirection `/dashboard.html` et la réception de l'audio par `/api/transcribe`.
- Appels réels à OpenAI. Le Studio 3D (`studio3d.js`) : syntaxe seulement.

## Constaté mais non modifié
- `api/masque.js` est **vide** (conservé tel quel).
- `app.js`, `styles.css` et `studio3d.js` ne sont chargés par aucune page HTML (conservés).
- `auth-errors.js` envoie les liens des e-mails vers `https://smartcouture.vercel.app`. Si votre adresse Vercel est différente, il faut la corriger.
- Aucune limite d'usage IA par utilisateur : tout compte inscrit peut consommer votre crédit. Fixez un plafond dans OpenAI.
- Les noms de clients sont insérés sans échappement dans certaines listes (limité à vos propres données, protégées par RLS).
- Les fichiers `.md`, `tests/` et `supabase/` sont probablement accessibles publiquement sur Vercel ; ils ne contiennent pas de secret détecté. Un `.vercelignore` peut les exclure.

## Variables d'environnement Vercel (ne jamais les écrire dans le code)
| Nom | Obligatoire | Rôle |
|---|---|---|
| `SUPABASE_URL` | oui | déjà utilisée |
| `SUPABASE_PUBLISHABLE_KEY` | oui | déjà utilisée |
| `OPENAI_API_KEY` | pour l'IA et la transcription | déjà prévue |
| `OPENAI_ASSISTANT_MODEL` | non | autre modèle d'assistant |
| `OPENAI_TRANSCRIBE_MODEL` | non | autre modèle de transcription |

Aucune nouvelle migration Supabase n'est nécessaire pour ces changements.

## Remplacer les fichiers sur GitHub
Le plus sûr, avec **GitHub Desktop** :
1. *File → Clone repository*, choisissez votre dépôt.
2. *Branch → New branch* : `ameliorations-micro-splash`.
3. Décompressez le ZIP. Copiez **le contenu** du dossier `smartcouture-main` (pas le dossier lui-même) dans le dossier cloné et acceptez de remplacer. Ne supprimez rien, surtout pas le dossier caché `.git`.
4. Vérifiez dans l'onglet *Changes* : aucun fichier ne doit apparaître comme supprimé. Si votre dépôt a changé depuis la création de votre archive, comparez avant de valider.
5. *Commit*, puis *Publish branch*.
6. Testez l'aperçu Vercel de la branche sur iPhone et ordinateur. La connexion par lien e-mail renvoie vers le domaine de production : testez la connexion par mot de passe.
7. Si tout va bien, créez une *Pull request* et fusionnez-la.

Sans GitHub Desktop : sur github.com, *Add file → Upload files*, puis glissez le contenu du dossier décompressé (les sous-dossiers compris) en choisissant une nouvelle branche.
