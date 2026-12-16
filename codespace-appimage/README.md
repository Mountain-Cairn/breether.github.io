# Voir une AppImage depuis ton téléphone — Linux distant dans le navigateur

Le téléphone ne fait qu'afficher le bureau distant. C'est un **GitHub Codespace
(x86_64)** qui exécute réellement ton `.AppImage` ou `.flatpak` : aucune
émulation ARM→x86 sur le téléphone, rien à installer dessus.

## Ce que contient ce dossier

| Fichier | Rôle |
|---|---|
| `setup-desktop.sh` | Installe une fois XFCE + TightVNC + noVNC/websockify (+ libfuse) dans le Codespace |
| `start-desktop.sh` | Démarre le bureau VNC et noVNC (HTTPS, port **6081**) — à relancer après chaque arrêt du Codespace |
| `run-appimage.sh` | Rend ton AppImage exécutable et la lance (avec `--appimage-extract-and-run` automatique si FUSE est indisponible) |
| `show-desktop-url.sh` | Affiche l'URL directe du bureau noVNC — à ouvrir plein écran dans Chrome, sans l'interface VS Code |
| `.vscode/settings.json` | Réglages VS Code allégés pour petit écran (zoom, pas de minimap, terminal compact) |
| `.devcontainer/devcontainer.json` | Codespace prêt : image Ubuntu, port 6081 transféré automatiquement |

Scripts écrits pour ce kit, inspirés du principe de
[CloudPC](https://github.com/nslaunch/CloudPC) (XFCE + noVNC dans Codespaces) —
non copiés depuis ce dépôt.

## Les 3 gestes qui demandent ton compte (je ne peux pas les faire pour toi)

Je ne peux ni me connecter à ton GitHub, ni créer un Codespace sous ton
identité, ni téléverser ton fichier : il me faudrait tes identifiants, que tu
ne dois donner à personne — y compris à un assistant.

### 1. Créer ton Codespace depuis ce dossier

- Crée un dépôt GitHub **privé** (ou un fork) contenant *uniquement* ce dossier
  `codespace-appimage/`, puis ouvre-le sur
  [github.com/codespaces](https://github.com/codespaces) → **New codespace**.
- Choisis une machine **4 cores** si proposée. Le `.devcontainer` fourni
  transfère automatiquement le port 6081.
- Vérifie l'architecture du Codespace dans son terminal : `uname -m` doit
  afficher `x86_64`. Une AppImage ARM ne tournera pas dessus.

### 2. Installer puis démarrer le bureau (deux commandes)

Dans le terminal du Codespace, une seule fois :

```bash
bash setup-desktop.sh
```

Tu choisis un mot de passe VNC (8 caractères minimum). Puis, quand tu veux
voir le bureau (et après chaque reprise du Codespace) :

```bash
bash start-desktop.sh
```

Ouvre l'URL du port **6081** (onglet PORTS de VS Code, visibilité **Private**),
entre le mot de passe VNC, et tourne ton téléphone en paysage. Tu vois le
bureau XFCE dans Chrome.

### 3. Téléverser et lancer ton AppImage

Deux façons de déposer le fichier dans le Codespace :

- Par URL, dans le terminal : `curl -L -o MonApp.AppImage "URL_DE_TON_FICHIER"`
- Par dépôt GitHub privé puis `git pull` (le glisser-déposer tactile dans
  l'explorateur VS Code web est capricieux)

Puis lance-la :

```bash
bash run-appimage.sh ./MonApp.AppImage
```

Le script détecte l'absence de FUSE et ajoute
`--appimage-extract-and-run` automatiquement. Pour un `.flatpak` :
`sudo apt install -y flatpak`, ajoute Flathub, `flatpak install -y ./MonApp.flatpak`,
et lance avec `flatpak run <id>` (`flatpak list` affiche l'id).

## Petit écran : contourner l'interface VS Code

VS Code web est pensé pour un grand moniteur ; sur téléphone, l'installation
reste faisable, mais l'usage quotidien ne devrait **pas** passer par lui :

1. **Une seule fois** (création du Codespace, `setup-desktop.sh`, ajout du
   port 6081) : téléphone en **paysage**, `Cmd/Ctrl+B` pour masquer la barre
   latérale, et le chevron du panneau du bas pour mettre le **terminal en
   plein écran**. Les réglages de `.vscode/settings.json` (zoom réduit,
   minimap coupée) sont appliqués automatiquement.
2. **Au quotidien** : lance `bash start-desktop.sh`, puis
   `bash show-desktop-url.sh` dans le terminal. Copie l'URL affichée, ouvre-la
   dans un **onglet Chrome séparé en plein écran** : tu es directement sur le
   bureau noVNC, sans VS Code. Si l'URL reconstruite ne charge pas, l'onglet
   PORTS (une fois) ou `gh codespace ports` donne l'URL exacte.
3. Pour lancer/redémarrer une AppImage sans rouvrir VS Code, un terminal
   quelconque connecté au Codespace suffit (`gh codespace ssh` depuis un
   terminal sur ton téléphone, par exemple) : `bash run-appimage.sh ...`.

## Arrêter proprement

- Arrête le Codespace sur [github.com/codespaces](https://github.com/codespaces)
  pour ne pas brûler ton quota gratuit (il s'arrête seul après inactivité).
- Pour reprendre : rouvre le Codespace, `bash start-desktop.sh`, rouvre le
  port 6081.
- Supprime le Codespace quand tu as fini.
- Garde le port 6081 en **Private** : c'est ton bureau accessible depuis ton
  navigateur connecté à GitHub, pas un service public.
