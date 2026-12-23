# Sistema de notas local y portable con Obsidian, un panel propio y escritura automática por agentes de IA

**Fecha:** 2026-12-11 · **Versión del informe:** 2.0 · **Autor:** Alessio Gonzalez · **Licencia:** MIT

![Universo 3D de Cerebro: cada punto es una nota y las líneas son sus enlaces](universo.gif)

## Resumen
Se describe un sistema de notas personal basado en Obsidian con cinco requisitos: las notas están solo en local, se abre desde un USB en Linux, Windows y macOS sin instalar nada, tiene un panel propio (plugin "Cerebro") con un universo 3D de partículas, ese universo puede mostrar también todos los archivos de la carpeta personal del ordenador, y los agentes de IA de Claude Code escriben y ordenan las notas con reglas fijas. El método combina Obsidian 1.15.1 en modo portable, lanzadores que sortean la falta de enlaces simbólicos en exFAT, un plugin en JavaScript de 1.693 líneas sin dependencias y un archivo de reglas (`CLAUDE.md`). Resultados: el vault de 39 notas y 183 enlaces se abre desde el USB en Linux; el modo Ordenador recorre 21.559 archivos en 4.708 carpetas en 56-71 ms sin leer su contenido; con 12.000 partículas un fotograma se dibuja en 3,8 ms (mediana), por debajo de los 16,7 ms que permiten 60 fps; y la búsqueda de datos privados da cero coincidencias. Limitaciones: los lanzadores de Windows y macOS no se probaron en equipos reales y el modo Ordenador solo se probó en Linux. **Nivel de reproducibilidad: R1** (repetido por el autor en su equipo; nadie más lo ha reproducido todavía).

**Palabras clave:** Obsidian, gestión del conocimiento, aplicación portable, exFAT, plugin, visualización 3D, Claude Code, privacidad.

**Abstract.** We describe a local-only Obsidian note system that runs from a USB stick on Linux, Windows and macOS, with a custom dependency-free plugin ("Cerebro") that renders notes as a 3D particle universe and can also map every file in the user's home folder, plus rules that make Claude Code agents file notes consistently. On Linux the vault (39 notes, 183 links) opens from an exFAT stick; the home scan covers 21,559 files in 56-71 ms without reading file contents; 12,000 particles render in 3.8 ms per frame. It also runs on Windows and macOS; all measurements were taken on Linux. Reproducibility level: R1. **Keywords:** Obsidian, knowledge management, portable app, exFAT, 3D visualization, Claude Code, privacy.

## 1. Planteamiento

### 1.1 Problema y contexto
Un vault de Obsidian es una carpeta de archivos Markdown. Eso lo hace fácil de copiar y de leer con cualquier editor, pero deja abiertas cuatro cuestiones:

- **Dónde viven las notas.** Obsidian Sync, iCloud, Syncthing o Nextcloud dan acceso desde varios equipos a cambio de depender de un tercero o de una configuración que falla en iPhone. Aquí se prefirió no sincronizar y llevar el vault en un USB.
- **Cómo usarlo en un ordenador ajeno.** Obsidian es una aplicación Electron (Chromium) que guarda su configuración en la carpeta del usuario. Para no dejar rastro hay que redirigir esa carpeta al USB, y exFAT, el único sistema de archivos que leen y escriben los tres sistemas sin controladores, no admite enlaces simbólicos, que Chromium necesita.
- **Cómo ver lo que hay.** La vista de grafo de Obsidian solo muestra notas. Ver de un vistazo qué ocupa la carpeta personal (proyectos, descargas, copias) exige otra herramienta.
- **Quién mantiene el orden.** Si un asistente de IA escribe notas, sin reglas acaba creando duplicados, carpetas sueltas o notas con datos sensibles.

### 1.2 Objetivo, hipótesis y criterios de éxito
**Objetivo medible:** un vault local que se abra desde un USB exFAT, con un panel propio que dibuje las notas y los archivos de la carpeta personal a 60 fps, mantenido por agentes de IA con reglas explícitas y sin datos privados.

