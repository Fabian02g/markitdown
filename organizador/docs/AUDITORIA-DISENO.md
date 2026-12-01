# Auditoría de diseño · Mi Panel (metodología Impeccable)

> ⚠️ Corrida reducida (single-context): la revisión de diseño y la de evidencia se hicieron en el mismo contexto y sin el detector descargable de Impeccable. La evidencia medible se tomó con axe-core 4 (WCAG 2.2 A/AA), mediciones de objetivos táctiles, foco y desbordes con Playwright, y rendimiento en un celular simulado.

**Fecha:** 01/12/2026 · **Modo de superficie:** Operate (app de trabajo diario) · **Vistas:** panel, tareas, calendario editorial, plan de cliente, semana, configuración y link del cliente · computadora y celular · tema oscuro y claro · con datos realistas.

## Puntajes

### Auditoría técnica: 13/20 (Aceptable)
| # | Dimensión | Puntaje | Hallazgo principal |
|---|---|---|---|
| 1 | Accesibilidad | 2 | Controles anidados en filas de tareas (96 casos); contraste insuficiente en botones primarios y textos secundarios |
| 2 | Rendimiento | 3 | LCP 2,85 s en 4G + CPU lenta (bueno < 2,5 s); 162 KB comprimidos |
| 3 | Tema | 2 | En modo claro, el violeta de los links (2,3:1) y el rojo de "vencida" (2,3:1) casi no se leen |
| 4 | Responsive | 3 | Filtros de Tareas en el celular se cortan a una letra; círculos de completar de 22 px |
| 5 | Integridad | 3 | Sistema coherente; algunos patrones genéricos (etiquetas sobre títulos, texto en degradé, emoji como íconos) |

### Crítica de diseño (heurísticas de Nielsen): 29/40
| Heurística | Puntaje | Nota |
|---|---|---|
| Visibilidad del estado | 3 | "Guardado/sincronizado" solo se ve en la barra lateral; en el celular queda escondido |
| Lenguaje del usuario | 3 | Habla como ella (PDP, piezas, extras); pero una reunión pasada se marca "vencida" |
| Control y libertad | 4 | Deshacer, confirmar antes de descartar, deslizar para cerrar |
| Consistencia | 3 | Dos modelos paralelos (tareas y piezas) para cosas parecidas |
| Prevención de errores | 3 | Validación de links, confirmaciones; sin aviso de duplicados |
| Reconocer antes que recordar | 2 | Prioridad comunicada solo por color de una barrita; los gestos no se descubren |
| Flexibilidad y eficiencia | 4 | Captura rápida, atajos, gestos, filtros |
| Estética y minimalismo | 2 | El panel en el celular mide ~5 pantallas, con información repetida |
| Recuperación de errores | 3 | Mensajes claros en la mayoría de los casos |
| Ayuda | 2 | No hay pistas de los gestos ni explicación de tareas vs. piezas |

## Hallazgos por prioridad

