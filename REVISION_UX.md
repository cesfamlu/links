# Revisión y evolución del portal CESFAM

Actualizada el 11 de noviembre de 2026.
Referencia de producción: https://cesfamlu.github.io/links/
Local: http://localhost/creacion/links/ · Portal anterior: `original/`

El 11 de noviembre de 2026 la propuesta pasó de `mejorada/` a la raíz del repositorio y el portal anterior a `original/`. Las menciones a «la propuesta» y «el original» de este documento se refieren a esas dos versiones.

## Criterio de esta versión

La primera propuesta cambió la identidad del portal por una interfaz clara con verde y navegación lateral. La corrección solicitada por el usuario es conservar el sistema visual y la tecnología de producción. Esta entrega sustituyó aquella propuesta.

Se consultaron los tokens reales de `css/styles.css`, `patrones_mejoras/PATRON_IMPACTO_VISUAL_v3_ENTERPRISE.md` y `patrones_mejoras/patron_maestro_mejorado_v_2.md`. Se priorizaron consistencia institucional, legibilidad, densidad útil, movimiento controlado y validación de flujos existentes.

- **Dirección visual:** superficies originales `#0F1620`, `#16202C` y `#1C2734`, dorado `#F5B942`, IBM Plex Sans + Quantico, chaflanes y bordes discretos.
- **Contenido:** identidad institucional y navegación horizontal, buscador en la cabecera, avisos compactos y un único directorio. No se duplica el catálogo con tarjetas de destacados.
- **Interacción:** se conservan constelación Canvas 2D y capas 3D. Se añaden pausa explícita y suspensión del Canvas fuera de pantalla o en pestaña oculta.
- **Tecnología:** HTML, CSS, JavaScript y JSON; sin cambio de framework, backend o dependencias de ejecución.

## Cambios concretos

| Área | Producción | Propuesta |
| --- | --- | --- |
| Identidad | Oscuro/dorado, Quantico, chaflanes, Canvas, 3D | Misma identidad; los 88 tokens se conservan literalmente |
| RAS y CORE | Expandir accesos y elegir el principal | Principal explícito en un clic, alternativas al lado |
| Laboratorio | Accesos con distintas fechas y plataformas | Selector con todas las etiquetas originales, fechas y aviso de red interna |
| Preferidos | Sin favoritos personales | Estrella por herramienta y filtro de favoritos |
| Densidad | Tarjetas | Tarjetas o lista compacta persistente |
| Ctrl+K | La vista inicial incluye índices de subenlaces que no se renderizan como filas | Una fila real por destino; navegación mediante enlaces nativos |
| Animación | Canvas con bucle continuo | Suspensión cuando no está visible, pausa manual y límite de 30 dibujos/s |
| Test de velocidad | Widget flotante | Mismo motor original, integrado bajo demanda |
| Cupos | Visor flotante que puede cubrir el directorio | Diálogo bajo demanda, con apertura externa alternativa |
| Estado de sistemas | Texto estático «Sistemas Operativos» | Se retira esa afirmación; solo se muestran requisitos de acceso comprobables por URL |
| Datos | IDs repetidos en MIDAS e Informática Gestión y cinco descripciones de plantilla | Corregidos en `data/tools.json` (id `midas`, cinco descripciones, cuatro títulos y un espacio sobrante en una URL). El portal ya no los parcha en código |
| Catálogo defectuoso | Una entrada inválida se muestra tal cual | La entrada inválida se omite con aviso en consola; el resto carga |
| Insignias y destacados | `badge` y `highlight` del catálogo | Los mismos campos del catálogo; sin prioridades fijas en el código |
| Cabecera | Título y buscador sobre la constelación | Se suma una vista explosionada isométrica del directorio que filtra por área |
| Tarjetas | Rectángulos con borde | Biseladas, con filo que se enciende cerca del puntero y entrada en cascada |
| Modal de accesos | Lista de enlaces | Filas numeradas con atajo de teclado; el modal nace en el control que lo abrió |

La cabecera con la vista explosionada es más alta que la anterior. La primera tarjeta comienza aproximadamente en Y=664 a 1440×900 (antes, cerca de Y=470) y en Y=540 a 1366×650, donde la cabecera pasa a su versión compacta. A 1440×900 la primera fila se ve completa; a 1366×650 se ve su mitad superior. Son mediciones de esas ventanas; pueden variar con fuentes y dimensiones.

