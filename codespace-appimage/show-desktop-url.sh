#!/usr/bin/env bash
# Affiche l'URL directe du bureau noVNC (port 6081), pour l'ouvrir dans un
# onglet navigateur plein ecran SANS passer par l'onglet PORTS de VS Code.
# Base sur les variables fournies par GitHub Codespaces :
#   CODESPACE_NAME et GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
# (voir la doc GitHub : default-environment-variables-for-your-codespace)
set -u
PORT="${1:-6081}"

NAME="${CODESPACE_NAME:-}"
DOMAIN="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}"

if [ -n "$NAME" ] && [ -n "$DOMAIN" ]; then
  echo "URL du bureau a ouvrir dans Chrome (paysage, plein ecran) :"
  echo "https://${NAME}-${PORT}.${DOMAIN}/"
  echo
  echo "Si cette URL ne charge pas :"
  echo "  1) assure-toi que le port ${PORT} est bien ajoute une fois dans l'onglet PORTS de VS Code (Add Port),"
  echo "  2) ou lance : gh codespace ports   (choisis ce codespace, il affiche l'URL exacte)"
else
  echo "Variables Codespaces absentes (hors Codespace ?)."
  echo "Lance : gh codespace ports   pour obtenir l'URL exacte du port ${PORT}."
fi
