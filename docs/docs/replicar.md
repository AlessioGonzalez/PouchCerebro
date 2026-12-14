# Replicar Obsidian portable + Cerebro desde cero

Guía para montar en un USB un sistema de notas con Obsidian que se abre en Linux, Windows y macOS sin instalar nada, con el panel Cerebro y reglas para agentes de IA · Versión 1.0 · 2026-12-14 · Licencia MIT

## Antes de empezar

Esta guía explica cómo montar Obsidian portable + Cerebro en tu propio USB, pieza a pieza. Al terminar tendrás un USB que abre tu vault en cualquier ordenador, el panel Cerebro con su universo de partículas y, si quieres, unas reglas para que los agentes de Claude Code ordenen lo que escriben. También sabrás qué hace cada archivo, cómo comprobar que funciona y cómo deshacerlo.

Hay dos caminos:

- **Camino rápido** (apartado 3): descargas el proyecto, copias tres cosas al USB y activas el plugin. Unos 30 minutos, casi todos de descargas.
- **Desde cero** (apartado 4): creas tú cada carpeta y cada lanzador, y entiendes por qué está. Los archivos cortos van completos en el apéndice, listos para copiar.

Las cifras de esta guía salen del informe técnico del proyecto: un portátil con Ryzen 3 5300U y 5,6 GiB de RAM, Debian 13, Obsidian 1.15.1. En otro equipo los tiempos cambiarán.

> Estado real: el lanzador de Linux está probado. Los de Windows y macOS están preparados, pero nadie los ha probado todavía en un equipo real. Si los pruebas, cuéntalo en GitHub: https://github.com/AlessioGonzalez/obsidian-portable-cerebro

## 1. Qué vas a construir

Tres piezas que funcionan por separado: el USB con Obsidian, el plugin Cerebro dentro del vault y, aparte, las reglas para los agentes.

```text
Obsidian portable/                     raíz del USB (exFAT)
├── LEEME.txt
├── Notas/                             tu vault: archivos Markdown
│   └── .obsidian/plugins/cerebro/     el plugin: main.js, styles.css, manifest.json
├── Linux/    Obsidian-1.15.1.AppImage + Obsidian.sh       + datos/
├── Windows/  Obsidian/ (app extraída) + Obsidian.bat      + datos/
└── Mac/      Obsidian-1.15.1.dmg      + Obsidian.command  + datos/

~/.claude/CLAUDE.md                    reglas para los agentes (en tu ordenador, opcional)
```

| Pieza | Qué hace | Dónde está en el proyecto |
|---|---|---|
| Lanzadores | Arrancan Obsidian con su configuración en `datos/`, dentro del USB | `lanzadores/` |
| Cerebro 4.2.0 | Panel con 11 secciones y el universo 3D de notas o de archivos | `cerebro/` |
| Plantilla del vault | `Inicio.md` y la nota de privacidad para empezar | `plantilla-vault/` |
| Reglas para agentes | Bloque para `CLAUDE.md`: una carpeta por tema y todo enlazado desde Inicio | `agentes/CLAUDE-notas.md` |
| Búsqueda de datos privados | Busca correos, IP, IDs y claves antes de enseñar el vault | `scripts/buscar-datos-privados.sh` |

**El problema que resuelven los lanzadores.** Obsidian es una aplicación Electron (Chromium) y guarda su configuración en la carpeta del usuario. Para no dejar rastro hay que llevar esa carpeta al USB con `--user-data-dir`. Pero exFAT, el único sistema de archivos que leen y escriben los tres sistemas sin controladores, no admite enlaces simbólicos, y Chromium crea uno llamado `SingletonLock`. Sin un truco, Obsidian se cierra al arrancar.

## 2. Requisitos

| Necesitas | Detalle |
|---|---|
| Una memoria USB | 64 GB en las pruebas. Basta con unos 1,5 GB libres: las tres versiones de Obsidian ocupan cerca de 900 MB |
| Un ordenador para prepararla | Linux, macOS o Windows. Esta guía da las órdenes de cada uno |
| Obsidian 1.15.1 | Desde la página oficial de versiones. No se incluye en el proyecto |
| `rsync` | Ya viene en macOS y en casi todos los Linux. Lo usan los lanzadores de Linux y macOS |
| 7-Zip | Solo para extraer la versión de Windows del instalador oficial |
| Claude Code | Opcional, solo para la parte de agentes |
| Node.js | Opcional, solo para las pruebas automáticas por el protocolo de depuración |

