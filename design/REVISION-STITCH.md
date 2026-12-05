# Revisión de diseños Stitch vs spec (Notion)

Fecha: 4 dic 2026. Fuente: `design/stitch/` (15 pantallas, casi todas en desktop 1440px y móvil 360px) + `loveroots_design_system.md`.

## 1. Pantallas que hay y requisito que cubren

| Pantalla | Desktop | Móvil | Requisitos |
|---|---|---|---|
| Login (Google + aviso navegador de Instagram) | ✓ | ✓ | RF-01, RF-02 |
| Primer ingreso (carnet 8 dígitos + "¿Eres X, Grupo N?") | ✓ | ✓ | RF-04, RF-05 |
| Aviso de privacidad | ✓ | ✓ | NUEVO-08 |
| Inicio del participante (progreso, grupo, entrega PDF) | ✓ | ✓ | RF-06, RF-07, RF-09 |
| Formulario de evaluación (5 criterios 1-10, 2 comentarios 30-500, modal de confirmación) | ✓ | ✓ | RF-08, RF-09, RF-11 |
| Evaluación enviada | ✓ | ✓ | RF-11, RF-13 |
| Entrega del grupo (PDF, solo líder) | ✓ | ✓ | NUEVO-09 |
| Admin: lista de eventos (fases y avance) | ✓ | ✗ | NUEVO-01, NUEVO-04 |
| Admin: detalle de evento (búsqueda + filtro por grupo) | ✓ | ✗ | RF-16, RF-17, RF-20 |
| Admin: participantes vacío | ✓ | ✓ | NUEVO-05 |
| Admin: subir archivo (.xlsx/.csv, plantilla) | ✓ | ✓ | NUEVO-05 |
| Admin: vista previa y validación (errores por fila, grupo raro) | ✓ | ✓ | NUEVO-05, RF-05, RF-22 |
| Admin: importación exitosa | ✓ | ✓ | NUEVO-05 |
| Admin: participantes cargados (editar, cambiar grupo, marcar líder) | ✓ | ✓ | RF-21, RF-22, NUEVO-09 |
| Admin: vista por persona (autoevaluación aparte) | ✓ | ✗ | RF-18 |
| Admin: ranking por grupo + completitud + Exportar CSV | ✓ | ✗ | RF-19, RF-20, RF-23 |
| Admin: entregas de grupos (descargar todo .zip) | ✓ | ✓ | NUEVO-09 |

## 2. Lo que falta (por prioridad del hito 1, 7-18 dic)

**Hito 1 (bloquea lo que vamos a construir ya):**
1. **Crear / editar evento**: hay botón "Crear evento" pero no el formulario (nombre, fecha límite RF-24, criterios).
2. **Cambiar fase del evento** (Borrador > Registro > Evaluación > Cerrado, NUEVO-01): la pestaña "Configuración" no tiene pantalla. Falta la confirmación al pasar de fase.
3. **Errores del primer ingreso** (RF-04, RF-05): carnet que no está en la lista del evento, carnet ya vinculado a otra cuenta de Google, qué pasa con "No soy yo".
4. **Sin evento / fuera de fase** (RF-06): usuario logueado que no está en ningún evento, o evento todavía en Registro.
5. **Gestión de admins** (NUEVO-06, RF-03): el dueño agrega admins con correo y carnet. No hay pantalla.

**Hitos 2 y 3:**
6. **Aviso de últimas 24 h** (RF-25) y **fecha límite vencida** en inicio y formulario.
7. **Indicador de borrador local** (NUEVO-02): nada en el formulario dice "Borrador guardado en este dispositivo".
8. **Guía de escala** (RF-08): están las descripciones de cada criterio, pero falta qué significa 1, 5 y 10.
9. **Inicio con todo completado**: el estado "Completaste tus evaluaciones".
10. **Historial de acciones** (NUEVO-03) y **eliminar evento / participante solo dueño** (RF-21, RF-26): no aparece "Eliminar" en ningún lado.
11. **Exportación**: RF-23 pide resumen por participante + detalle de todas las evaluaciones. Solo hay un botón "Exportar CSV".
12. **Admin móvil** de detalle, ranking y vista por persona: opcional, el admin trabaja en desktop.

## 3. Detalles que no cuadran con el spec

- **Entrega del grupo** trae un toggle "Soy el líder / No soy el líder / Sin líder": es solo para mostrar estados en Stitch, no se construye.
- **"Cambiar de grupo"** siempre está activo. RF-22: se bloquea si la persona ya envió o recibió notas. Hace falta el estado deshabilitado con explicación.
- **Menú lateral admin** no es igual en todas las pantallas ("Entregas" solo aparece en Entregas, "Ranking y CSV" desaparece ahí). Unificar: Eventos, Participantes, Resultados, Ranking y CSV, Entregas, (Admins e Historial para dueño).
- **Nombres de eventos y fechas** de ejemplo mezclados (Universitario 2026 cierre 12 dic vs Enero 2027). Es data falsa, ignorar.
- **Promedio de autoevaluación** en vista por persona: correcto que esté aparte (RN-04).
- Design system menciona `components/*.html`, pero **no vienen en el export**. No hacen falta: los tokens están en el `tailwind.config` de cada pantalla.

## 4. Color y accesibilidad

Lo bueno: no hay ni un `text-white` en las 30 pantallas. El texto es siempre `#1F2937` / `#4B5563`, y los contrastes pasan AA de sobra:

| Texto | Fondo | Ratio |
|---|---|---|
| #1F2937 | #6EC6E9 (botón primario) | 7.6:1 |
| #1F2937 | #F48CA5 (error) | 6.4:1 |
| #1F2937 | #C7A9F7 (acento) | 7.3:1 |
| #4B5563 | #BDECF6 / #FFD1DC / #E5D4FF | 5.5 a 5.9:1 |

Problemas reales (WCAG 1.4.11, contraste de componentes, mínimo 3:1):
- **Bordes de inputs, textareas y pastillas de nota** usan `#E5E7EB` sobre blanco = **1.24:1**. Casi invisibles. Usar `#6B7280` (4.8:1) o mínimo `#9CA3AF` para el borde de campos interactivos. Las tarjetas sí pueden quedarse con `#E5E7EB`.
- **Pastilla de nota seleccionada** se distingue solo por el relleno `#6EC6E9` vs blanco = **1.92:1**. Agregar borde oscuro `#1F2937` de 2px o un ícono de check al seleccionado.
- **Checkboxes** (aviso de privacidad, "solo errores", "solo pendientes") se rellenan con `text-primary`/`text-accent`, y el plugin forms pinta el check en blanco: blanco sobre pastel = 1.9:1. Usar `accent-color: #1F2937` o un check oscuro.
- **Focus visible**: 10 pantallas no tienen ningún estilo `focus:` (participantes, subir archivo, importación, entrega del grupo). Definir un anillo global, por ejemplo `focus-visible:ring-2 ring-[#1F2937] ring-offset-2`.

Al llevarlo a Next.js, estos 4 arreglos van en los componentes base (Input, Textarea, ScorePill, Checkbox) y en el CSS global, una sola vez.
