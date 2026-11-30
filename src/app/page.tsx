import { About } from '@/components/About';
import { Booking } from '@/components/Booking';
import { Contact } from '@/components/Contact';
import { Footer } from '@/components/Footer';
import { Gallery } from '@/components/Gallery';
import { Hero } from '@/components/Hero';
import { Location } from '@/components/Location';
import { LoginModal } from '@/components/LoginModal';
import { Navbar } from '@/components/Navbar';
import { Reviews } from '@/components/Reviews';
import { Services } from '@/components/Services';
import { ClientEffects } from '@/components/ui/ClientEffects';
import { FullLogo } from '@/components/ui/Logo';
import { Toaster } from '@/components/ui/Toaster';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { whatsappLink } from '@/lib/site';

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#sobre">
        Saltar al contenido
      </a>
      <ClientEffects />
      <div className="page-loader" id="page-loader" aria-hidden="true">
        <FullLogo tone="light" />
      </div>

      <Navbar />
      <main>
        <Hero />
        <About />
        <Gallery />
        <Services />
        <Booking />
        <Reviews />
        <Location />
        <Contact />
      </main>
      <Footer />

      <a
        href={whatsappLink('¡Hola! Me interesa reservar la cabaña Cielito Lindo.')}
        target="_blank"
        rel="noreferrer"
        className="whatsapp-float"
        aria-label="Escribinos por WhatsApp"
      >
        <WhatsAppIcon />
      </a>
      <LoginModal />
      <Toaster />
    </>
  );
}
