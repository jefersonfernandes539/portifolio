"use client";
import { Footer } from "@/components/Footer/footer";
import Navbar from "@/components/NavBar/navbar";
import { Divider } from "@/components/Effects/reveal";
import { SiteBackground } from "@/components/Effects/site-background";
import { WhatsAppButton } from "@/components/Effects/whatsapp-button";
import { AboutSection } from "@/components/Sections/about-section";
import { CtaBand } from "@/components/Sections/cta-band";
import { ContactSection } from "@/components/Sections/contact-section";
import { FaqSection } from "@/components/Sections/faq-section";
import { HeroSection } from "@/components/Sections/hero-section";
import { ProcessSection } from "@/components/Sections/process-section";
import { ProjectsSection } from "@/components/Sections/projects-section";
import { ServicesSection } from "@/components/Sections/services-section";

// Home voltada para clientes. A trajetória para recrutadores fica em /carreira.
export default function Home() {
  return (
    <div className="relative min-h-screen">
      <SiteBackground />
      <Navbar />
      <main>
        <HeroSection />
        <Divider />
        <ServicesSection />
        <Divider />
        <ProjectsSection />
        <CtaBand />
        <Divider />
        <ProcessSection />
        <Divider />
        <AboutSection />
        <Divider />
        <FaqSection />
        <Divider />
        <ContactSection />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
