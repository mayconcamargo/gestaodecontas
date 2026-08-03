export type RegraSenha = {
  chave: string;
  texto: string;
  testar: (senha: string) => boolean;
};

export const REGRAS_SENHA: RegraSenha[] = [
  {
    chave: "tamanho",
    texto: "A senha deve ter mínimo 8 e máximo 70 caracteres.",
    testar: (s) => s.length >= 8 && s.length <= 70,
  },
  {
    chave: "maiuscula",
    texto: "A senha deve ter pelo menos uma letra maiúscula.",
    testar: (s) => /[A-Z]/.test(s),
  },
  {
    chave: "minuscula",
    texto: "A senha deve ter pelo menos uma letra minúscula.",
    testar: (s) => /[a-z]/.test(s),
  },
  {
    chave: "simbolo",
    texto: "A senha deve ter pelo menos um símbolo. Ex: ' ! # $ % & * - / : ; = ? @ \\ |",
    testar: (s) => /[^A-Za-z0-9]/.test(s),
  },
  {
    chave: "numero",
    texto: "A senha deve ter pelo menos um número.",
    testar: (s) => /[0-9]/.test(s),
  },
];

/** Retorna a mensagem do primeiro requisito não atendido, ou null se a senha é válida. */
export function validarSenha(senha: string): string | null {
  const falha = REGRAS_SENHA.find((r) => !r.testar(senha));
  return falha ? falha.texto : null;
}
