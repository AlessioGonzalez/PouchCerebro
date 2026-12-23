#!/usr/bin/env bash
# Vídeo v2 de Obsidian portable + Cerebro, con narración, solo con herramientas locales:
#   PouchVoice (narración con la voz "voz-proyecto-costan", clonada con permiso; el vídeo publicado usó "grafito"),
#   PouchScribe (tiempos de cada palabra para los subtítulos),
#   PouchCine (movimientos de cámara sobre las capturas y la imagen del USB),
#   preparar.py (línea de tiempo, música y efectos sintetizados por código) y
#   PouchFrames (HTML a MP4).
# Salida: docs/Cerebro-video-v2.mp4 (16:9) y docs/Cerebro-reel.mp4 (9:16).
# El plano planos/ia-usb.mp4 se generó una vez con IA en local y se guarda hecho:
#   pouchcine animar fuentes/usb-galaxia.png "the glittering particles inside the USB stick glow brighter
#     and slowly drift upward, forming a tiny swirling galaxy of light above it" --preset dolly-in -d 4 --semilla 7
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
PY="${POUCHFRAMES_HOME:-$HOME/.local/share/pouchframes}/venv/bin/python"
VOZ="${VOZ:-voz-proyecto-costan}"
mkdir -p narracion/tr planos audio salida

# 1. Narración: una línea del guion = un audio. Se corrige la pronunciación solo para la voz.
pronunciar() {
  sed -e 's/3,8/tres coma ocho/g' -e 's/Claude Code/Clod Cóud/g' -e 's/API/a pe i/g' \
      -e 's/ IP / i pe /g' -e 's/GitHub/Git Hub/g' <<<"$1"
}
i=0
while IFS= read -r linea; do
  i=$((i + 1))
  [ -f "narracion/l$i.wav" ] || pouchvoice decir "$VOZ" "$(pronunciar "$linea")" -o "narracion/l$i.wav"
  [ -f "narracion/tr/l$i.json" ] || pouchscribe "narracion/l$i.wav" --formato json --salida narracion/tr --idioma es >/dev/null
done < narracion/guion.txt

# 2. Planos con movimiento de cámara (PouchCine). --plano: capturas de pantalla, sin paralaje.
plano() { [ -f "planos/$1.mp4" ] || pouchcine "${@:2}" -o "planos/$1.mp4"; }
plano usb-lidar        efecto fuentes/usb-galaxia.png lidar --preset dolly-in -d 4
plano usb-whip         camara fuentes/usb-galaxia.png whip-pan -d 1.6
plano universo         camara fuentes/obsidian-universo.png dolly-in -d 9 --plano
plano ordenador        camara fuentes/obsidian-ordenador.png crash-zoom-in -d 10 --plano --intensidad .45
plano diario           camara fuentes/obsidian-diario.png dolly-derecha -d 7 --plano
plano ia               camara fuentes/obsidian-ia.png dolly-in -d 7 --plano
plano inicio           camara fuentes/obsidian-inicio.png dolly-out -d 7 --plano
plano universo-final   efecto fuentes/obsidian-universo.png revelado --preset dolly-out -d 6 --plano

# 3. Línea de tiempo, subtítulos, música y efectos.
"$PY" -I preparar.py

# 4. Render.
mkdir -p salida
pouchframes render con-voz.html -o salida/cerebro-v2.mp4 --calidad final
pouchframes render reel.html -o salida/cerebro-reel.mp4 --calidad final
cp salida/cerebro-v2.mp4 ../../docs/Cerebro-video-v2.mp4
cp salida/cerebro-reel.mp4 ../../docs/Cerebro-reel.mp4
echo "Listo: docs/Cerebro-video-v2.mp4 y docs/Cerebro-reel.mp4"
