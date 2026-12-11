// next.config.js
import createNextIntlPlugin from "next-intl/plugin";

// Aponta para o arquivo de configuração
// Obs.: a pré-compilação de mensagens (experimental.messages.precompile)
// do next-intl exige Next.js 16 — reativar depois de atualizar o Next.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl({
  reactStrictMode: true,
  images: {
    // AVIF primeiro (bem menor), WebP para navegadores que não suportam
    formats: ["image/avif", "image/webp"],
  },
});
