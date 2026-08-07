import { test, expect } from "@playwright/test";
import { mensagemErroAuth } from "@/lib/erroAuth";

// Testes de lógica pura (tradução de erros do Supabase Auth) — não usa
// `page`, roda instantâneo.

test.describe("mensagemErroAuth — tabela de decisão", () => {
  test("mensagem de e-mail inválido com o valor digitado embutido é traduzida (não cai na regra genérica)", () => {
    const msg = 'Email address "demo.principal.1786144479361.165359@example.com" is invalid';
    expect(mensagemErroAuth(msg)).toBe("Esse e-mail não parece válido. Confira e tente de novo.");
  });

  test("credenciais inválidas", () => {
    expect(mensagemErroAuth("Invalid login credentials")).toBe("E-mail ou senha não conferem.");
  });

  test("e-mail já cadastrado", () => {
    expect(mensagemErroAuth("User already registered")).toBe("Esse e-mail já tem conta. Use a opção de entrar.");
  });

  test("código de recuperação expirado/inválido", () => {
    expect(mensagemErroAuth("Token has expired or is invalid"))
      .toBe("Código inválido ou expirado. Confira o e-mail ou peça um novo código.");
  });

  test("rate limit do Supabase vira mensagem de \"muitas tentativas\"", () => {
    expect(mensagemErroAuth("email rate limit exceeded")).toMatch(/Muitas tentativas/);
  });

  test("mensagem desconhecida é mostrada como veio, pra dar pra diagnosticar", () => {
    expect(mensagemErroAuth("Some brand new error from Supabase")).toBe("Some brand new error from Supabase");
  });

  test("sem mensagem nenhuma vira o texto genérico", () => {
    expect(mensagemErroAuth(null)).toMatch(/erro inesperado/);
    expect(mensagemErroAuth(undefined)).toMatch(/erro inesperado/);
  });
});
