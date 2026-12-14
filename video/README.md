# Vídeo explicativo

`docs/Cerebro-video.mp4` (1920 × 1080, 30 fps, H.264 + AAC estéreo a 48 kHz, unos 56 s) se genera con `bash video/generar.sh` en un Mac con las herramientas de Xcode. El script compila `cerebrovideo.swift`, escribe el MP4 y el póster, y ejecuta `scripts/portada.py` para poner el reproductor en la cabecera de `docs/index.html`.

## Qué cuenta

1. Obsidian portable + Cerebro: tus notas, en un universo.
2. Se abre desde un USB exFAT en Linux (probado), Windows y macOS (preparados).
3. El universo 3D de las notas, con una partícula por nota y líneas para los enlaces.
4. Cinco de las 13 formas: Galaxia, Anillo, Espiral barrada, Esfera y Elíptica.
5. El modo Ordenador: todos los archivos de la carpeta personal, solo por nombre y carpeta.
6. El diario de ánimo y el asistente local, que no usa ninguna API.
7. Los agentes de Claude Code crean la nota en su carpeta y la enlazan desde `Inicio.md`.
8. La búsqueda de datos privados con cero coincidencias.

Las cifras salen del informe (apartado 4). Las carpetas, notas y tareas que se ven son de ejemplo, no de un vault real.

## Origen de cada recurso

| Recurso | Origen |
|---|---|
| Imagen y animación | Dibujadas por código en `cerebrovideo.swift` con Core Graphics. Sin capturas ni imágenes externas. |
| Tipografía | Fuente del sistema de macOS (San Francisco), rasterizada en los fotogramas. No se distribuye la fuente. |
| Música | Sintetizada por código en `cerebrovideo.swift`: pad, arpegio, bajo y pulso en do mayor a 96 BPM. Sin muestras. |
| Efectos | Clic, barrido, pop, campanilla y tecla, sintetizados por código a partir de ondas y ruido. Sin muestras. |
| Póster | `poster.jpg`, fotograma del propio vídeo generado por el mismo programa. |

El vídeo no lleva narración: lo explican los textos en pantalla. La música y los efectos son originales de este proyecto y se distribuyen con la licencia MIT del repositorio.

## Versión 2, con narración (`video/v2/`)

`docs/Cerebro-video-v2.mp4` (1920 × 1080, unos 80 s) y `docs/Cerebro-reel.mp4` (1080 × 1920, para Reels y TikTok) son una segunda versión con voz en off, subtítulos palabra a palabra y planos con movimiento de cámara. Se generan con `bash video/v2/generar.sh` en un Mac con las herramientas locales PouchVoice, PouchScribe, PouchCine y PouchFrames. Nada se envía a servicios en la nube.

| Paso | Herramienta | Resultado |
|---|---|---|
| Narración | PouchVoice (Qwen3-TTS) con el guion de `narracion/guion.txt` | `narracion/l1.wav` … `l14.wav` |
| Tiempos por palabra | PouchScribe (whisper.cpp) | `narracion/tr/*.json` |
| Planos con movimiento | PouchCine: paralaje 2.5D sobre las capturas reales de `docs/figuras` y un plano de IA (LTX-Video) a partir de una imagen de SDXL | `planos/*.mp4` |
| Efectos de sonido | earshot (`make_set` y `make`), en local y sin bibliotecas de terceros | `sonidos/*.wav` y `sonidos/manifest.json` |
| Música, colocación de efectos y línea de tiempo | `preparar.py`: música sintetizada por código (104 BPM, estéreo) y cada efecto en su momento | `audio/*.wav`, `linea.js` |
| Montaje y mezcla | PouchFrames (HTML a MP4) con PouchMix: `con-voz.html` (16:9) y `reel.html` (9:16) | `salida/*.mp4` |

**Voz.** La narración usa un clon de la voz del creador de la cuenta de Instagram grafito.tech, hecho a partir de un fragmento de 13 s de uno de sus reels. El autor de este repositorio declaró tener el permiso del dueño de esa voz (2026-12-13) y el permiso queda anotado en el perfil de la voz. Si reutilizas este proyecto, no reutilices esa voz: borra `video/v2/narracion/` y genera la tuya con `VOZ=<tu voz> bash video/v2/generar.sh`.

**Sonido.** Los barridos, golpes, teclas, toques y el cierre del logo son sonidos realistas hechos por earshot en el propio Mac, a partir de modelos aprendidos de grabaciones de dominio público: no son muestras de una biblioteca. `preparar.py` pone un barrido y un golpe en cada cambio de escena y remata el final con un golpe dentro de los últimos 3 s. PouchMix mezcla la voz, la música y los efectos a −14 LUFS con el pico real por debajo de −1 dBTP, y baja la música solo en la banda de la voz cuando se habla. La revisión de earshot frente a vídeos de lanzamiento profesionales da 20 de 21 métricas dentro de rango, sin problemas graves. La única fuera es la anchura estéreo, porque la voz va centrada.

**Imágenes.** Las interfaces son capturas reales del plugin (`docs/figuras`). La memoria USB del inicio es una imagen generada con SDXL y animada con LTX-Video, ambos en local. Las cifras siguen saliendo del informe (apartado 4).