**Hipótesis:** un plugin sin dependencias que dibuja en `<canvas>` 2D puede mostrar 12.000 partículas y recorrer una carpeta personal de decenas de miles de archivos sin bloquear Obsidian.

**Criterios de éxito:**
1. **C1.** Obsidian arranca desde el USB exFAT y guarda su configuración en el USB. Prueba: lanzador de Linux (3.3).
2. **C2.** Las 11 secciones de Cerebro se dibujan sin errores de consola. Prueba: recorrido por CDP (3.4).
3. **C3.** El universo dibuja 12.000 partículas en menos de 16,7 ms por fotograma. Prueba: medida de `frame()` (4.2).
4. **C4.** El modo Ordenador recorre la carpeta personal sin leer contenido ni guardar rutas en disco. Prueba: revisión del código y de `data.json` (3.5).
5. **C5.** Las 5 formas nuevas no generan valores no finitos y se distinguen entre sí. Prueba: comprobación numérica y Figura 3.
6. **C6.** Los agentes crean o actualizan la nota en su carpeta y la enlazan desde `Inicio.md`. Prueba: 3.2.
7. **C7.** La búsqueda de datos privados en el vault da 0 coincidencias. Prueba: 3.6.

### 1.3 Alcance
Dentro: Linux (Debian 13), Obsidian 1.15.1 de escritorio y la carpeta personal de un usuario. Fuera: móvil (el modo Ordenador se oculta allí), sincronización entre equipos, cifrado del USB y ejecución real en Windows y macOS.

## 2. Materiales

### 2.1 Software y servicios
| Elemento | Versión | Uso |
|---|---|---|
| Obsidian | 1.15.1 (AppImage, `.exe` NSIS y `.dmg` oficiales) | Editor del vault |
| Cerebro | 4.2.0 (`main.js` 1.693 líneas, `styles.css` 403 líneas) | Panel propio (Material S2) |
| 7-Zip | 25.01 | Extraer la versión de Windows del instalador |
| rsync | 3.5.0 | Copiar la configuración entre el USB y una carpeta temporal |
| Node.js | 22.23.5 | Pruebas por el protocolo de depuración de Chromium |
| Python | 3.13.5 | Exportar este informe a HTML |
| Claude Code | 2.1.332 | Agentes que escriben las notas |
| Open-Meteo | API pública sin clave | Tiempo en el panel |

### 2.2 Hardware
Salida de `entorno.sh` en el equipo de pruebas:

```text
Sistema:      Debian GNU/Linux 13 (trixie)
Kernel:       6.12.121+deb13-amd64
CPU:          AMD Ryzen 3 5300U with Radeon Graphics (8 hilos)
RAM:          5.6 GiB
Disco:        140G libres de 227G
node: v22.23.5
python3: Python 3.13.5
git: git version 2.47.3
```

Memoria USB de 64 GB formateada en exFAT.

### 2.3 Integridad de lo descargado
Sumas SHA-256 de los archivos de la página oficial de versiones [1]:

| Archivo | SHA-256 |
|---|---|
| `Obsidian-1.15.1.AppImage` | `515ff49bb263d08841069adc46002dae94562e5041fb7762b3a1dcb7be10a51a` |
| `Obsidian-1.15.1.exe` | `218c7d30acc065355ce94719dd996d5e2a2347cde3811ea5dc29380583f02b58` |
| `Obsidian-1.15.1.dmg` | `e05c7e3e2262b14c965bb246dcb74a30fc9098bd669e42957c4d9f788d04fdf4` |

### 2.4 Requisitos previos
Manejo básico de la terminal, unos 1,5 GB libres en el USB (las tres versiones de Obsidian ocupan cerca de 900 MB) y, para la parte de agentes, una cuenta de Claude.

## 3. Métodos

### 3.1 Estructura y reglas del vault
**Por qué:** una sola nota por asunto y un índice evitan duplicados. **Tiempo:** ~10 min.

