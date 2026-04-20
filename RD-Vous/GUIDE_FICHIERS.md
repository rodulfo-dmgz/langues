# 📁 Guide de gestion des fichiers — RD-Vous

## Où déposer vos fichiers ?

### 🗄️ Supabase Storage (recommandé pour les audios)

Connectez-vous à votre projet Supabase → Storage

#### Bucket : `rdvous-audio` (PUBLIC)
Structure des dossiers à créer :
```
rdvous-audio/
├── test-positionnement/
│   ├── partie4-sarah-mark.mp3       ← Audio principal Partie 4 (dialogue Sarah & Mark)
│   └── partie1-exemple-intro.mp3    ← Audio exemple introduction
└── cours/
    ├── ac/
    │   ├── m0-s1-discrimination.mp3
    │   └── ...
    └── ad/
        └── ...
```

#### Bucket : `rdvous-uploads` (PRIVÉ)
Productions des stagiaires (enregistrements, fichiers Word, etc.)
```
rdvous-uploads/
└── {user_id}/
    ├── test-p1-document.docx
    └── test-p1-audio.webm
```

---

### 📂 Dans le projet Git (pour les fichiers statiques)

```
RD-Vous/
└── assets/
    └── audio/
        └── test/
            ├── partie4-sarah-mark.mp3    ← Copie locale de l'audio
            └── partie1-exemple.mp3
```

---

## 🔧 Comment relier un audio dans le JSON de contenu ?

Ouvrir `content/ac/m0.json` (ou le module souhaité) et modifier :

```json
"audio_cours": {
  "url": "https://iomzcbmyzjwtswrkvxqk.supabase.co/storage/v1/object/public/rdvous-audio/cours/ac/m0-s1.mp3",
  "titre": "Exercice de discrimination auditive",
  "duree": "3 min"
}
```

**Pour une vidéo YouTube :**
```json
"video": {
  "videoId": "dQw4w9WgXcQ",    ← L'ID YouTube (pas l'URL complète)
  "titre": "Introduction aux voyelles",
  "duree": "8 min"
}
```

**Pour une ressource téléchargeable :**
```json
{
  "nom": "Fiche voyelles anglaises",
  "type": "pdf",
  "url": "https://votre-url.com/fiche.pdf"
}
```
Si `url` est `null`, la ressource s'affiche comme "Bientôt disponible".

---

## 🎵 Audio du test — Partie 4 (Sarah & Mark)

Déposer votre fichier `partie4-sarah-mark.mp3` dans :
- Supabase Storage → `rdvous-audio/test-positionnement/partie4-sarah-mark.mp3`

L'URL est automatiquement construite depuis `audio_config.base_url` dans `questions.json`.

**Transcript pour référence :**
> Sarah: Mark, I just got off the phone with the Henderson account. They're threatening to cancel their contract. Mark: What happened? Sarah: Apparently there was a miscommunication about the delivery schedule. They expected the shipment last Tuesday, but it didn't arrive until Friday. Mark: That's a significant delay. Did we inform them in advance? Sarah: Unfortunately not. The logistics team didn't flag the issue until it was too late. Mark: Right. We need to handle this carefully. Sarah, I'd like you to schedule a call with Mr Henderson for this afternoon. Prepare a formal apology and a revised delivery schedule. Sarah: Understood. Should I also offer some form of compensation? Mark: Yes, I think a 10% discount on their next order would be appropriate given the circumstances. Make sure you document everything and copy me on the email.

---

## ✅ Checklist avant mise en ligne

- [ ] Créer le bucket `rdvous-audio` (public) dans Supabase Storage
- [ ] Créer le bucket `rdvous-uploads` (privé) dans Supabase Storage
- [ ] Exécuter `supabase_rdvous.sql` dans l'éditeur SQL Supabase
- [ ] Déposer `partie4-sarah-mark.mp3` dans `rdvous-audio/test-positionnement/`
- [ ] Mettre à jour l'URL dans `content/test/questions.json` → `audio_config.base_url`
- [ ] Déployer sur GitHub Pages dans `Langues/RD-Vous/`
