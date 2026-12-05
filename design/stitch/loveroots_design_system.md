---
name: "LoveRoots — Design System"
description: "Sistema de diseño amigable, limpio y juvenil en tonos pastel para la plataforma de evaluación 360 universitaria LoveRoots."
---

## Overview

**LoveRoots** es una plataforma de evaluación 360 entre compañeros para procesos de reclutamiento universitario. Su lenguaje visual es cercano, claro y libre de fricción: mucho espacio en blanco, tarjetas suaves sobre `#F9FAFB`, esquinas redondeadas de `16px` y una paleta pastel donde **el texto siempre es oscuro (`#1F2937`), nunca blanco**.

El tono combina **minimalismo cálido** con **claridad funcional**: cada pantalla guía al participante paso a paso sin abrumarlo, priorizando la lectura cómoda en móvil (`360px`) y un contenedor centrado de máximo `640px` en escritorio (`1440px`). Para administradores, el sistema escala a un panel ancho con barra lateral izquierda y acentos en lila pastel.

## Colors

Toda la paleta utiliza tonos pastel de alta luminosidad acompañados siempre por texto oscuro (`#1F2937` para texto principal y `#4B5563` para metadatos secundarios), garantizando un contraste accesible WCAG AA sin recurrir jamás a texto blanco sobre botones o insignias.

- **Primario (`primary` / `primary-container`):** Azul cielo `#6EC6E9` para acciones principales y `#BDECF6` para fondos suaves o estados activos.
- **Éxito (`success` / `success-container`):** Verde menta `#8FD694` y `#D0F4C2` para evaluaciones enviadas y estados completados.
- **Alerta o error (`error` / `error-container`):** Rosa pastel `#F48CA5` y `#FFD1DC` para avisos urgentes, errores de validación o pendientes vencidos.
- **Fecha límite (`warning` / `warning-container`):** Naranja durazno `#FFCF90` y `#FFF1CC` para recordatorios de cierre y plazos próximos.
- **Acento o admin (`accent` / `accent-container`):** Lila `#C7A9F7` y `#E5D4FF` para funciones administrativas, etiquetas especiales y vistas de gestión.
- **Superficies (`surface` / `surface-container`):** Fondo principal blanco `#FFFFFF`, tarjetas sobre `#F9FAFB` y bordes sutiles `#E5E7EB`.

```yaml
colors:
  primary: "#6EC6E9"
  on-primary: "#1F2937"
  primary-container: "#BDECF6"
  on-primary-container: "#1F2937"
  success: "#8FD694"
  on-success: "#1F2937"
  success-container: "#D0F4C2"
  on-success-container: "#1F2937"
  error: "#F48CA5"
  on-error: "#1F2937"
  error-container: "#FFD1DC"
  on-error-container: "#1F2937"
  warning: "#FFCF90"
  on-warning: "#1F2937"
  warning-container: "#FFF1CC"
  on-warning-container: "#1F2937"
  accent: "#C7A9F7"
  on-accent: "#1F2937"
  accent-container: "#E5D4FF"
  on-accent-container: "#1F2937"
  surface: "#FFFFFF"
  on-surface: "#1F2937"
  surface-container: "#F9FAFB"
  on-surface-variant: "#4B5563"
  outline: "#E5E7EB"
  outline-variant: "#D1D5DB"
```

## Typography

Se utiliza **Nunito** en toda la interfaz por sus terminaciones redondeadas, apertura de ojos y excelente legibilidad en pantallas móviles pequeñas. Los títulos mantienen pesos firmes (`700`–`800`) y los cuerpos usan `400`–`600` con interlineado holgado. Las cifras de progreso y fechas utilizan `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Nunito"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Nunito"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Nunito"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Nunito"
    fontSize: 22px
    fontWeight: 800
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Nunito"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  headline-md-mobile:
    fontFamily: "Nunito"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Nunito"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Nunito"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Nunito"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Nunito"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Nunito"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Nunito"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Nunito"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

El diseño es **mobile-first** pensado para teléfonos de `360px` y escritorios de `1440px`:

- **Participante (Desktop 1440px y Móvil 360px):** Header completo en la parte superior y contenido principal centrado en una columna única con ancho máximo de `640px` (`max-w-[640px]`), con márgenes laterales generosos (`16px` en móvil, `24px` en desktop).
- **Administrador (Desktop 1440px):** Barra lateral fija a la izquierda (`260px`) con navegación en acento lila pastel y área de contenido ancha con rejilla adaptable.
- **Área táctil:** Todo botón o elemento interactivo principal tiene una altura mínima de `44px` (`min-h-[44px]`).

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
```

## Elevation & Depth

Jerarquía limpia basada en **capas tonales y bordes suaves**, evitando sombras pesadas o brillos neón:

- El fondo de página es blanco puro (`#FFFFFF`) para maximizar la sensación de aire y descanso visual.
- Las tarjetas reposan sobre `#F9FAFB` con un borde sutil de `1px` en `#E5E7EB`, sin sombras intensas.
- Los estados interactivos (hover/focus) refuerzan el borde o elevan suavemente el tono del fondo pastel.

## Shapes

Todas las tarjetas, contenedores de aviso, campos de texto y botones principales adoptan esquinas redondeadas consistentes de `16px` (`rounded-DEFAULT` / `rounded-lg`), creando una silueta amable y uniforme. Las insignias de estado y avatares circulares usan `rounded-full`.

```yaml
rounded:
  sm: 8px
  md: 12px
  DEFAULT: 16px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transiciones breves y suaves que acompañan la interacción sin distraer: cambios de color y opacidad en `150ms` con curva `ease-out`. Se respeta `prefers-reduced-motion` y no se animan propiedades de geometría.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tono de voz:** Cercano, claro, alentador y respetuoso en español neutro universitario (*tú*): "Evaluación 360", "Tu progreso", "Evaluar a Camila", "Fecha límite: viernes 12 de diciembre".
- **Mayúsculas:** Tipo oración (*Sentence case*) en títulos, botones y etiquetas.
- **Acciones con verbos:** "Evaluar compañero", "Ver resumen", "Cerrar sesión", "Continuar borrador".
- **Reglas estrictas (Do's and Don'ts):**
  - **NUNCA** usar texto blanco (`#FFFFFF`) sobre botones, tarjetas o insignias; todo texto debe ser oscuro (`#1F2937` o `#4B5563`).
  - **SIEMPRE** incluir el header con el logo `"LoveRoots" 🌱`, el nombre del usuario y el botón `"Cerrar sesión"`.
  - **SIEMPRE** asegurar botones de mínimo `44px` de alto y esquinas de `16px` en tarjetas y botones.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
