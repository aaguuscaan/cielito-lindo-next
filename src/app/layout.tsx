import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cielito Lindo — Cabaña',
  description: 'Cabaña en Villa Yacanto, Córdoba',
};

// Aplica el tema guardado (claro/oscuro) antes de que se pinte la página, para evitar el parpadeo.
const themeScript = `try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='dark'?'dark':'light'}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
