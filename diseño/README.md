# Diseño — Cielito Lindo

Carpeta de diseño UX/UI del proyecto, hecha en Canva:

**👉 [Ver la carpeta de diseño en Canva](https://www.canva.com/d/0sFYXo68pez7mUQ)**

## Qué contiene

1. **UX research:** usabilidad, contexto, actores, facilitadores y obstaculizadores.
2. **Problema e hipótesis, objetivos y soluciones.**
3. **Competencia:** Cabañas El 41 y Linderos Cabañas (navegación, funcionalidades, reservas y reseñas).
4. **Objetivos de Desarrollo Sostenible:** ODS 3 y ODS 7.
5. **Preguntas para el usuario.**
6. **Tablas de navegabilidad, vocabulario, diseño y resultados.**
7. **POV:** Tomás y Martina.
8. **MVP:** home, galería, servicios, ubicación, disponibilidad y formulario de reserva.
9. **Taskflow y userflow** (Martina).
10. **Wireframes:** sitio y panel de administrador.
11. **Moodboard.**
12. **UI kit:** tipografía, paleta, íconos, botones, log in y nav bar.
13. **Ícono de la app y logo.**

## Cómo se aplicó en el sitio

| Diseño (Canva) | En el código |
| --- | --- |
| Paleta: Warm Ivory `#FAEFE7`, Sand Beige `#E8DFC9`, Natural Wood `#C9AB7C`, Soft Terracotta `#B87852`, Walnut Brown `#5B4B38`, Muted Olive `#7B8D62`, Charcoal `#2A2A26` | Variables CSS en `src/app/globals.css` |
| Títulos: Canela, mayúsculas, +80 | Cormorant Garamond (alternativa libre a Canela), `letter-spacing: .08em` |
| Subtítulos: GT America Medium, mayúsculas, +120 | Inter 500, `letter-spacing: .12em` |
| Texto: Inter Regular, +20 | Inter, `letter-spacing: .02em` |
| Íconos de línea | Lucide |
| Botones, nav bar y log in | `.btn`, `.navbar`, `.modal` en `src/app/globals.css` |
| Logo | `public/logo/` y `src/components/ui/Logo.tsx` |
| MVP (servicios, ubicación, calendario, formulario de reserva) | `src/components/` |
| Userflow: reservar y enviar el mensaje por WhatsApp | `src/components/Booking.tsx` |
| Wireframes del panel (menú lateral, dashboard con gráficos) | `src/app/admin/` y `src/components/admin/` |

Más detalle en el [README principal](../README.md#diseño).
