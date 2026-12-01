# Cielito Lindo

Sitio web y sistema de reservas de **Cielito Lindo**, una cabaña para seis personas en Villa Yacanto (Sierras de Córdoba, Argentina).

Los visitantes pueden conocer la cabaña, ver la disponibilidad en un calendario, reservar, seguir el estado de sus reservas, dejar reseñas y mandar consultas. La administradora tiene un panel para gestionar reservas, bloquear fechas, cambiar precios, subir fotos, moderar reseñas y leer mensajes.

Es la migración a Next.js de un sitio que estaba hecho en HTML, CSS y JavaScript ([`cielito.lindo`](https://github.com/aaguuscaan/cielito.lindo)). Los dos sitios comparten el mismo proyecto de Firebase (ver [Compatibilidad con el sitio HTML](#compatibilidad-con-el-sitio-html)).

## Diseño

La interfaz sigue la carpeta de diseño UX/UI hecha en Canva (investigación, MVP, userflow, wireframes, moodboard y UI kit). El link y el resumen están en la carpeta [`diseño/`](diseño/README.md).

| UI kit | En el código |
| --- | --- |
| Paleta: Warm Ivory `#FAEFE7`, Sand Beige `#E8DFC9`, Natural Wood `#C9AB7C`, Soft Terracotta `#B87852`, Walnut Brown `#5B4B38`, Muted Olive `#7B8D62`, Charcoal `#2A2A26` | Variables CSS en `src/app/globals.css` |
| Nombre en el logo | Jost Light, espaciado amplio |
| Títulos: Canela, en mayúsculas, espaciado +80 | Cormorant Garamond (alternativa libre a Canela), `letter-spacing: .08em` |
| Subtítulos: GT America Medium, mayúsculas, +120 | Inter 500, `letter-spacing: .12em` |
| Texto: Inter Regular, +20 | Inter, `letter-spacing: .02em` |
| Íconos de línea | [Lucide](https://lucide.dev/) |
| Botones, nav bar, log in | Clases `.btn`, `.navbar`, `.modal` |
| Logo (sierras con el sol) | `public/logo/` (versión oscura y clara, sin fondo), `src/components/ui/Logo.tsx`, ícono `src/app/icon.png` e imagen para compartir `src/app/opengraph-image.png` |

Para que el texto blanco de los botones se lea bien (contraste AA de 4.5:1), los botones usan una versión un poco más oscura del terracota (`#9E6240`) y del oliva (`#5F6E4A`). Los colores originales de la paleta se usan en fondos, detalles y gráficos.

También hay **modo oscuro**, la página se adapta a celulares (los mockups del MVP están pensados para celular) y respeta la preferencia de "reducir movimiento" del sistema.

## Funcionalidades

**Sitio público** (`/`)

- Hero, "Sobre la cabaña" (la descripción la edita la administradora), galería con visor de fotos (teclado: ← → y Esc), servicios con íconos, mapa con "Cómo llegar" y contacto.
- Calendario de disponibilidad con las noches ocupadas.
- Reserva: el huésped elige fechas y cantidad de personas, ve el precio por noche y el total estimado, y confirma. Al terminar puede **mandar la reserva por WhatsApp** con un mensaje ya escrito, como en el userflow de la carpeta de diseño.
- **Mis reservas**: cada huésped ve sus reservas y su estado (pendiente / confirmada / cancelada).
- Reseñas con puntuación de 1 a 5 estrellas y promedio.
- Ingreso con email y contraseña o con Google, registro y recuperación de contraseña.
- Botón flotante de WhatsApp.

**Panel de administración** (`/admin`, solo para administradores)

- **Dashboard**: reservas pendientes, próximas estadías, ingresos del año, ocupación del mes, usuarios, promedio de reseñas, gráficos de ingresos y reservas por mes, y próximas llegadas.
- **Reservas**: filtrar por estado, buscar, confirmar, cancelar, escribirle al huésped por WhatsApp o eliminar.
- **Calendario**: ocupación de cada día (pendiente / confirmada / bloqueada) y **bloqueo de fechas** (mantenimiento, uso propio, reservas por otro medio).
- **Configuración**: precio por noche según la cantidad de personas (1 a 6) y descripción de la cabaña.
- **Galería**: subir fotos a Cloudinary (varias a la vez o arrastrándolas, con barra de progreso) y borrarlas. Se muestran en la página.
- **Reseñas**: moderación.
- **Mensajes**: consultas del formulario de contacto, marcar como leídas, responder por email y eliminar.

## Tecnologías

- [Next.js 16](https://nextjs.org/) (App Router) + React 19 + TypeScript
- CSS propio con variables (`src/app/globals.css` y `src/app/admin/admin.css`)
- Firebase: Authentication y Cloud Firestore
- Cloudinary: fotos de la galería (plan gratis)
- `firebase-admin` en el servidor (ruta de API de Next.js)
- Lucide (íconos) y Fontsource (tipografías servidas desde el propio sitio)

## Cómo funcionan las reservas

Las reservas **no se crean desde el navegador**. El formulario manda los datos a `POST /api/bookings`, y el servidor:

1. Verifica el token de Firebase Auth del usuario.
2. Valida las fechas (no pasadas, salida posterior al ingreso, máximo 30 noches), la cantidad de personas y el teléfono.
3. **Calcula el precio** con la tabla que la administradora edita en el panel (`cabins/cielito-lindo` → `preciosPorPersonas`). Si falta algún valor, usa los precios por defecto de `src/lib/booking-rules.ts`. El navegador solo muestra una estimación y, aunque mande un precio, se ignora.
4. Dentro de una **transacción de Firestore**, comprueba que las fechas no se superpongan con otra reserva pendiente o confirmada, ni con un bloqueo. Si dos personas reservan a la vez, solo entra una.

El calendario pide las noches ocupadas a `GET /api/bookings`, que devuelve solo fechas, sin datos personales de otros huéspedes.

Las reglas de Firestore (`firestore.rules`) no dejan crear reservas desde el navegador. Lo único que se puede crear desde ahí son los bloqueos de fechas, y solo un administrador.

## Seguridad

- Reglas de Firestore y Storage con permisos mínimos: cada huésped ve solo sus reservas; reseñas y mensajes validan campos, largos y fecha del servidor; nadie puede darse el rol de admin.
- El panel verifica el rol antes de mostrarse, y las reglas lo vuelven a verificar en cada lectura y escritura.
- La clave de la cuenta de servicio y la de Cloudinary viven solo en variables de entorno del servidor.
- Las fotos se suben a Cloudinary con una firma que da el servidor (`/api/cloudinary`) solo a administradores; también el borrado pasa por el servidor.

## Compatibilidad con el sitio HTML

La misma base de Firebase la usa el sitio original en HTML. Por eso:

- El rol puede estar en el campo `rol` (este sitio: `guest` / `admin`) o en `role` (sitio HTML: `client` / `admin`). Un usuario es admin si **cualquiera** de los dos dice `admin` (`src/lib/roles.ts` y las reglas).
- Las fotos de la galería pueden estar guardadas como `{ url, path }` (este panel) o como texto con la URL (panel HTML). Se muestran las dos.
- Los bloqueos de fechas tienen el mismo formato en los dos paneles (`esBloqueo: true`).
- **Limitación:** como las reservas se crean en el servidor, el formulario de reserva del sitio HTML deja de funcionar con estas reglas (escribía directo en Firestore). Para reservar se usa este sitio.

## Instalación

Requisitos: Node.js 22 o superior y un proyecto de Firebase.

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
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Navegador | Cloudinary → Dashboard → *Cloud name* |
| `CLOUDINARY_API_KEY` | Servidor | Cloudinary → Settings → API Keys |
| `CLOUDINARY_API_SECRET` | Servidor | Cloudinary → Settings → API Keys (secreta) |

Las variables `FIREBASE_ADMIN_*` salen de Firebase Console → Configuración del proyecto → **Cuentas de servicio** → **Generar nueva clave privada**. Del JSON descargado se copian `project_id`, `client_email` y `private_key`. Son secretas: nunca llevan el prefijo `NEXT_PUBLIC_` y no se suben al repositorio.

### Configuración de Firebase

1. **Authentication → Método de acceso**: activar *Correo electrónico/contraseña* y *Google*.
2. **Authentication → Configuración → Dominios autorizados**: agregar el dominio donde se publica el sitio (por ejemplo `cielito-lindo-next.vercel.app`).
3. **Reglas**: publicar `firestore.rules` y `storage.rules`.

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use <id-del-proyecto>
   firebase deploy --only firestore:rules,storage
   ```

   También se pueden copiar a mano en la pestaña **Reglas** de Firestore. `storage.rules` solo hace falta si algún día se activa Firebase Storage (requiere el plan Blaze); hoy las fotos van a Cloudinary.

### Cloudinary (fotos de la galería)

1. Crear una cuenta gratis en [cloudinary.com](https://cloudinary.com/) (no pide tarjeta).
2. En el Dashboard copiar el **Cloud name**; en Settings → API Keys, la **API Key** y el **API Secret**.
3. Cargar las tres variables en Vercel (y en `.env.local` para probar en tu compu) y volver a desplegar.

Las fotos quedan en la carpeta `cielito-lindo` de Cloudinary. Las que se habían subido antes a Firebase Storage se siguen mostrando y se pueden borrar.

### Dar rol de administrador

Por seguridad, nadie puede darse el rol de admin desde la web: los usuarios nuevos se crean como huéspedes. Para hacer admin a alguien: Firebase Console → Firestore → colección `users` → documento del usuario (su ID es el UID de Authentication) → poner el campo `rol` en `admin`.

### Datos de contacto

El teléfono de WhatsApp, el email y la dirección están en `src/lib/site.ts`. Cambiándolos ahí se actualiza todo el sitio.

## Estructura

```
src/
├── app/
│   ├── page.tsx                 Página pública
│   ├── layout.tsx               Layout raíz, tipografías, SEO y tema claro/oscuro
│   ├── icon.png, apple-icon.png Ícono del sitio (logo)
│   ├── opengraph-image.png      Imagen al compartir el link
│   ├── globals.css              Estilos y tokens del UI kit
│   ├── admin/
│   │   ├── page.tsx             Panel: acceso, menú lateral y carga de datos
│   │   ├── layout.tsx           Título y noindex del panel
│   │   └── admin.css
│   └── api/
│       ├── bookings/route.ts    API de reservas (servidor)
│       └── cloudinary/route.ts  Firma y borrado de fotos (solo admin)
├── components/                  Secciones de la página (Navbar, Hero, Booking, Reviews…)
│   ├── admin/                   Secciones del panel (Dashboard, Reservas, Calendario…)
│   └── ui/                      Logo, avisos (toasts), ícono de WhatsApp, animaciones
├── hooks/
│   ├── useAuth.ts               Usuario logueado y si es admin
│   └── useCabin.ts              Datos de la cabaña (se piden una sola vez)
├── lib/
│   ├── booking-rules.ts         Precios y validación de reservas (sin Firebase)
│   ├── stats.ts                 Cálculos del dashboard (sin Firebase)
│   ├── roles.ts                 Quién es admin (rol / role)
│   ├── site.ts                  Datos de contacto y helpers
│   ├── firebase.ts              SDK de Firebase para el navegador
│   ├── firebase-admin.ts        SDK de Firebase Admin (solo servidor)
│   ├── auth.ts                  Login, registro, Google y mensajes de error
│   ├── firestore.ts             Lecturas y escrituras de Firestore
│   ├── cloudinary.ts            Subida y borrado de fotos (navegador)
│   ├── cloudinary-server.ts     Configuración y firma (servidor)
│   ├── server-auth.ts           Verifica que el pedido sea de un admin
│   └── storage.ts               Borrado de fotos viejas de Firebase Storage
└── types/index.ts               Tipos de datos
public/logo/                     Logo (versión oscura y clara)
tests/                           Pruebas de reservas, dashboard y firma de Cloudinary
firestore.rules                  Reglas de Firestore
storage.rules                    Reglas de Storage
```

### Colecciones de Firestore

| Colección | Contenido |
| --- | --- |
| `users` | Nombre, email, teléfono y rol (`rol`: `guest` / `admin`, o `role` del sitio HTML) |
| `bookings` | Reservas y bloqueos: fechas, personas, precio total, estado (`pendiente` / `confirmada` / `cancelada`), `esBloqueo` |
| `cabins/cielito-lindo` | Precios por cantidad de personas (`preciosPorPersonas`), descripción e imágenes |
| `reviews` | Reseñas de los huéspedes |
| `contactMessages` | Mensajes del formulario de contacto |

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm start` | Servidor de producción |
| `npm test` | Pruebas de las reglas de reserva y del dashboard |
| `npm run lint` | ESLint |
| `npm run format` | Formatea el código con Prettier |
| `npm run check` | Tipos + ESLint + formato + pruebas (todo junto) |

## Deploy

El proyecto está pensado para [Vercel](https://vercel.com/): se importa el repositorio y se cargan las mismas variables de entorno en Settings → Environment Variables. La clave privada se pega tal cual, con los `\n`.
