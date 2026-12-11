import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CareerPage } from "./career-page";

interface CareerProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: CareerProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "career" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}/carreira`,
      languages: { "pt-BR": "/pt/carreira", en: "/en/carreira" },
    },
    openGraph: {
      url: `/${locale}/carreira`,
      title: t("metaTitle"),
      description: t("metaDescription"),
      // Next não mescla o openGraph do layout, então a imagem é repetida aqui
      images: [{ url: "/foto-jeferson.jpeg", width: 900, height: 1600 }],
    },
  };
}

export default async function Page({ params }: CareerProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CareerPage />;
}
