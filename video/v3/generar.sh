#!/usr/bin/env bash
# Vídeo v3 de Obsidian portable + Cerebro, solo con herramientas locales (macOS).
# Salida en docs/: Cerebro-video.mp4 (16:9), Cerebro-reel.mp4 (9:16), Cerebro-video.vtt.
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
PY="${POUCHFRAMES_HOME:-$HOME/.local/share/pouchframes}/venv/bin/python"
VOZ="${VOZ:-grafito}"
mkdir -p narracion/tr salida

# 1. Voz: una línea del guion, un audio. La pronunciación se corrige solo para la voz.
i=0
while IFS= read -r linea; do
  i=$((i + 1))
  [ -f "narracion/l$i.wav" ] || pouchvoice decir "$VOZ" "$(sed -e 's/Claude Code/Clod Cóud/g' -e 's/API/a pe i/g' <<<"$linea")" -o "narracion/l$i.wav" </dev/null
  [ -f "narracion/tr/l$i.json" ] || pouchscribe "narracion/l$i.wav" --formato json --salida narracion/tr --idioma es </dev/null
done < narracion/guion.txt

# 2. Formas del plugin, línea de tiempo, música y efectos.
python3 -I ../../scripts/formas.py
"$PY" -I preparar.py

# 3. Imagen y mezcla.
pouchframes render web.html -o salida/web.mp4 --calidad final
pouchframes render reel.html -o salida/reel.mp4 --calidad final

# 4. Copia para la web. El máster sale con unos 570 MB y en matriz BT.601 sin etiquetar:
#    se quita el grano, se pasa a BT.709 y se deja por debajo de 25 MB en dos pasadas.
publica() {
  local filtro="hqdn3d=1.5:1.5:4:4,scale=in_color_matrix=bt601:in_range=tv:out_color_matrix=bt709:out_range=tv,format=yuv420p"
  local x264=(-c:v libx264 -preset slow -b:v 2750k -maxrate 6000k -bufsize 12000k
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -passlogfile "$1.log")
  ffmpeg -v error -y -i "$1" -vf "$filtro" "${x264[@]}" -pass 1 -an -f null /dev/null
  ffmpeg -v error -y -i "$1" -vf "$filtro" "${x264[@]}" -pass 2 -c:a copy -movflags +faststart "$2"
  rm -f "$1".log*
}
publica salida/web.mp4 ../../docs/Cerebro-video.mp4
publica salida/reel.mp4 ../../docs/Cerebro-reel.mp4
