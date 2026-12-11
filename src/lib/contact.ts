// Dados de contato usados no site todo
export const CONTACT = {
  email: "fernandesjeferson539@gmail.com",
  phoneDisplay: "+55 (85) 99820-2691",
  phoneDigits: "5585998202691",
  github: "https://github.com/jefersonfernandes539",
  linkedin: "https://www.linkedin.com/in/jeferson-f-04343a111/",
  cv: "/CVJefersonFernandes.pdf",
} as const;

/** Link do WhatsApp já com a mensagem inicial preenchida. */
export function whatsappUrl(message: string) {
  return `https://wa.me/${CONTACT.phoneDigits}?text=${encodeURIComponent(message)}`;
}
