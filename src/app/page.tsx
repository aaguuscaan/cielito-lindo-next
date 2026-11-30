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

export default function Home() {
  return (
    <>
      <ClientEffects />
      <div id="page-loader">
        <div className="loader-logo">Cielito Lindo</div>
        <div className="loader-bar" />
      </div>
      <a
        href="https://wa.me/5493516000000?text=Hola!%20Me%20interesa%20reservar%20la%20caba%C3%B1a%20Cielito%20Lindo."
        target="_blank"
        rel="noreferrer"
        className="whatsapp-float"
        aria-label="Contactar por WhatsApp"
      >
        ◔
      </a>
      <Navbar />
      <Hero />
      <About />
      <Gallery />
      <Services />
      <Booking />
      <Reviews />
      <Location />
      <Contact />
      <Footer />
      <LoginModal />
    </>
  );
}
