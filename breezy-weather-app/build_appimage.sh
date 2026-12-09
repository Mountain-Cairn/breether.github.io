#!/bin/sh
set -e

HERE="$(cd "$(dirname "$0")" && pwd)"
APPDIR="${HERE}/AppDir"

# Copier le code source dans l'AppDir
mkdir -p "${APPDIR}/usr/lib/breezy-weather"
cp -r "${HERE}/breezy_weather_app" "${APPDIR}/usr/lib/"
cp "${HERE}/breezy_weather_app/main.py" "${APPDIR}/usr/lib/breezy-weather/main.py"

# Rendre les scripts exécutables
chmod +x "${APPDIR}/AppRun"
chmod +x "${APPDIR}/usr/bin/breezy-weather"

# Vérifier appimagetool
if command -v appimagetool >/dev/null 2>&1; then
    appimagetool "${APPDIR}" "${HERE}/BreezyWeather-x86_64.AppImage"
    echo "AppImage créée : ${HERE}/BreezyWeather-x86_64.AppImage"
else
    echo "appimagetool non trouvé. L'AppDir est prêt dans ${APPDIR}."
    echo "Téléchargez appimagetool depuis https://github.com/AppImage/AppImageKit/releases"
    echo "puis exécutez : appimagetool ${APPDIR} BreezyWeather-x86_64.AppImage"
fi
