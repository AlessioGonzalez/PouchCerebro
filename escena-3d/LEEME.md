# Escenas 3D de la web

Código fuente de las tres escenas de la página:

- `src/cerebro.js` → `docs/escena.js`: el USB que se abre, se enchufa y lleva al universo de notas.
- `src/galeria.js` y `src/galeria-materia.js` → `docs/galeria.js`: el recorrido por las cinco salas de Cerebro. `docs/inicio.js` reserva el hueco, lleva las pestañas y lo carga cuando la sección se acerca.
- `src/familia*.js` y `src/baraja-*.js` → `docs/familia*.js`: la baraja del final, común a las cuatro webs.

```bash
cd escena-3d
npm install --ignore-scripts
npm run build
```

Una sola orden de esbuild compila las tres y deja three en un único `docs/trozo-*.js` compartido. Si cambia el nombre de ese trozo, borra el anterior.

Usa [three.js](https://threejs.org) 0.188.0, con licencia MIT (`LICENCIA-three.txt`). La web sirve los archivos ya compilados, sin CDN. Con `prefers-reduced-motion`, sin WebGL o sin JavaScript, la página muestra su versión en HTML y SVG: en Cerebro, las pestañas con las capturas.
