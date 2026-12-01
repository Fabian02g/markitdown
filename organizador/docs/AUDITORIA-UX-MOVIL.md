# Auditoría de experiencia — versión celular

Fecha: 1 de diciembre de 2026 · Dispositivo emulado: iPhone 13 (390×664) · Cuenta con un mes cargado
(34 tareas, 22 publicaciones, notas, proyectos y acuerdos). Script reproducible: `dev/ux-movil.cjs`.

Recorrido: 10 pantallas, menú, espacio de cliente, captura rápida, nueva/editar tarea, nueva/editar
publicación, nota, búsqueda, campana, columnas, calendario y portal del cliente.

## Mediciones

| Pantalla / ventana | Largo (pantallas) | Campos con zoom en iPhone | Controles < 32 px | Texto < 12 px |
|---|---|---|---|---|
| Panel | 4,3 | 0 | 6 | 43 |
| Mi semana | 2,3 | 1 | 0 | 91 |
| Tareas | 4,9 | 1 | 0 | 46 |
| Contenido | 3,4 | 0 | 4 | 21 |
| Notas | 2,1 | 3 | 5 | 18 |
| Configuración | 4,8 | 10 | 44 | 0 |
| Nueva tarea | scroll interno 317 px | 7 de 8 | 23 | 1 |
| Editar publicación | scroll interno 1553 px (≈2,5 pantallas) | 14 de 15 | 36 | 8 |

Sin desbordes laterales ni errores de página en ninguna vista.

## Hallazgos

### P1 — afectan el uso diario
1. **Zoom al escribir en iPhone.** Los campos usan letra de 14 px; iOS agranda la pantalla al tocar
   cualquier campo de menos de 16 px y queda descuadrada. Afecta todos los formularios.
2. **Panel de avisos (campana) ilegible.** El fondo es semitransparente dentro de la barra superior,
   que ya tiene desenfoque: el texto de la página se ve encima de los avisos.
3. **Formulario de publicación demasiado largo.** ~2,5 pantallas de scroll dentro de la ventana; lo que
   se usa siempre (título, cliente, tipo, fecha) está mezclado con campos ocasionales (producción,
   entrega, copy, links, notas, extra).
4. **Mi semana: los días quedan abajo.** Primero hay 4 tarjetas de números y filtros; para ver los días
   (lo que se usa) hay que bajar casi una pantalla.

### P2 — fricción
5. **Controles chicos para el dedo (26–28 px):** chips de espacios, tipos de pieza, marcas, categorías de
   notas, colores, "Ver agenda", "Editar", "+9 más", fecha/hora de la captura rápida.
6. **Pestañas cortadas sin indicio** ("Publicac…") en Agenda y Semana, y marcas en Contenido: no se
   nota que se pueden deslizar.
7. **Panel largo y repetido.** El saludo ocupa mucho y repite los botones del "+"; "Mis prioridades"
   repite tareas que ya están en "Hoy".
8. **Gesto/botón atrás con una ventana abierta** cambia de página en vez de cerrar la ventana (Safari y
   Android; en la app instalada en iPhone no hay gesto atrás).
9. **Formulario de tarea:** 7 espacios en 3 filas empujan fecha y hora hacia abajo.

### P3 — pulido
10. Datos secundarios en 10,5–11 px (fechas, espacio, tipo): subir a 12 px en celular.
11. Avisos con emoji (📅 📣 ⏰) y textos repetidos ("Reunión: Reunión de equipo").
12. Búsqueda: títulos cortados ("Reel: as…") porque los datos comparten la línea.
13. Configuración de 4,8 pantallas: secciones plegables.

### Para verificar en el teléfono real
- Que el teclado no tape "Guardar" en las ventanas (no se puede simular).

## Lo que funciona bien
- Portal del cliente: grilla tipo Instagram, y Aprobar / Cambios / Comentar claros.
- Captura rápida: crear una tarea en 3 toques.
- Hoy sale, menú lateral, barra inferior, arrastre en Semana (corregido), sin desbordes.

## Resultado después de aplicar todo (misma cuenta y mismo recorrido)

| | Antes | Ahora |
|---|---|---|
| Campos que hacen zoom en iPhone | 7–14 por formulario | 0 |
| Controles < 32 px (pantallas) | hasta 44 (Config) | 0 |
| Texto < 12 px (pantallas) | hasta 91 (Semana) | 0 |
| Scroll del formulario de publicación (editar / nueva) | 1553 / 1024 px | 419 / 158 px |
| Mi semana (largo) | 2,3 pantallas, días abajo | 1,8 pantallas, días arriba |
| Panel (largo) | 4,3 pantallas | 3,8 pantallas |
| Configuración (largo) | 4,8 pantallas | 1,9 pantallas (secciones plegables) |
| Atrás con una ventana abierta | cambiaba de página | cierra la ventana |
| Campana de avisos | texto encimado, emojis | fondo sólido, íconos, sin textos repetidos |
| Accesibilidad (axe, 19 vistas) | 0 | 0 |

Pruebas en verde: e2e, toques, auditoría, acuerdos, novedades, tema, arrastre (dedo y mouse) y barra inferior.
Migración `0008_avisos_sin_repetir.sql` aplicada (avisos de reuniones sin "Reunión: Reunión…").
