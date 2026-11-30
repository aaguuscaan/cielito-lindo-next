# Cielito Lindo

Sitio web y sistema de reservas de **Cielito Lindo**, una cabaña en Villa Yacanto (Sierras de Córdoba, Argentina).

Los visitantes pueden ver la cabaña, consultar la disponibilidad en un calendario, reservar, dejar reseñas y mandar consultas. La administradora tiene un panel para gestionar reservas, contenido, fotos y reseñas.

Es la migración a Next.js de un sitio que estaba hecho en HTML, CSS y JavaScript.

## Funcionalidades

**Sitio público** (`/`)

- Presentación de la cabaña: hero, "sobre la cabaña", galería con visor de fotos, servicios, mapa y contacto.
- Calendario de disponibilidad con las noches ya ocupadas.
- Reservas: el huésped elige fechas y cantidad de personas, ve el total estimado y confirma.
- Reseñas con puntuación de 1 a 5 estrellas.
- Ingreso con email y contraseña o con Google.
- Tema claro / oscuro.

**Panel de administración** (`/admin`, solo para usuarios con rol `admin`)

- Dashboard con estadísticas.
- Reservas: filtrar, confirmar, cancelar o eliminar.
- Tabla de precios por noche según la cantidad de personas (1 a 6) y descripción de la cabaña.
- Galería: subir y borrar fotos (Firebase Storage).
- Moderación de reseñas.

## Tecnologías

- [Next.js 16](https://nextjs.org/) (App Router) + React 19 + TypeScript
- Tailwind CSS 4 y CSS propio (`globals.css`, `admin.css`)
- Firebase: Authentication, Cloud Firestore y Storage
- `firebase-admin` en el servidor (rutas de API de Next.js)

## Cómo funcionan las reservas

Las reservas **no se crean desde el navegador**. El formulario manda los datos a `POST /api/bookings`, y el servidor:

1. Verifica el token de Firebase Auth del usuario.
2. Valida las fechas (no pasadas, salida posterior al ingreso, máximo 30 noches), la cantidad de personas y el teléfono.
3. **Calcula el precio** con la tabla de precios que la administradora edita en el panel (`cabins/cielito-lindo` → `preciosPorPersonas`). Si falta algún valor, usa los precios por defecto de `src/lib/booking-rules.ts`. El navegador solo muestra una estimación.
4. Dentro de una **transacción de Firestore**, comprueba que las fechas no se superpongan con otra reserva pendiente o confirmada. Si dos personas reservan a la vez, solo entra una.

El calendario pide las noches ocupadas a `GET /api/bookings`, que devuelve solo fechas, sin datos personales de otros huéspedes.

Las reglas de Firestore (`firestore.rules`) bloquean la creación de reservas desde el cliente, así que no se puede saltear el servidor.

## Instalación

Requisitos: Node.js 20 o superior y un proyecto de Firebase.

```bash
git clone https://github.com/aaguuscaan/cielito-lindo-next.git
cd cielito-lindo-next
npm install
cp .env.local.example .env.local   # y completar las variables
npm run dev
```

El sitio queda en http://localhost:3000.

### Variables de entorno

| Variable | Dónde se usa | De dónde sale |
| --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_*` | Navegador | Firebase Console → Configuración del proyecto → Tus apps → Configuración del SDK |
| `FIREBASE_ADMIN_PROJECT_ID` | Servidor | ID del proyecto de Firebase |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Servidor | Cuenta de servicio (ver abajo) |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Servidor | Cuenta de servicio (ver abajo) |

Las variables `FIREBASE_ADMIN_*` salen de Firebase Console → Configuración del proyecto → **Cuentas de servicio** → **Generar nueva clave privada**. Del JSON descargado se copian `project_id`, `client_email` y `private_key`. Son secretas: nunca llevan el prefijo `NEXT_PUBLIC_` y no se suben al repositorio.

### Reglas de seguridad

```bash
npm install -g firebase-tools
firebase login
firebase use <id-del-proyecto>
firebase deploy --only firestore:rules,storage
```

También se pueden copiar a mano: el contenido de `firestore.rules` y `storage.rules` va en la pestaña **Reglas** de Firestore y de Storage en la consola.

### Dar rol de administrador

Por seguridad, nadie puede darse el rol de admin desde la web. Todos los usuarios nuevos se crean con rol `guest`. Para hacer admin a alguien: Firebase Console → Firestore → colección `users` → documento del usuario → cambiar el campo `rol` a `admin`.

## Estructura

```
src/
├── app/
│   ├── page.tsx              Página pública
│   ├── layout.tsx            Layout raíz y tema claro/oscuro
│   ├── admin/page.tsx        Panel de administración
│   ├── api/bookings/route.ts API de reservas (servidor)
│   ├── globals.css
│   └── admin.css
├── components/               Secciones de la página (Navbar, Hero, Booking, Reviews…)
├── hooks/useAuth.ts          Usuario logueado
├── lib/
│   ├── booking-rules.ts      Cálculo de precios y validación de reservas
│   ├── firebase.ts           SDK de Firebase para el navegador
│   ├── firebase-admin.ts     SDK de Firebase Admin (solo servidor)
│   ├── auth.ts               Login, registro y Google
│   ├── firestore.ts          Lecturas y escrituras de Firestore
│   └── storage.ts            Subida de imágenes
└── types/index.ts            Tipos de datos
firestore.rules               Reglas de Firestore
storage.rules                 Reglas de Storage
```

### Colecciones de Firestore

| Colección | Contenido |
| --- | --- |
| `users` | Nombre, email, teléfono y rol (`guest` / `admin`) |
| `bookings` | Reservas: fechas, personas, precio total, estado (`pendiente` / `confirmada` / `cancelada`) |
| `cabins/cielito-lindo` | Tabla de precios por cantidad de personas (`preciosPorPersonas`), descripción e imágenes |
| `reviews` | Reseñas de los huéspedes |
| `contactMessages` | Mensajes del formulario de contacto |

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm start` | Servidor de producción |
| `npm run lint` | ESLint |
| `npm run format` | Formatea el código con Prettier |

## Deploy

El proyecto está pensado para [Vercel](https://vercel.com/): se importa el repositorio y se cargan las mismas variables de entorno en Settings → Environment Variables. La clave privada se pega tal cual, con los `\n`.
