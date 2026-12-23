# Obsidian portable + Cerebro

Sistema de notas local con Obsidian que se abre desde un USB en Linux, Windows y macOS sin instalar nada, con un panel de inicio propio (**Cerebro**: universo 3D de las notas o de todos los archivos del ordenador, 13 formas de galaxia y figuras, hasta 12.000 partículas, diario y asistente local) y reglas para que los agentes de IA de Claude Code escriban y ordenen las notas solos. Todo documentado como un informe científico, para que cualquiera pueda replicarlo.

![Universo 3D de Cerebro: cada punto es una nota y las líneas son sus enlaces](docs/universo.gif)

**[Web del proyecto](https://alessiogonzalez.github.io/obsidian-portable-cerebro/)** · [informe completo](docs/informe.md) ([versión web](https://alessiogonzalez.github.io/obsidian-portable-cerebro/informe.html)) · [replicarlo desde cero](https://alessiogonzalez.github.io/obsidian-portable-cerebro/replicar.html) ([PDF](docs/Obsidian-portable-Cerebro-replicar-desde-cero.pdf)) · [vídeo narrado](docs/Cerebro-video.mp4) · [versión vertical](docs/Cerebro-reel.mp4)

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| [`docs/`](docs/) | La web del proyecto (`index.html`), el informe (`informe.md` y su versión web `informe.html`), sus figuras y los vídeos |
| [`lanzadores/`](lanzadores/) | `Obsidian.sh` (Linux), `Obsidian.command` (macOS) y `Obsidian.bat` (Windows) para usar Obsidian desde un USB exFAT |
| [`cerebro/`](cerebro/) | El plugin Cerebro: `main.js`, `styles.css` y `manifest.json`, sin dependencias ni compilación |
| [`agentes/`](agentes/) | Reglas para que Claude Code escriba en el vault con orden |
| [`scripts/`](scripts/) | `replicar.py`: genera la guía para replicarlo (`docs/replicar.html` y el PDF) desde `docs/replicar.md`. `buscar-datos-privados.sh`: comprueba que un vault no tiene correos, IP, IDs ni contraseñas antes de enseñarlo. `informe.py`: genera `docs/informe.html` desde `docs/informe.md`. `formas.py`: copia las formas del plugin en `docs/formas.js`, que usan la web y el vídeo |
| [`plantilla-vault/`](plantilla-vault/) | `Inicio.md` y una nota de privacidad para empezar |
| [`video/`](video/) | Los programas que generan los vídeos: el primero, todo por código; el narrado anterior (`video/v2/`) y el actual (`video/v3/`), una sola toma con las formas reales del plugin |

## Empezar en 3 pasos

1. Descarga Obsidian 1.15.1 desde las [versiones oficiales](https://github.com/obsidianmd/obsidian-releases/releases) y comprueba la suma SHA-256 que da el informe (apartado 2). Obsidian no se incluye en este repositorio.
2. Copia el lanzador de tu sistema junto a Obsidian en el USB, siguiendo el apartado 3.3 del informe.
3. Copia la carpeta `cerebro/` en `<tu vault>/.obsidian/plugins/cerebro/` y actívalo en Ajustes, Complementos de la comunidad.

## Estado

| Parte | Estado |
|---|---|
| Lanzador de Linux | Probado |
| Lanzadores de Windows y macOS | Preparados, sin probar en equipos reales |
| Cerebro 4.2 en Obsidian 1.15.1 (Linux) | Probado: 11 secciones sin errores |
| Universo con 12.000 partículas | Probado: 3,8 ms por fotograma |
| Modo Ordenador (todos los archivos de la carpeta personal) | Probado en Linux: 21.559 archivos en menos de 0,1 s, sin leer su contenido |
| Correo IMAP en Cerebro | Sin probar contra un servidor real |

El detalle de cada prueba está en el apartado 4 del informe.

## Capturas

| Modo Ordenador | Inicio |
|---|---|
| ![Universo en modo Ordenador](docs/figuras/obsidian-ordenador.webp) | ![Inicio de Cerebro](docs/figuras/obsidian-inicio.webp) |

![Formas nuevas: espiral barrada, elíptica, anillo, remolino y sombrero](docs/figuras/obsidian-formas.webp)

Las tareas, la leyenda de carpetas y los títulos de las pestañas están tapados a propósito.

## Licencia

Código y documentación bajo licencia [MIT](LICENSE). Obsidian es software de terceros y este proyecto no está afiliado a él.

---

## English summary

A local-first Obsidian setup that runs from a USB stick on Linux, Windows and macOS without installing anything. It includes **Cerebro**, a dependency-free Obsidian plugin with a 3D "universe" of your notes (or of every file in your home folder, up to 12,000 particles and 13 shapes), a mood journal and an offline assistant, plus rules that let Claude Code agents write and file notes consistently. The launchers work around exFAT's lack of symlinks, which Chromium needs, by running Obsidian on a temporary copy of its data folder. A privacy procedure and script keep personal data out of the vault. Everything is written up as a replicable report in Spanish: [docs/informe.md](docs/informe.md).