## Verificación realizada

- **12 pruebas automáticas aprobadas**: conservación de 29 herramientas y 39 enlaces, etiquetas y fechas; aislamiento de favoritos ante IDs duplicados; búsquedas sin acentos; combinación con categorías; URLs seguras; almacenamiento dañado; correspondencia exacta entre filas y destinos de la paleta; paridad de los 88 tokens y conservación del stack y el motor de velocidad.
- Sintaxis JavaScript comprobada. Apache devuelve HTTP 200.
- Favoritos probados mediante guardar, filtrar, recargar y retirar el favorito de prueba.
- La vista de lista persiste tras recargar. Se dejó la vista de tarjetas al terminar.
- La paleta muestra 39 enlaces al abrir. Buscar `ras contingencia` devuelve exactamente su destino; Flecha abajo lo enfoca y Flecha arriba devuelve el foco al buscador.
- El selector del visor conserva sus cuatro URLs y las fechas; Tab y Shift+Tab permanecen en el diálogo y Escape lo cierra.
- La pausa manual cambia el Canvas a detenido. Al desplazarse al pie se comprobó que el Canvas queda detenido por estar fuera de pantalla.
- El test carga una sola instancia de `js/speedtest-widget.js` dentro del diálogo y presenta su botón Iniciar. No se ejecutó una descarga/subida de medición durante QA.
- El menú móvil muestra los seis servicios. Cupos crea un iframe al abrir y lo retira al cerrar.
- Se verificaron 320, 390, 768 y 1440 px sin desbordamiento horizontal. A 390 px la primera tarjeta comienza aproximadamente en Y=655; se retiró texto introductorio redundante de esa vista para adelantar el directorio.
- Vista explosionada: pulsar «Clínico» deja 16 tarjetas, marca el filtro del directorio y baja hasta él; apuntar un área levanta las placas de encima. Con los efectos en pausa la pila queda estática y sigue filtrando.
- Modal de accesos: la tecla 3 activa el tercer enlace; el visor de exámenes no marca ninguna fila como principal. La paleta ya no deja un desplazamiento vacío bajo sus resultados.
- Tras estos cambios se midieron 320, 390, 768, 940, 1000, 1100, 1240 y 1440 px sin desbordamiento horizontal. A 320 px el botón «Ver cupos» desbordaba 11 px; ahora pasa a una segunda línea.
- El movimiento de las animaciones no se observó en tiempo real durante esta revisión: se comprobaron sus estados inicial y final.
- Traslado a la raíz: el portal carga 29 herramientas, los dos logos, la guía PDF y el motor del test de velocidad con rutas sin `../`. `original/` carga sus dos hojas de estilo, sus dos scripts, su logo y el catálogo con respuesta 200. Comprobado en local; el visor de cupos solo puede probarse en `cesfamlu.github.io`.
- Logo y botón de exámenes: sin desborde horizontal entre 360 y 1440 px. A 320 px se midieron 2 px de más en una ventana de prueba con barra de desplazamiento; falta confirmarlo en un teléfono.
- Los recursos de la propuesta llevan versión en la URL para evitar que una hoja de estilos anterior permanezca en caché.
- Del portal anterior solo cambió su ubicación (`original/index.html`) y una etiqueta `<base href="../">`; su CSS y su JavaScript no se tocaron.

Estas comprobaciones no certifican disponibilidad de los sistemas clínicos, accesibilidad con todos los lectores de pantalla ni rendimiento en todos los equipos. No se iniciaron sesiones ni se accedió a datos personales.

## Mantenimiento pendiente en el portal original

El ID repetido y las descripciones de plantilla se corrigieron en `data/tools.json`, que ambos portales comparten. El código original también contiene una función que valida claves administrativas en JavaScript; eso no proporciona autenticación segura. No se replica ese flujo y no se imprimen sus claves. Si se reactiva el administrador, debe protegerse en el servidor.

La valoración estética final corresponde al usuario. La propuesta puede compararse desde el enlace «Versión anterior del portal» del pie; las mejoras funcionales anteriores son verificables de forma independiente.
