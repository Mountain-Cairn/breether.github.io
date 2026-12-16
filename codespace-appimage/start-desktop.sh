#!/usr/bin/env bash
# Demarre le serveur VNC (ecran :1, port 5901) et noVNC (HTTPS, port 6081).
# A relancer a chaque reprise du Codespace apres un arret.
set -euo pipefail

if [ ! -f "$HOME/.vnc/passwd" ]; then
  echo "!! Mot de passe VNC absent. Lance d'abord : bash setup-desktop.sh"
  exit 1
fi

# Arrete un eventuel VNC deja actif sur :1 (sans echouer si rien ne tourne)
vncserver -kill :1 2>/dev/null || true

echo "==> Demarrage du bureau XFCE (1280x800)"
vncserver :1 -geometry 1280x800 -depth 24 -rfbauth "$HOME/.vnc/passwd"

echo "==> Demarrage de noVNC sur le port 6081"
pkill -f "websockify.*6081" 2>/dev/null || true
websockify -D --web=/usr/share/novnc/ --cert="$HOME/novnc.pem" 6081 localhost:5901

echo
echo "Bureau distant pret. Maintenant, dans VS Code :"
echo "  onglet PORTS -> Add Port -> 6081 -> laisse la visibilite sur Private"
echo "  puis clique sur l'URL du port 6081 pour ouvrir le bureau dans ton navigateur."
echo "Entre le mot de passe VNC choisi pendant l'installation."