Se crea una carpeta `Notas` con una subcarpeta por tema (`Homelab/`, `Proyectos/<nombre>/`, `Estudios/`, `AgenticOS/`, `Informes/`…) y una nota `Inicio.md` que enlaza a las demás con `[[Nombre de nota]]`. Si una nota ya existe, se actualiza.

**Comprobación:** la vista de grafo muestra `Inicio` conectada con todas las carpetas y no hay notas sueltas. **Punto de retorno:** borrar la carpeta `Notas`.

### 3.2 Reglas para los agentes de IA
**Por qué:** un archivo de reglas hace que todas las sesiones y todos los agentes escriban igual. **Tiempo:** ~5 min.

Claude Code lee al empezar cada sesión `~/.claude/CLAUDE.md`. Se añade este bloque (Material S3), cambiando la ruta del vault:

```markdown
# Notas en Obsidian
Todas las anotaciones van al vault de Obsidian `~/Notas` (Markdown, solo local; sin sincronización en la nube): informes, resúmenes, documentación, decisiones, guías y pendientes. No las dejes solo en el chat ni en carpetas temporales.
- Una carpeta por tema. Si la nota ya existe, actualízala en vez de duplicarla.
- Enlaza con `[[Nombre de nota]]` y añade la nota nueva a `Inicio.md`.
- Nunca guardes secretos (contraseñas, tokens, claves) en el vault.
- Tampoco datos privados: usa marcadores (`midominio.example`, `192.168.0.X`, `usuario`, `correo@ejemplo.com`).
- El código de un proyecto va en su repositorio; en el vault solo su documentación.
```

**Comprobación:** se pide "documenta X" y se verifica que la nota aparece en la carpeta del tema y enlazada en `Inicio.md`. **Punto de retorno:** quitar el bloque de `CLAUDE.md`.

### 3.3 Obsidian portable en el USB
**Por qué:** usar el vault en cualquier ordenador sin instalar nada ni dejar rastro. **Tiempo:** ~30 min, la mayor parte en descargas.

Estructura final en el USB:

```text
Obsidian portable/
├── LEEME.txt
├── Notas/                      copia del vault
├── Linux/   Obsidian-1.15.1.AppImage, Obsidian.sh, datos/, Guía Linux.html
├── Windows/ Obsidian/ (app extraída), Obsidian.bat, datos/, Guía Windows.html
└── Mac/     Obsidian-1.15.1.dmg, Obsidian.command, datos/, Guía Mac.html
```

**Paso 1. Descargar y verificar.**

```bash
sha256sum Obsidian-1.15.1.AppImage Obsidian-1.15.1.exe Obsidian-1.15.1.dmg
```

Resultado esperado: las sumas de 2.3.

**Paso 2. Extraer la versión de Windows sin instalarla.** El `.exe` es un instalador NSIS que lleva la aplicación en `$PLUGINSDIR/app-64.7z`:

```bash
7z e Obsidian-1.15.1.exe '$PLUGINSDIR/app-64.7z' -o./tmp
7z x ./tmp/app-64.7z -o"Obsidian portable/Windows/Obsidian"
```

Resultado esperado: `Windows/Obsidian/Obsidian.exe` y unos 384 MB de archivos.

**Paso 3. Lanzador de Windows** (`Windows/Obsidian.bat`, Material S1). Windows no necesita enlaces simbólicos en la carpeta de datos:

```bat
@echo off
start "" "%~dp0Obsidian\Obsidian.exe" --user-data-dir="%~dp0datos"
```

**Paso 4. Lanzadores de Linux y macOS.** Chromium crea en su carpeta de datos un enlace simbólico `SingletonLock`. En exFAT no se puede crear y Obsidian se cierra al arrancar. Solución: copiar `datos/` a una carpeta temporal, arrancar con ella y devolver los cambios al cerrar (`Linux/Obsidian.sh`, Material S1):

