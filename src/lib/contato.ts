import { CLINICA, whatsappLink } from "@/lib/jp";

export type Intencao = "agendar" | "duvida" | "orientacao" | "informacoes" | "urgencia";

/** O visitante escolhe o que compartilhar depois de abrir a conversa. */
export function contatoWhatsApp(intencao: Intencao): string {
  const mensagens: Record<Intencao, string> = {
    agendar: "gostaria de agendar uma avaliação",
    duvida: "gostaria de tirar uma dúvida com a recepção",
    orientacao: "gostaria de falar com a recepção",
    informacoes: "gostaria de saber valores, horários e como funciona a avaliação",
    urgencia: "gostaria de falar com a recepção sobre a disponibilidade de atendimento",
  };
  return whatsappLink(`Olá! Vim pelo site da ${CLINICA.nome} e ${mensagens[intencao]}.`);
}