Conocimientos: abrir una terminal y pegar órdenes. No hace falta programar.

## 3. Camino rápido

### 3.1 Descarga el proyecto

Descarga el ZIP del repositorio y descomprímelo:

```text
https://github.com/AlessioGonzalez/obsidian-portable-cerebro/archive/refs/heads/main.zip
```

Dentro están `lanzadores/`, `cerebro/`, `plantilla-vault/`, `agentes/` y `scripts/`.

### 3.2 Prepara el USB

1. Formatea el USB en **exFAT** (apartado 4.1). Si ya es exFAT y tiene espacio, sáltate este paso.
2. Crea la carpeta `Obsidian portable` con las subcarpetas `Notas`, `Linux`, `Windows` y `Mac` (apartado 4.2).
3. Descarga Obsidian 1.15.1 para los sistemas que vayas a usar y comprueba sus sumas SHA-256 (apartado 4.3).
4. Copia cada lanzador de `lanzadores/` en la carpeta de su sistema, junto a Obsidian.

### 3.3 Copia el vault y activa Cerebro

1. Copia el contenido de `plantilla-vault/` (o tu vault) en `Notas/`.
2. Copia la carpeta `cerebro/` en `Notas/.obsidian/plugins/cerebro/`.
3. Abre Obsidian con el lanzador, abre `Notas` como vault y activa Cerebro en **Ajustes → Complementos de la comunidad**.

Si todo va bien, salta al apartado 5. Si algo falla, el apartado 4 explica cada pieza y el 7 los problemas más comunes.

## 4. Desde cero, pieza a pieza

### 4.1 Formatea el USB en exFAT

> Formatear borra todo lo que hay en el USB. Copia antes lo que quieras conservar y comprueba dos veces que eliges el USB y no otro disco.

La forma más segura es la herramienta gráfica de cada sistema:

- **Linux:** la aplicación Discos (GNOME Disks) → elige el USB → Formatear partición → exFAT.
- **macOS:** Utilidad de Discos → elige el USB → Borrar → Formato: ExFAT, Esquema: Registro de arranque maestro (MBR).
- **Windows:** Explorador → clic derecho en el USB → Formatear → Sistema de archivos: exFAT.

Para comprobarlo en Linux:

```bash
lsblk -f
```

Resultado esperado: la partición del USB aparece con `FSTYPE` igual a `exfat`.

### 4.2 Crea las carpetas

Con el USB montado (cambia la ruta por la tuya; en macOS será `/Volumes/<nombre del USB>`):

```bash
U="/media/usuario/USB/Obsidian portable"
mkdir -p "$U/Notas" "$U/Linux/datos" "$U/Windows/datos" "$U/Mac/datos"
```

Resultado esperado: la estructura del apartado 1, todavía sin Obsidian.

### 4.3 Descarga Obsidian y comprueba las sumas

