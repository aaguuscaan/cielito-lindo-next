import type { Metadata, Viewport } from 'next';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource-variable/inter';
import '@fontsource/jost/300.css';
import './globals.css';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: {
    default: `${SITE.name} — Cabaña en Villa Yacanto, Córdoba`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  keywords: ['cabaña', 'Villa Yacanto', 'Calamuchita', 'Córdoba', 'alojamiento', 'sierras', 'Cielito Lindo'],
  openGraph: {
    title: `${SITE.name} — Cabaña en Villa Yacanto`,
    description: SITE.description,
    locale: 'es_AR',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faefe7' },
    { media: '(prefers-color-scheme: dark)', color: '#1f1c17' },
  ],
};

// Aplica el tema guardado (claro/oscuro) antes de que se pinte la página, para evitar el parpadeo.
const themeScript = `try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='dark'?'dark':'light'}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