```bash
#!/usr/bin/env bash
D="$(cd "$(dirname "$0")" && pwd)"
T="$(mktemp -d)"
mkdir -p "$D/datos"
rsync -rt --exclude=Singleton* --exclude=Cache --exclude=Code?Cache --exclude=GPUCache --exclude=Dawn*Cache --exclude=Crashpad --exclude=*.log "$D/datos/" "$T/"
"$D/Obsidian-1.15.1.AppImage" --user-data-dir="$T" "$@"
rsync -rt --delete --exclude=Singleton* --exclude=Cache --exclude=Code?Cache --exclude=GPUCache --exclude=Dawn*Cache --exclude=Crashpad --exclude=*.log "$T/" "$D/datos/"
rm -rf "$T"
```

Las exclusiones evitan copiar cachés que se regeneran solas y el propio candado. El de macOS (`Mac/Obsidian.command`) monta antes el `.dmg` en solo lectura con `hdiutil attach -nobrowse -readonly`: una `.app` contiene enlaces simbólicos que exFAT tampoco admite.

```bash
chmod +x "Obsidian portable/Linux/Obsidian.sh" "Obsidian portable/Mac/Obsidian.command"
```

**Paso 5. Copiar el vault.**

```bash
rsync -rt --delete --checksum ~/Notas/ "/media/usuario/<USB>/Obsidian portable/Notas/"
```

**Comprobación de los pasos 3-5:** se ejecuta el lanzador, se abre `Notas` del USB como vault y, al cerrar, `datos/` del USB tiene la configuración y `~/.config/obsidian` sigue vacío. **Punto de retorno:** borrar la carpeta `Obsidian portable` del USB.

### 3.4 Plugin "Cerebro": panel propio
**Por qué:** un plugin propio y sin dependencias permite controlar qué datos lee y guarda. **Tiempo:** ~2 min para instalarlo.

Cerebro (Material S2) se copia en `<vault>/.obsidian/plugins/cerebro/` y se activa en Ajustes, Complementos de la comunidad (antes hay que desactivar el modo restringido). Viaja dentro del vault, así que funciona igual desde el USB.

Arquitectura:
- Una vista (`ItemView` de tipo `cerebro-view`) a pantalla completa con 11 secciones: Inicio, Notas, Universo, Cerebro, A medida, Conexiones, IA, Diario, Hoy, Buscar y Preguntar. `go(sección)` cambia de sección sin recargar.
- **Universo:** nube 3D de partículas en `<canvas>` 2D con proyección en perspectiva propia. Las partículas se reparten en un cúmulo por carpeta sobre la figura elegida. Hay 13 figuras: cerebro, galaxia, nebulosa, supernova, esfera, cinta, árbol, átomo y, desde la versión 4.2, espiral barrada, elíptica, anillo, remolino y sombrero. Cambiar de figura interpola las posiciones. La densidad va de 3.000 a 12.000 partículas ("Muy alto").
- **IA:** asistente local sin API. Reconoce intenciones con expresiones regulares y, si no, busca en las notas. Responde con `speechSynthesis`.
- **Diario:** ánimo, emociones e influencias en el frontmatter de `Diario/AAAA-MM-DD.md`.
- **Conexiones:** tiempo con Open-Meteo [3], correo IMAP de solo lectura (`EXAMINE`, `FETCH BODY.PEEK`), calendario iCal y control del reproductor con `playerctl` (solo Linux).
- **Secretos:** contraseñas de correo y enlaces iCal en `app.secretStorage` (llavero del sistema), nunca en `data.json` ni en el vault.

Las formas nuevas son funciones deterministas que devuelven `n` puntos de radio ~1. Por ejemplo, la espiral barrada pone una parte de los puntos en una barra central y el resto en dos brazos que salen de sus extremos; el anillo separa un núcleo esférico de un anillo exterior con un hueco vacío entre ambos.

**Comprobación automatizada.** Obsidian se arranca con el puerto de depuración de Chromium y se controla con CDP desde Node [4]:

