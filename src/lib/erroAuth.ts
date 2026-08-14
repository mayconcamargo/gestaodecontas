const MENSAGENS_EXATAS: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha não conferem.",
  "User already registered": "Esse e-mail já tem conta. Use a opção de entrar.",
  "Password should be at least 6 characters": "A senha precisa de pelo menos 6 caracteres.",
  "Email not confirmed": "Confirme seu e-mail antes de entrar (olha também a caixa de spam).",
  "Signup requires a valid password": "Digite uma senha válida.",
  "Unable to validate email address: invalid format": "Esse e-mail não parece válido.",
  "Token has expired or is invalid": "Código inválido ou expirado. Confira o e-mail ou peça um novo código.",
};

/**
 * O Supabase Auth (GoTrue) devolve mensagens em inglês pra falhas do lado do
 * servidor (gatilho do banco, envio de e-mail, limite de taxa, formato de
 * e-mail) — mapeamos os casos conhecidos e, pro resto, mostramos o motivo
 * original (em vez de esconder tudo atrás de "algo deu errado") pra dar pra
 * diagnosticar o que aconteceu. Usa regex (não só igualdade exata) porque
 * algumas mensagens interpolam o valor digitado (ex.: o e-mail), então nunca
 * batem 100% com um mapa de strings fixas.
 */
const MENSAGEM_GENERICA = "Não foi possível concluir agora por um erro inesperado do servidor. Tente novamente em instantes; se continuar, entre em contato com o suporte.";

export function mensagemErroAuth(mensagem: string | undefined | null): string {
  if (!mensagem || typeof mensagem !== "string") return MENSAGEM_GENERICA;
  // Em alguns erros (ex.: "unexpected_failure" do GoTrue), o SDK do Supabase
  // entrega uma mensagem "quebrada" — vazia ou o próprio objeto de detalhes
  // virando texto tipo "{}" — em vez do texto legível. Isso já aconteceu de
  // verdade em produção (recuperação de senha) e mostrava literalmente "{}"
  // pro usuário; aqui a gente barra qualquer coisa que pareça um dump bruto.
  if (/^\s*\{.*\}\s*$/.test(mensagem) || mensagem.trim() === "") return MENSAGEM_GENERICA;
  if (MENSAGENS_EXATAS[mensagem]) return MENSAGENS_EXATAS[mensagem];
  const cooldown = mensagem.match(/for security purposes.*after (\d+) seconds?/i);
  if (cooldown) return `Por segurança, você só pode pedir isso de novo em ${cooldown[1]} segundos.`;
  if (/rate limit|too many requests/i.test(mensagem)) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
  }
  if (/database error/i.test(mensagem)) {
    return `Não foi possível concluir por um erro interno ("${mensagem}"). Tente de novo em instantes; se continuar, avise o suporte com essa mensagem.`;
  }
  if (/confirmation email|error sending/i.test(mensagem)) {
    return `Sua conta pode ter sido criada, mas o e-mail de confirmação não foi enviado ("${mensagem}"). Tente entrar; se não conseguir, avise o suporte.`;
  }
  if (/email address .* is invalid/i.test(mensagem) || /invalid.*email/i.test(mensagem)) {
    return "Esse e-mail não parece válido. Confira e tente de novo.";
  }
  return mensagem;
}