### P1 · Importantes
1. **Modo claro: textos clave casi ilegibles.** Links y acentos violetas (`--accent-2` #ae8df9) dan 2,3–2,6:1 y el rojo de "vencida" (#f87171) 2,3:1. Lo vencido es justo lo que no puede pasar desapercibido. *(WCAG 1.4.3 · `colorize`/`harden`)*
2. **Botones principales con contraste justo:** blanco sobre violeta #8b5cf6 = 4,23:1 (mínimo 4,5:1). Afecta a todos los botones "Nueva tarea", "Guardar", "+ Pieza". *(WCAG 1.4.3 · `colorize`)*
3. **Panel en el celular: lo de hoy queda abajo.** Para ver "Agenda de hoy" hay que pasar el saludo, la tarjeta de instalar y 6 indicadores. El panel completo mide ~5 pantallas, con "Hoy sale", "Prioridades" y "Próximos vencimientos" repitiendo ítems de la agenda. Persona *Casey* (usuaria apurada en el celular: "no puedo ni respirar en mi trabajo"). *(`distill`/`layout`)*
4. **Tareas vs. publicaciones no se entiende.** Evidencia real: Aracely carga el contenido de Psico Marti y One Box como *tareas* y no como *piezas*, así que pierde el conteo contra el acuerdo, los extras y la aprobación del cliente. *(`clarify`/`onboard`)*
5. **Filtros de "Tabla de tareas" en el celular se cortan a una letra** ("T ⌄ C ⌄ A ⌄"): no se sabe qué filtra cada uno. *(`adapt`)*
6. **Controles dentro de controles:** cada fila de tarea/pieza es un "botón" que contiene el botón de completar. Los lectores de pantalla no lo pueden usar bien (96 casos). *(WCAG 4.1.2 · `harden`)*

### P2 · Menores
7. **Objetivos táctiles chicos:** círculo de completar 22 px (mín. 24), "✕" de los chips de avisos 12 px, casillas de 13–16 px, links "Ver agenda"/"Editar" de 16 px de alto. *(WCAG 2.5.8 · `adapt`)*
8. **Reuniones pasadas aparecen como "vencida" en rojo** (una reunión de las 09:30 a las 11 no está vencida, ya pasó). *(`clarify`)*
9. **Prioridad solo por color** (barrita lateral sin texto ni leyenda). *(WCAG 1.4.1 · `clarify`)*
10. **Campo sin etiqueta** (categorías en Configuración) y ventanas sin nombre accesible. *(WCAG 1.3.1/4.1.2 · `harden`)*
11. **Rendimiento:** la tipografía se carga desde Google Fonts y bloquea el primer dibujado; LCP 2,85 s. *(`optimize`)*
12. **Gestos invisibles:** deslizar para completar/posponer no tiene ninguna pista visual la primera vez. *(`onboard`)*

### P3 · Pulido
13. Etiquetas pequeñas sobre cada título ("TODAS TUS TAREAS", "CLIENTE FREELANCE") que no aportan información. *(`polish`)*
14. Nombre en degradé en el saludo; emoji usados como íconos en novedades y vencimientos. *(`polish`)*
15. Anillo de foco por defecto del navegador, no tomado de la paleta. *(`polish`)*

## Patrones sistémicos
- **Colores de estado pensados para fondo oscuro:** en modo claro rojo, amarillo y violeta claros no alcanzan contraste. Hace falta una variante "tinta oscura" por tema.
- **Filas clicables con acciones adentro:** el mismo patrón en tareas, piezas, semana y panel.
- **Más contenido que jerarquía en el panel:** 10 secciones con el mismo peso visual.

## Lo que funciona bien
- Sin desbordes horizontales en ninguna vista del celular; foco por teclado visible y que no se escapa de las ventanas.
- Tokens de color consistentes; modo oscuro sólido; animaciones cortas que respetan "reducir movimiento".
- Prevención de errores muy buena (deshacer, confirmar, validación) y captura rápida eficiente.
- El link del cliente es claro, liviano y sin problemas táctiles (0 controles chicos).
- Carga inicial liviana (162 KB) para todo lo que hace la app.

## Acciones recomendadas
1. **[P1] `/impeccable colorize`**: tintas por tema para acento, rojo/ámbar y botón primario (AA en claro y oscuro).
2. **[P1] `/impeccable distill`**: panel del celular "hoy primero"; unificar Agenda + Hoy sale + Prioridades; plegar espacios y calendario.
3. **[P1] `/impeccable clarify`**: guiar contenido → pieza (sugerirlo al crear una tarea de cliente); "pasó" en vez de "vencida" para reuniones; prioridad con texto.
4. **[P1] `/impeccable adapt`**: filtros del celular en un panel "Filtros"; objetivos táctiles ≥ 24 px (ideal 44).
5. **[P1] `/impeccable harden`**: separar la fila clicable de su botón de completar; etiquetas y nombres accesibles.
6. **[P2] `/impeccable onboard`**: pista de gestos la primera vez.
7. **[P2] `/impeccable optimize`**: tipografía local con precarga.
8. **[P3] `/impeccable polish`**: quitar etiquetas sobre títulos, degradé y emoji-ícono; anillo de foco con la paleta.