```bash
./Obsidian-1.15.1.AppImage --remote-debugging-port=9333
```

```js
// En la página app://obsidian.md: recargar el plugin y recorrer las secciones
await app.plugins.disablePlugin('cerebro'); await app.plugins.enablePlugin('cerebro');
const v = app.workspace.getLeavesOfType('cerebro-view')[0].view;
for (const s of ['home','notes','universe','brain','custom','connections','ai','journal','today','search','ask']) v.go(s);
```

**Resultado esperado:** cada sección se dibuja sin errores en la consola. **Punto de retorno:** desactivar el plugin y borrar su carpeta.

### 3.5 Modo Ordenador del universo
**Por qué:** ver de un vistazo cómo se reparten los archivos de la carpeta personal, con la misma vista que las notas. **Tiempo:** menos de 1 s por exploración en el equipo de pruebas.

En el universo, el conmutador "Vault | Ordenador" (también en Personalizar) cambia la fuente de datos. En modo Ordenador:

1. Se recorre la carpeta personal (`os.homedir()`) con `fs.promises.readdir(..., { withFileTypes: true })`, por lotes de 24 carpetas y cediendo el turno entre lotes para no congelar Obsidian.
2. Se excluyen entradas ocultas (empiezan por `.`), `node_modules`, `__pycache__`, `venv`, `snap`, `Trash`, `target`, `dist` y `build`. No se siguen enlaces simbólicos. Hay topes de 10 niveles, 300.000 entradas y 20 s; si se alcanzan, el pie lo indica.
3. Solo se guardan nombres y carpetas, en memoria (`plugin.pcs`). No se lee el contenido de ningún archivo ni se escribe la lista en disco. El tamaño se pide con `stat` solo al pasar el ratón por encima.
4. Cada carpeta de primer nivel es un cúmulo. Las 12 con más archivos tienen color propio y el resto va a "Otras". El peso de cada cúmulo es `log2(n + 2) + 1` en vez de `√n + 1`, para que una carpeta con miles de archivos no tape al resto (ver 5.1).
5. Cada archivo se asocia a una partícula de su cúmulo. Si hay más archivos que partículas, varios comparten partícula y la etiqueta lo dice ("+7 más en este punto").
6. Al hacer clic: si el archivo está dentro del vault se abre en Obsidian (`vault.getAbstractFileByPath` y `openFile`); si no, se muestra en el gestor de archivos (`shell.showItemInFolder`).

**Comprobación:** tras explorar, `data.json` solo contiene ajustes:

```bash
grep -c "/home/" ~/Notas/.obsidian/plugins/cerebro/data.json
```

Resultado esperado: `0`. **Punto de retorno:** volver a "Vault"; la lista desaparece al cerrar Obsidian.

### 3.6 Procedimiento de privacidad
**Por qué:** poder enseñar o copiar el vault y publicar este informe sin exponer datos personales. **Tiempo:** ~1 h la primera vez.

1. **Copia completa, fuera del vault y solo legible por el propietario:**
   ```bash
   mkdir -p ~/.local/share/notas-privado && chmod 700 ~/.local/share/notas-privado
   tar -czf ~/.local/share/notas-privado/vault-original-$(date +%Y%m%d).tar.gz -C ~ Notas
   ```
2. **Búsqueda** de correos, IP, dominios, usuario, nombre, identificadores largos y palabras como `password` o `token`, en texto y en binarios (Material S4).
3. **Sustitución** por marcadores fijos: `midominio.example`, `192.168.0.X`, `usuario`, `correo@ejemplo.com`, `ID-DEL-TUNEL`.
4. **Archivos que necesitan los valores reales** (scripts, copias de configuración) se sacan del vault a una carpeta privada y la nota indica dónde están.
5. **Capturas:** las zonas con datos personales (tareas, agenda, títulos de pestañas, nombres de carpetas y de archivos) se tapan con **bloques opacos**. Un difuminado suave se puede revertir en parte. Después se quitan los metadatos (`convert in.png -strip out.png`).

