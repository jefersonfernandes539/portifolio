"use client";

import { Footer } from "@/components/Footer/footer";
import Navbar from "@/components/NavBar/navbar";
import { Divider } from "@/components/Effects/reveal";
import { SiteBackground } from "@/components/Effects/site-background";
import { CareerIntroSection } from "@/components/Sections/career-intro-section";
import { ExperienceSection } from "@/components/Sections/experience-section";
import { StackSection } from "@/components/Sections/stack-section";

// Página para recrutadores: resumo, stack, experiência e CV
export function CareerPage() {
  return (
    <div className="relative min-h-screen">
      <SiteBackground />
      <Navbar variant="career" />
      <main>
        <CareerIntroSection />
        <Divider />
        <StackSection />
        <Divider />
        <ExperienceSection />
      </main>
      <Footer />
    </div>
  );
}
