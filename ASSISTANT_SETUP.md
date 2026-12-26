# Assistant vocal SmartCouture

## Configuration OpenAI requise

Dans Vercel, ouvrir le projet SmartCouture → **Settings → Environment Variables** et ajouter :

- **Name** : `OPENAI_API_KEY`
- **Value** : une clé API OpenAI créée par le propriétaire du compte OpenAI
- **Environment** : `Production` (et `Preview` si les previews doivent aussi utiliser l’assistant)

Choisir **Sensitive** si Vercel propose cette option. Enregistrer puis redéployer. La clé est lue uniquement par `/api/assistant`; elle n’est ni incluse dans les fichiers publics ni renvoyée au navigateur. Ne pas utiliser une clé Supabase `service_role`.

Le compte OpenAI doit avoir accès à l’API et une facturation/limite d’usage configurée. L’endpoint exige une session Supabase valide et limite les demandes à 1 200 caractères. Il envoie le texte à l’API OpenAI Responses avec `store: false`; la réponse ne peut pas lire les clients, les commandes ou d’autres données privées. Le texte soumis est transmis à OpenAI; ne saisissez pas de données personnelles de clients. Configurez également un plafond de dépense dans OpenAI pour maîtriser le coût de l’API.

## Reconnaissance vocale

La transcription utilise `SpeechRecognition` ou `webkitSpeechRecognition` fourni par le navigateur, en français (`fr-FR`). Le navigateur/service de reconnaissance peut nécessiter Internet et ne prend pas en charge tous les navigateurs (notamment certaines versions de Firefox et certains navigateurs mobiles). Si cette API est absente ou si la permission est refusée, SmartCouture affiche l’erreur et permet toujours la saisie manuelle dans le panneau de l’assistant.

Après transcription, le texte est affiché et modifiable avant l’envoi explicite. Le bouton microphone ou **Arrêter l’écoute** termine la reconnaissance.

## Mise à jour : modèle et transcription de secours

- **Modèle de l'assistant** : `gpt-6-luna` par défaut (`gpt-4.1-mini` est retiré de l'API OpenAI le 14 janvier 2027). La variable facultative `OPENAI_ASSISTANT_MODEL` permet d'en choisir un autre.
- **Transcription de secours** : quand le navigateur ne propose pas la reconnaissance vocale (ou la bloque), SmartCouture enregistre 60 secondes au maximum après consentement, puis appelle `/api/transcribe`. La route exige une session Supabase valide, limite l'audio à 4 Mo et utilise `OPENAI_API_KEY` uniquement côté serveur.
- **Modèle de transcription** : `gpt-transcribe` par défaut, modifiable avec `OPENAI_TRANSCRIBE_MODEL`.
- **Coût** : chaque transcription et chaque demande est facturée par OpenAI. Aucune limite par utilisateur n'est codée : définissez un plafond de dépense dans OpenAI.