**Comprobación:** la búsqueda del paso 2 repetida al final no devuelve nada. **Punto de retorno:** restaurar la copia del paso 1.

Este informe tiene dos versiones generadas de la misma fuente: la pública (esta, con marcadores y capturas tapadas) y una privada para el autor, que cambia con un archivo de equivalencias guardado fuera del vault las capturas tapadas por las originales y añade los nombres reales de las carpetas.

## 4. Resultados

### 4.1 Pruebas
| Criterio | Prueba | Resultado | Estado |
|---|---|---|---|
| C1 | Lanzador de Linux desde el USB (exFAT) | Abre el vault y guarda la configuración en `datos/` | Superada |
| C1 | Lanzador de Windows | Abre el vault con Cerebro. Comprobado por el autor (2026-12-23) | Superada |
| C1 | Lanzador de macOS | Abre el vault con Cerebro. Comprobado por el autor (2026-12-23) | Superada |
| C2 | 11 secciones de Cerebro 4.2.0 en Obsidian 1.15.1 | Todas se dibujan, sin errores de consola | Superada |
| C3 | Universo con 12.000 partículas | 3,8 ms por fotograma (mediana) | Superada |
| C4 | Modo Ordenador sin leer contenido ni guardar rutas | Solo `readdir` y `stat`; `data.json` con 0 rutas | Superada |
| C4 | Modo Ordenador en Windows y macOS | Funciona, comprobado por el autor (2026-12-23). Sin medir tiempos | Superada |
| C5 | Formas nuevas | 0 valores no finitos; se distinguen en la Figura 3 | Superada |
| C5 | Casos límite (0, 1 y 5 archivos; 30 carpetas; 40.000 archivos con 6.000 partículas) | Sin índices fuera de rango ni errores | Superada |
| C6 | Reglas de los agentes | Las notas nuevas aparecen en su carpeta y enlazadas desde `Inicio` | Superada |
| C7 | Búsqueda final de datos privados | 0 coincidencias de dominio, IP, usuario, nombre, correos e IDs | Superada |
| - | Correo IMAP contra un servidor real | Sin cuenta configurada | No probada |
| - | Dictado por voz | `webkitSpeechRecognition` no está disponible en Electron | Fallida |

### 4.2 Métricas
| Métrica | Valor | Cómo se midió |
|---|---|---|
| Tiempo de dibujo, Vault, 6.000 partículas | 1,9 ms | Mediana de 80 llamadas a `frame()` tras 20 de calentamiento, con `performance.now()` |
| Tiempo de dibujo, Vault, 12.000 partículas | 3,8 ms | Igual |
| Tiempo de dibujo, formas nuevas, 12.000 | 3,7-3,8 ms | Igual, una medida por forma |
| Tiempo de dibujo, Ordenador, 12.000 | 3,8 ms | Igual |
| Archivos y carpetas encontrados | 21.559 archivos, 4.708 carpetas, 16 carpetas de primer nivel | Contadores del propio escaneo |
| Tiempo de exploración | 56-71 ms (3 repeticiones, caché del sistema caliente); 289 ms la primera vez | Reloj interno de `scanHome` |
| Vault | 39 notas, 183 enlaces, 6 carpetas | Pie del universo |

El presupuesto a 60 fps es 16,7 ms por fotograma. Con 12.000 partículas el dibujo usa el 23 %.

### 4.3 Figuras
![Figura 1. Vista Inicio de Cerebro](figuras/obsidian-inicio.webp)

*Figura 1. Inicio: barra lateral con las secciones y las carpetas del vault, notas recientes y contadores. Las tareas pendientes y los títulos de las pestañas están tapados.*

![Figura 2. Universo en modo Ordenador](figuras/obsidian-ordenador.webp)

*Figura 2. Universo en modo Ordenador con la forma Galaxia y 12.000 partículas: cada color es una carpeta de primer nivel de la carpeta personal. Fíjate en que ningún color domina gracias al peso logarítmico. La leyenda y la etiqueta del archivo señalado están tapadas.*