Descarga desde la página oficial de versiones (https://github.com/obsidianmd/obsidian-releases/releases), versión 1.15.1, los archivos que necesites: `Obsidian-1.15.1.AppImage` (Linux), `Obsidian-1.15.1.exe` (Windows) y `Obsidian-1.15.1.dmg` (macOS).

Comprueba cada uno antes de usarlo:

```bash
sha256sum Obsidian-1.15.1.AppImage     # Linux
shasum -a 256 Obsidian-1.15.1.dmg      # macOS
certutil -hashfile Obsidian-1.15.1.exe SHA256    # Windows (símbolo del sistema)
```

| Archivo | SHA-256 esperado |
|---|---|
| `Obsidian-1.15.1.AppImage` | `515ff49bb263d08841069adc46002dae94562e5041fb7762b3a1dcb7be10a51a` |
| `Obsidian-1.15.1.exe` | `218c7d30acc065355ce94719dd996d5e2a2347cde3811ea5dc29380583f02b58` |
| `Obsidian-1.15.1.dmg` | `e05c7e3e2262b14c965bb246dcb74a30fc9098bd669e42957c4d9f788d04fdf4` |

Si una suma no coincide, no uses ese archivo: vuelve a descargarlo de la página oficial.

Copia el `.AppImage` en `Linux/` y el `.dmg` en `Mac/`. En Linux, hazlo ejecutable:

```bash
chmod +x "$U/Linux/Obsidian-1.15.1.AppImage"
```

### 4.4 Extrae la versión de Windows sin instalarla

El `.exe` es un instalador NSIS que lleva la aplicación dentro, en `$PLUGINSDIR/app-64.7z`. Con 7-Zip se saca sin instalar nada:

```bash
7z e Obsidian-1.15.1.exe '$PLUGINSDIR/app-64.7z' -o./tmp
7z x ./tmp/app-64.7z -o"$U/Windows/Obsidian"
```

Resultado esperado: `Windows/Obsidian/Obsidian.exe` y unos 384 MB de archivos. En Windows puedes hacer lo mismo con la interfaz de 7-Zip: abre el `.exe` como archivo y extrae `app-64.7z`, y luego extrae su contenido en `Windows\Obsidian`.

### 4.5 Lanzador de Linux

Copia `lanzadores/Obsidian.sh` en `Linux/` (código completo en A.1) y hazlo ejecutable:

```bash
chmod +x "$U/Linux/Obsidian.sh"
```

Qué hace, línea a línea:

1. Crea una carpeta temporal en el disco del ordenador, que sí admite enlaces simbólicos.
2. Copia ahí la configuración de `datos/`, sin cachés ni el candado `SingletonLock`.
3. Arranca Obsidian con `--user-data-dir` apuntando a esa copia.
4. Al cerrar Obsidian, devuelve los cambios a `datos/` del USB y borra la copia temporal.

Las exclusiones (`Cache`, `GPUCache`, `Crashpad`, `*.log`…) evitan copiar archivos que Chromium vuelve a crear solo.

### 4.6 Lanzador de macOS

Copia `lanzadores/Obsidian.command` en `Mac/` (código completo en A.2). Hace lo mismo que el de Linux y, además, monta antes el `.dmg` en solo lectura con `hdiutil attach -nobrowse -readonly`. No se copia la `.app` al USB porque contiene enlaces simbólicos que exFAT tampoco admite.

```bash
chmod +x "$U/Mac/Obsidian.command"
```

La primera vez, macOS puede bloquear el `.command` porque viene de internet. Ábrelo con clic derecho → Abrir y confirma. No desactives Gatekeeper.

### 4.7 Lanzador de Windows

Copia `lanzadores/Obsidian.bat` en `Windows/` (código completo en A.3). Windows no necesita el truco de la copia temporal: basta con apuntar `--user-data-dir` a la carpeta `datos` del USB.

### 4.8 El vault

Copia en `Notas/` tu vault o la plantilla del proyecto:

```bash
cp -R plantilla-vault/. "$U/Notas/"
```

La plantilla trae `Inicio.md`, el índice al que se enlaza cada nota, y `Privacidad del vault.md`, con los marcadores que sustituyen a los datos privados (A.5 y A.6). Organiza el vault con una carpeta por tema (`Proyectos/`, `Estudios/`, `Informes/`…) y enlaza cada nota nueva desde `Inicio.md` con `[[Nombre de nota]]`.

Si ya tienes un vault en el ordenador y quieres llevarlo al USB:

```bash
rsync -rt --delete --checksum ~/Notas/ "$U/Notas/"
```

> `--delete` borra del USB lo que no esté en el origen. Revisa bien las dos rutas antes de ejecutarlo.

### 4.9 Instala Cerebro

1. Comprueba que los archivos del plugin son los publicados:

```bash
shasum -a 256 cerebro/main.js cerebro/styles.css cerebro/manifest.json
```

| Archivo | Líneas | SHA-256 de la versión 4.2.0 |
|---|---|---|
| `main.js` | 1.701 | `ebeb7a443855304eb1143a515a4938917b9b38bbb70f47bc4a546aa1d254ad6d` |
| `styles.css` | 403 | `e9e7f252fb5f72f28ef365de68cbccc2f9700839d93d9f2ead4a77fe83934430` |
| `manifest.json` | 9 | `ba679c777529738550be0f876bc3580cbfb5b604a8de676105b2e20bda24fe1a` |

Si cambias el código, las sumas cambiarán: es normal. `main.js` y `styles.css` no se reproducen en esta guía por su tamaño; están en la carpeta `cerebro/` del proyecto.

2. Copia la carpeta en el vault:

```bash
mkdir -p "$U/Notas/.obsidian/plugins"
cp -R cerebro "$U/Notas/.obsidian/plugins/cerebro"
```

3. Abre Obsidian con el lanzador, elige **Abrir carpeta como vault** y selecciona `Notas`.
4. En **Ajustes → Complementos de la comunidad**, desactiva el modo restringido y activa **Cerebro**.
5. Abre el panel con el icono del cerebro de la barra lateral o con la paleta de comandos: **Abrir Cerebro**.

Cerebro no tiene dependencias ni hay que compilarlo. Funciona igual desde el USB porque viaja dentro del vault.

### 4.10 Las reglas para los agentes (opcional)

Claude Code lee `~/.claude/CLAUDE.md` al empezar cada sesión. Añade al final el bloque de `agentes/CLAUDE-notas.md` (A.4) y cambia `~/Notas` por la ruta de tu vault.

Las reglas dicen: una carpeta por tema, actualizar en vez de duplicar, enlazar cada nota nueva desde `Inicio.md`, nunca guardar secretos y usar marcadores en lugar de datos privados.

### 4.11 La búsqueda de datos privados

Antes de enseñar o copiar el vault, ejecuta `scripts/buscar-datos-privados.sh` (A.7). Busca correos, IPv4, UUID, contraseñas escritas y claves de servicios conocidos, en texto y en binarios. Puedes añadir tu dominio, tu usuario y tu nombre:

```bash
DOMINIO=midominio.example USUARIO=usuario NOMBRE=Nombre bash scripts/buscar-datos-privados.sh "$U/Notas"
```

Resultado esperado: ninguna línea, salvo el recordatorio final. El script no cambia nada. Si encuentra algo, sustitúyelo por los marcadores de `Privacidad del vault.md` y guarda los valores reales fuera del vault.

## 5. Primeras pruebas

1. **Abre el vault desde el USB.** Ejecuta el lanzador de tu sistema. Obsidian debe arrancar y dejarte abrir `Notas`.
2. **Abre Cerebro.** Recorre Inicio, Notas, Universo, IA y Diario.
3. **Mira el universo.** Cada punto es una nota y cada línea, un enlace. En Personalizar, cambia la forma (13 en total: cerebro, galaxia, nebulosa, espiral barrada, anillo…) y la densidad, de 3.000 a 12.000 partículas.
4. **Prueba el modo Ordenador.** En el universo, cambia el conmutador de «Vault» a «Ordenador». Recorre tu carpeta personal: un color por carpeta de primer nivel. Pasa el ratón por encima de un punto para ver el archivo. Haz clic para abrirlo en el gestor de archivos (o en Obsidian, si está dentro del vault).
5. **Escribe en el diario.** En Diario, elige el ánimo del día. Se guarda en el frontmatter de `Diario/AAAA-MM-DD.md`.
6. **Pregunta al asistente.** En IA o Preguntar, escribe una pregunta sobre tus notas. Responde sin conexión.
7. **Cierra Obsidian** y comprueba que `datos/` del USB tiene la configuración.

## 6. Comprobarlo todo

Estas son las comprobaciones del informe técnico. Si todas salen como se indica, tu réplica funciona igual que la original.

| Qué compruebas | Cómo | Resultado esperado |
|---|---|---|
| No queda rastro en el ordenador (Linux) | Tras cerrar Obsidian: `ls ~/.config/obsidian` | La carpeta no existe o está vacía. `datos/` del USB tiene la configuración |
| Las 11 secciones se dibujan | Prueba de la consola (abajo) | Ningún error en rojo en la consola |
| El modo Ordenador no guarda rutas | `grep -c "/home/" "$U/Notas/.obsidian/plugins/cerebro/data.json"` | `0` (en macOS busca `/Users/`) |
| El universo va a 60 fps | Medida del tiempo de dibujo (abajo) | Menos de 16,7 ms por fotograma con 12.000 partículas |
| Los agentes ordenan | Pide a Claude Code «documenta X» | La nota aparece en la carpeta de su tema y enlazada en `Inicio.md` |
| No hay datos privados | `buscar-datos-privados.sh` (4.11) | Ninguna coincidencia |

**Prueba de la consola.** Abre la consola de desarrollo de Obsidian con Ctrl + Mayús + I (Cmd + Opción + I en macOS) y pega:

```js
// Recarga el plugin y recorre las 11 secciones de Cerebro
await app.plugins.disablePlugin('cerebro'); await app.plugins.enablePlugin('cerebro');
await app.commands.executeCommandById('cerebro:abrir-cerebro');
const v = app.workspace.getLeavesOfType('cerebro-view')[0].view;
for (const s of ['home','notes','universe','brain','custom','connections','ai','journal','today','search','ask']) v.go(s);
v.go('universe');
```

Resultado esperado: el panel acaba en el Universo y la consola no muestra errores en rojo.

**Medir el tiempo de dibujo.** Pon la densidad en «Muy alto» (12.000), abre la pestaña Performance de las herramientas de desarrollo, graba 5 segundos con el universo girando y mira la duración media de cada fotograma. El informe midió 3,8 ms de mediana en un Ryzen 3 5300U, llamando al dibujo a mano 80 veces tras 20 de calentamiento. Con el compositor del navegador el tiempo en pantalla será algo mayor, y en tu equipo las cifras serán distintas.

**Pruebas automáticas (opcional).** Obsidian se puede arrancar con el puerto de depuración de Chromium y controlar desde Node.js por el protocolo CDP:

```bash
./Obsidian-1.15.1.AppImage --remote-debugging-port=9333
```

Después, cualquier cliente CDP puede ejecutar en la página `app://obsidian.md` el mismo código de la prueba de la consola.

## 7. Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| Obsidian se cierra nada más abrirlo desde el USB (Linux o macOS) | Chromium no puede crear `SingletonLock` en exFAT | Ábrelo siempre con el lanzador, nunca directamente |
| No puedo copiar `Obsidian.app` al USB | La `.app` contiene enlaces simbólicos | Lleva el `.dmg`: el lanzador lo monta en solo lectura |
| macOS no deja abrir `Obsidian.command` | Viene de internet y Gatekeeper lo bloquea | Clic derecho → Abrir, y confirma. No desactives Gatekeeper |
| «Permission denied» al ejecutar el lanzador | Falta el permiso de ejecución | `chmod +x` sobre el lanzador y el `.AppImage` |
| El AppImage no arranca en Linux | Falta FUSE en el sistema | Instala `libfuse2` (Debian y Ubuntu) o ejecútalo con `--appimage-extract-and-run` |
| Cerebro no aparece en Complementos | La carpeta no está en su sitio o tiene otro nombre | Debe ser exactamente `Notas/.obsidian/plugins/cerebro/` con `manifest.json` dentro |
| En modo Ordenador casi todo sale de un color | Una carpeta tiene muchísimos más archivos que el resto | Resuelto en la 4.2.0 con un peso logarítmico. Si lo ves, revisa la versión |
| El modo Ordenador se corta | Llegó a uno de sus topes: 10 niveles, 300.000 entradas o 20 s | Es normal en carpetas enormes: el pie del universo lo indica |
| El dictado por voz no funciona | `webkitSpeechRecognition` no existe en Electron | Limitación conocida: escribe la pregunta |
| Los cambios hechos fuera del USB no aparecen | El vault no se sincroniza | Copia los cambios a mano con `rsync` (4.8) |

## 8. Deshacerlo

Cada pieza se quita por separado y nada se instala en el ordenador:

- **El USB:** borra la carpeta `Obsidian portable`.
- **Cerebro:** desactívalo en Complementos de la comunidad y borra `Notas/.obsidian/plugins/cerebro/`.
- **Las reglas de los agentes:** quita el bloque de `~/.claude/CLAUDE.md`.
- **El modo Ordenador:** vuelve a «Vault». La lista de archivos solo vive en memoria y desaparece al cerrar Obsidian.

## 9. Limitaciones conocidas

- Los lanzadores de Windows y macOS y el modo Ordenador fuera de Linux no se han probado en equipos reales.
- El USB no va cifrado. Si llevas notas sensibles, cifra la unidad (por ejemplo con VeraCrypt).
- No hay sincronización: si editas el vault en otro sitio, copia los cambios de vuelta a mano.
- Con más archivos que partículas, varios archivos comparten punto y solo se abre el primero.
- El control de música solo funciona en Linux, y el correo IMAP no se ha probado contra un servidor real.

Todo el detalle, con métodos, métricas y amenazas a la validez, está en el informe técnico: https://alessiogonzalez.github.io/obsidian-portable-cerebro/informe.html

## Apéndice A. Código

Los archivos cortos del proyecto, completos y tal como están en el repositorio. Esta parte se genera sola a partir del código, así que siempre coincide con él.
