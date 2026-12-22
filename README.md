# Cuaderno de levantamiento

Sitio estático de documentación, sin build ni dependencias que instalar. El contenido vive en `data/` y la página lo dibuja.

## Ver en local

```sh
python -m http.server 8000
```

Después se abre `http://localhost:8000`. Con doble clic sobre `index.html` no funciona, porque el navegador bloquea la lectura de `data/`.

## Actualizar el contenido

| Archivo | Qué contiene |
|---|---|
| `data/proyecto.json` | Portada, objetivo, alcance, participantes y estado de cada sección (`listo`, `propuesta` o `pendiente`) |
| `data/modelo.json` | El ER completo, con sus grupos, módulos, tablas, campos y relaciones. De aquí salen los diagramas, las fichas y el explorador |
| `data/hallazgos.json` | Decisiones, preguntas abiertas y comparación entre fases |
| `data/procesos.json` | Lista de procesos `{ id, titulo, explicacion, archivo }`. Cada diagrama es un texto Mermaid en `diagramas/` |
| `data/prototipos.json` | Lista de pantallas `{ id, titulo, nota, versiones: [{ nombre, archivo }] }`. Cada pantalla es un HTML en `prototipos/` |
| `data/plan.json` | Cronograma, pilares con sus entregables, adicionales, correcciones y cruce con el modelo. Aquí va vacío |
| `data/alcance.json` | `version` y `secciones` `{ titulo, parrafos, puntos, porActualizar }` del documento de alcance |
| `data/tablas.json` | Lista de tablas `{ id, titulo, texto, archivo, filtros }`. Cada tabla es un CSV en `data/` |

Una sección sin datos se muestra en construcción.

## Carpetas

- `explorador/` es el mapa del ER a pantalla completa.
- `assets/css/tokens.css` tiene los colores, tamaños y sombras del sistema de diseño. El resto del CSS solo usa esos nombres.
- `assets/vendor/` guarda Mermaid (licencia MIT). La fuente Raleway usa la licencia SIL OFL 1.1.