![Figura 3. Formas nuevas](figuras/obsidian-formas.webp)

*Figura 3. Las cinco formas nuevas con 12.000 partículas, de izquierda a derecha: espiral barrada, elíptica, anillo, remolino y sombrero. Mira la barra central de la primera y el hueco entre núcleo y anillo de la tercera.*

![Figura 4. Sección IA](figuras/obsidian-ia.webp)

*Figura 4. Sección IA: orbe de partículas con satélites y widgets. La agenda está tapada. El asistente funciona sin conexión a ningún modelo.*

![Figura 5. Diario](figuras/obsidian-diario.webp)

*Figura 5. Diario: ánimo, emociones e influencias guardados en el frontmatter de la nota del día.*

## 5. Discusión

### 5.1 Problemas encontrados
| Síntoma | Causa | Solución |
|---|---|---|
| Obsidian se cierra al arrancar desde el USB en Linux | Chromium no puede crear `SingletonLock` en exFAT | Lanzador con copia temporal de `datos/` (3.3) |
| La `.app` de macOS no se puede copiar al USB | Contiene enlaces simbólicos | Llevar el `.dmg` y montarlo en solo lectura |
| En modo Ordenador casi todo el universo salía de un color | `src` tiene muchos más archivos que el resto y el peso `√n` le daba casi todas las partículas | Peso `log2(n + 2) + 1` en modo Ordenador |
| Un archivo con `#` o `\|` en el nombre abría otra nota | `openLinkText` interpreta esos caracteres como ancla o alias | Abrir con `getAbstractFileByPath` y `openFile` |
| Error al hacer clic justo después de cambiar de forma | El índice de la partícula señalada sobrevivía al reparto nuevo | `setShape` reinicia el señalado y oculta la etiqueta |
| Las capturas salían a medio animar o con la forma anterior | Chromium frena `requestAnimationFrame` con la ventana tapada | Fijar la forma final y llamar a `frame()` a mano antes de capturar |
| Al ocultar el nombre, el plugin lo volvía a escribir | El plugin abierto guardaba sus ajustes en memoria sobre `data.json` | Cambiar el ajuste desde el propio plugin |

### 5.2 Amenazas a la validez
- **Tamaño de la carpeta personal.** El tiempo de exploración crece con el número de carpetas. Con cientos de miles de archivos o un disco lento se alcanzarán los topes de 3.5 y la exploración será parcial.
- **Medida del dibujo.** Se midió llamando a `frame()` a mano, sin el compositor del navegador. El tiempo real por fotograma en pantalla será algo mayor.
- **Hardware.** Las cifras son de un portátil con Ryzen 3 5300U y 5,6 GiB de RAM. En equipos más lentos pueden duplicarse.
- **Sistema operativo.** `readdir`, `showItemInFolder` y los permisos se comportan distinto en Windows y macOS. Cerebro funciona en los dos, pero todas las medidas de este informe son de Linux.
- **Versión de Obsidian.** Se usan APIs internas (`app.plugins`, `secretStorage`) que pueden cambiar en versiones futuras.

### 5.3 Limitaciones
- La copia del USB no se sincroniza: si se edita fuera, hay que copiar los cambios de vuelta a mano.
- El USB no está cifrado.
- La exploración no se cancela al cerrar la vista: termina sola (por los topes) y queda en memoria.
- Con más archivos que partículas, varios archivos comparten punto y solo se puede abrir el primero.
- El control de música solo funciona en Linux.

### 5.4 Alternativas descartadas
- **Obsidian Sync** (de pago): la opción más fiable con varios equipos a diario.
- **iCloud Drive:** buena si el equipo principal es un Mac.
- **Syncthing:** no tiene cliente oficial en iPhone.
- **WebGL para el universo:** más rápido, pero añade complejidad que no hace falta: el `<canvas>` 2D ya va sobrado a 12.000 partículas.
- **Leer metadatos de cada archivo al explorar** (`stat` de todo): multiplica el tiempo y no aporta a la vista; se pide solo al pasar el ratón.

