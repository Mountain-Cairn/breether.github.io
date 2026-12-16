#!/usr/bin/env bash
# Lance un .AppImage x86_64 dans le Codespace.
# Usage :
#   bash run-appimage.sh ./MonApp.AppImage
#   bash run-appimage.sh            (prend le premier .AppImage trouve dans ~ et dans le dossier courant)
set -euo pipefail

APP="${1:-}"
if [ -n "$APP" ]; then
  shift  # les arguments restants seront transmis a l'application
fi
if [ -z "$APP" ]; then
  APP="$(find "$HOME" . -maxdepth 2 -type f \( -iname '*.AppImage' -o -iname '*.appimage' \) 2>/dev/null | head -n 1 || true)"
fi
if [ -z "$APP" ] || [ ! -f "$APP" ]; then
  echo "Usage : bash run-appimage.sh ./MonApp.AppImage"
  echo "Aucun fichier .AppImage trouve. Televerse-en un dans le Codespace d'abord."
  exit 1
fi

ARCH="$(uname -m)"
echo "Architecture de la machine : $ARCH"
if [ "$ARCH" != "x86_64" ]; then
  echo "!! Les AppImage x86_64 ne tourneront pas sur cette architecture ($ARCH)."
  echo "   Il faut une AppImage $ARCH, ou un Codespace x86_64."
fi

FILETYPE="$(file -b "$APP" || true)"
echo "Fichier : $APP"
echo "Type    : $FILETYPE"

chmod +x "$APP"

# Sans /dev/fuse accessible (cas frequent en conteneur), FUSE echoue et il faut
# extraire l'AppImage a la volee avec --appimage-extract-and-run.
if [ -r /dev/fuse ] && [ -w /dev/fuse ]; then
  echo "==> Lancement normal (FUSE disponible)"
  exec "$APP" "$@"
else
  echo "==> /dev/fuse inaccessible : lancement avec --appimage-extract-and-run"
  exec "$APP" --appimage-extract-and-run "$@"
fi
