# CESFAM La Unión · portal de herramientas digitales

Portal en HTML, CSS y JavaScript nativos. Es la evolución del portal anterior, que sigue disponible en `original/`. Conserva el diseño oscuro/dorado, IBM Plex Sans + Quantico, chaflanes, constelación Canvas 2D y capas 3D del portal de producción.

## Abrir

Con Apache de XAMPP activo: **http://localhost/creacion/links/**. Publicado: **https://cesfamlu.github.io/links/**

Sin instalación, compilación ni framework. Es necesario servir por HTTP para cargar `data/tools.json`. Ese catálogo, los logos, el PDF de CORE y el motor del test de velocidad se comparten con el portal anterior.

CSS y JavaScript incluyen versión en sus URLs (`?v=…` en `index.html`) para invalidar la caché al entregar cambios; hay que cambiarla en cada entrega.

## Portal anterior

El portal anterior quedó en `original/index.html` y se enlaza desde el pie como «Versión anterior del portal». Sus recursos no se movieron: siguen en `css/`, `js/` e `img/`, y una etiqueta `<base href="../">` hace que sus rutas relativas apunten a la raíz. Lee el mismo `data/tools.json`, así que no hay dos catálogos que mantener.

Para retirarlo: borrar `original/`, `js/app.js`, `js/cupos-widget.controls.js` y `css/speedtest-widget.css`, y quitar el enlace del pie. `css/styles.css` debe quedarse mientras exista la prueba de paridad de tokens, y `js/speedtest-widget.js` lo usa el portal actual.

## Qué se conserva

- Los **88 tokens originales**, extraídos literalmente de los tres bloques `:root` de `css/styles.css`. `design-tokens.css` no inventa otra paleta ni cambia sus valores. Una prueba detecta divergencias.
- Las dos familias tipográficas de producción, cargadas desde el mismo proveedor.
- Las 29 herramientas y los 39 destinos del catálogo actual, incluidos nombres y fechas de los cuatro accesos de laboratorio.
- La navegación horizontal y el lenguaje geométrico institucional.
- Constelación y profundidad 3D; el usuario puede pausarlas y se respeta movimiento reducido.
- El mismo `js/speedtest-widget.js`, cargado bajo demanda y alojado en un diálogo.

## Mejoras de uso

- Una entrada defectuosa de `tools.json` se omite con un aviso en consola; el resto del directorio sigue cargando.
- Las insignias (`badge`) y los destacados (`highlight`) se leen del catálogo. No hay títulos, descripciones ni prioridades fijadas en el código.
- RAS, CORE, SIGGES y FONASA ofrecen un destino principal explícitamente nombrado en un clic; el botón adyacente conserva todos sus accesos alternativos.
- El visor de exámenes exige escoger una plataforma y mantiene la información de fechas.
- Favoritos por navegador, compatibles con los creados en la primera propuesta.
- Vista de tarjetas o lista compacta, recordada en el navegador.
- Búsqueda del directorio con filtros combinables. `/` lleva al buscador; Ctrl/Cmd+K abre la paleta de 39 accesos.
- La paleta muestra exactamente los destinos navegables. Flechas para moverse, Enter para abrir el enlace destacado, Escape para cerrar.
- Etiquetas de red interna sin afirmar que los sistemas estén operativos.
- Cupos bajo demanda, con enlace alternativo. El iframe se retira al cerrar.
- El Canvas se detiene cuando su sección queda fuera de vista, cuando se oculta la pestaña o cuando se pausan efectos. Los dibujos se limitan a 30 por segundo.
- Vista explosionada del directorio en la cabecera: tres placas isométricas, una por área, y cada tesela es una herramienta de esa área. Los botones de la leyenda filtran el directorio y bajan hasta él; repetir el área activa vuelve a «Todas». Al apuntar un área, las placas de encima se levantan para dejarla a la vista. Las placas son decorativas para lectores de pantalla; la leyenda son botones reales. Bajo 940 px de ancho la escena se oculta, y bajo 800 px de alto la cabecera se compacta para no empujar el directorio.
- Tarjetas biseladas con superficie propia (`.card-surface`): el filo se enciende cerca del puntero, también en las vecinas, y cada área tiñe la esquina del icono. Las destacadas llevan placa dorada sólida. Entran en cascada al cargar y al cambiar de área o de vista, nunca mientras se escribe en el buscador.
- Modales: nacen en el control que los abrió y vuelven a él al cerrar, la página retrocede al 95 % detrás, y una inclinación de hasta 2,5° con una luz siguen al puntero. Todos comparten bisel, filo dorado y trama superior. La entrada, el destello y el retroceso de la página se omiten con movimiento reducido; en navegadores sin `@starting-style` el modal abre y cierra al instante.
- En el modal de accesos cada fila lleva número y ese número es su atajo de teclado (1 a 9). La primera fila se marca como principal, salvo en el visor de exámenes.
- Icono por capas (vista explosionada): contorno, lámina, placa y glifo. En las tarjetas la lámina asoma detrás de la placa y las capas se separan al apuntar; en el modal el icono reposa girado para que la separación se vea sin tocar nada, gira con el puntero y se ensambla al entrar.
- Marca de la cabecera: escudo de 33×45 px, filete dorado y nombre en dos líneas.
- «Exámenes HLU / HRB» es un botón con placa dorada en la franja de avisos, segundo en peso tras «Ver cupos». Abre el selector con los cuatro accesos y sus fechas. En teléfono queda junto a «Ver cupos», los dos del mismo ancho.
- «Ver cupos disponibles» es el único botón sólido de la barra de servicios. En teléfono, donde la barra está plegada, hay un botón «Ver cupos» siempre visible junto al acceso de exámenes.
- 3D con función: la inclinación baja de 15° a 7° (`--card-tilt` en `styles.css`), la capa más cercana es el botón de acción y no el icono, y la tarjeta se endereza al apuntar a un botón o enlace. Una luz y una sombra siguen al puntero, el botón se hunde al presionar y con teclado la tarjeta enfocada se eleva igual. La vista de lista elimina la inclinación.

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `design-tokens.css` | Valores originales, sin modificaciones |
| `styles.css` | Composición, componentes, adaptación y estados |
| `model.js` | Datos, búsqueda, validación y filas de la paleta |
| `app.js` | Directorio, favoritos, vistas, diálogos, vista explosionada e integración de widgets |
| `motion.js` | Canvas, profundidad 3D, foco de luz de la grilla y pausa del movimiento |
| `commands.js` | Paleta de acceso rápido y navegación por teclado |
| `icons.js` | Iconos vectoriales del portal y extensiones de controles |
| `REVISION_UX.md` | Criterios, comparación y verificación |

Las claves de favoritos combinan título original y URL principal, porque el gestor puede repetir IDs. Reordenar herramientas o editar descripciones conserva favoritos; cambiar título o URL principal cambia su identidad. Las preferencias locales toleran almacenamiento bloqueado o dañado.

## Comprobar

Desde la raíz del repositorio:

```sh
node --test tests/model.test.cjs tests/design.test.cjs
node --check app.js
node --check model.js
node --check motion.js
node --check commands.js
node --check icons.js
```

Los sistemas remotos conservan su autenticación y disponibilidad propias; las pruebas no inician sesión en ellos ni acceden a datos clínicos.