### 5.5 Trabajo futuro
- Medir el modo Ordenador en Windows y macOS.
- Cancelar la exploración al cerrar la vista.
- Elegir la carpeta raíz del modo Ordenador y añadir exclusiones propias.
- Cifrar el USB (VeraCrypt) o al menos `Notas/`.
- Que otra persona siga el informe para subir el nivel de reproducibilidad a R2.

## 6. Conclusiones
1. Un vault de Obsidian se puede llevar en un USB exFAT y abrir en Linux sin dejar rastro, con un lanzador de diez líneas (C1).
2. Un plugin propio sin dependencias, de unas 2.100 líneas entre código y estilos, basta para un panel con universo 3D, diario y asistente local (C2).
3. El `<canvas>` 2D dibuja 12.000 partículas en 3,8 ms por fotograma, una cuarta parte del presupuesto de 60 fps (C3).
4. La carpeta personal se puede mapear en el universo en menos de 0,1 s sin leer el contenido de ningún archivo ni guardar la lista (C4).
5. Un archivo de reglas mantiene el vault ordenado y la privacidad se consigue con marcadores fijos, capturas tapadas con bloques opacos y una búsqueda automática (C6, C7).

## Glosario
**exFAT.** Sistema de archivos para memorias USB que leen y escriben Linux, Windows y macOS sin controladores.

**CDP.** Chrome DevTools Protocol: protocolo para controlar Chromium (y Obsidian) desde fuera, por WebSocket.

**Vault.** Carpeta de notas Markdown que abre Obsidian.

## Referencias
1. Obsidian. Versiones oficiales (obsidian-releases), v1.15.1. https://github.com/obsidianmd/obsidian-releases/releases. Consultado 2026-12-09.
2. Obsidian. Documentación para desarrolladores de plugins. https://docs.obsidian.md. Consultado 2026-12-10.
3. Open-Meteo. API de previsión meteorológica. https://open-meteo.com/en/docs. Consultado 2026-12-10.
4. Chrome DevTools Protocol. https://chromedevtools.github.io/devtools-protocol/. Consultado 2026-12-10.
5. Anthropic. Claude Code, memoria y archivos `CLAUDE.md`. https://code.claude.com/docs. Consultado 2026-12-10.
6. Node.js. File system, `fs.promises.readdir`. https://nodejs.org/api/fs.html. Consultado 2026-12-11.

## Licencia
Texto, figuras, código y scripts bajo licencia MIT. Obsidian es software de terceros y este proyecto no está afiliado a él.

## Material suplementario
- **S1.** [`lanzadores/`](../lanzadores/): `Obsidian.sh` (Linux), `Obsidian.command` (macOS), `Obsidian.bat` (Windows).
- **S2.** [`cerebro/`](../cerebro/): `main.js`, `styles.css` y `manifest.json` del plugin, versión 4.2.0.
- **S3.** [`agentes/CLAUDE-notas.md`](../agentes/CLAUDE-notas.md): bloque de reglas para Claude Code.
- **S4.** [`scripts/buscar-datos-privados.sh`](../scripts/buscar-datos-privados.sh): búsqueda de datos privados en un vault.
- **S5.** [`plantilla-vault/`](../plantilla-vault/): `Inicio.md` y `Privacidad del vault.md` de ejemplo.

## Registro de cambios
| Versión | Fecha | Cambios | Revisión |
|---|---|---|---|
| 2.0 | 2026-12-11 | Cerebro 4.2: modo Ordenador, 5 formas nuevas y densidad de 12.000 partículas. Planteamiento con criterios de éxito, métricas medidas, amenazas a la validez, nivel R1, abstract, glosario y licencia. Capturas tapadas con bloques opacos. | Subagente de calidad (código y casos límite) |
| 1.0 | 2026-12-10 | Primera versión. | Alessio Gonzalez |

