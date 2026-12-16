#!/usr/bin/env bash
# Installation du bureau XFCE + VNC + noVNC dans un GitHub Codespace (x86_64).
# A lancer UNE fois, dans le terminal du Codespace :
#   bash setup-desktop.sh
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

echo "==> Mise a jour des paquets"
sudo apt-get update -y

echo "==> Installation XFCE, TightVNC, noVNC, websockify, utilitaires X11"
sudo apt-get install -y \
  xfce4 xfce4-goodies \
  tightvncserver xauth dbus-x11 x11-xserver-utils xinit \
  novnc python3-websockify \
  openssl curl file

# FUSE : necessaire pour la plupart des AppImage. Le nom du paquet a change
# entre Ubuntu 22.04 (libfuse2) et 24.04 (libfuse2t64) : on essaie les deux.
echo "==> Installation de libfuse (support AppImage)"
sudo apt-get install -y libfuse2t64 || sudo apt-get install -y libfuse2 || \
  echo "!! libfuse non installe : run-appimage.sh utilisera --appimage-extract-and-run"

echo "==> Configuration du demarrage XFCE pour VNC"
mkdir -p "$HOME/.vnc"
cat > "$HOME/.vnc/xstartup" <<'EOF'
#!/bin/sh
xrdb "$HOME/.Xresources" 2>/dev/null || true
exec startxfce4
EOF
chmod +x "$HOME/.vnc/xstartup"
touch "$HOME/.Xauthority"

echo "==> Certificat auto-signe pour noVNC en HTTPS (port 6081)"
if [ ! -f "$HOME/novnc.pem" ]; then
  openssl req -x509 -nodes -newkey rsa:3072 \
    -keyout "$HOME/novnc.pem" -out "$HOME/novnc.pem" -days 3650 \
    -subj "/CN=localhost"
fi

echo "==> Mot de passe VNC"
if [ ! -f "$HOME/.vnc/passwd" ]; then
  echo "Choisis un mot de passe VNC (8 caracteres minimum, il servira a ouvrir le bureau) :"
  vncpasswd "$HOME/.vnc/passwd"
fi

echo
echo "Installation terminee. Etapes suivantes :"
echo "  1) bash start-desktop.sh"
echo "  2) Dans l'onglet PORTS de VS Code : Add Port -> 6081, visibilite Private"
echo "  3) Ouvre l'URL du port 6081 dans ton navigateur"
echo "  4) Depose ton .AppImage dans le Codespace, puis : bash run-appimage.sh ./MonApp.AppImage"
