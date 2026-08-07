# Levar o CamFinx pras lojas (App Store / Play Store)

Documento de planejamento — pontos principais pra decidir o caminho e o que
precisa ser feito. Não é um plano de implementação linha a linha, é a base
pra decidir escopo antes de começar.

## Estado atual: já é uma PWA

O CamFinx já tem a base de um app instalável:

- `src/app/manifest.ts` — manifesto com nome, ícone, cor de tema, `display: "standalone"`.
- `public/sw.js` — service worker mínimo (estratégia network-first, intencional: nunca mostrar saldo desatualizado como se fosse atual).
- Já dá pra "Adicionar à tela inicial" pelo navegador, hoje, sem loja nenhuma.

O que falta pra virar um app de loja de verdade é embrulhar isso (ou usar
esse trabalho como base) numa casca nativa que a Apple/Google aceitem
publicar.

## Os três caminhos possíveis

### 1. Capacitor (recomendado)

Framework que empacota um app web (o que já existe, sem reescrever nada) numa
casca nativa real pra iOS e Android — um único projeto, publica nas duas
lojas. Dá acesso a APIs nativas (câmera, notificação push, biometria) quando
precisar, incrementalmente.

- **Reaproveita ~100% do código atual.**
- Mesma equipe (Next.js/React), sem aprender Swift/Kotlin.
- Mais rápido de sair do zero até a loja.
- Contras: o app "por baixo" ainda é uma WebView carregando o site — pra
  aprovação na Apple (ver seção específica abaixo), precisa agregar algo
  nativo de verdade, não só embrulhar.

### 2. TWA — Trusted Web Activity (só Android)

Forma oficial do Google de publicar uma PWA na Play Store como app "quase
nativo", sem framework extra — usa o Chrome por baixo, mas some a barra de
endereço. Mais simples que Capacitor, mas **só resolve Android** — pra iOS
precisaria de outro caminho de qualquer forma.

### 3. Reescrita nativa (React Native / Flutter)

Recomeça o front-end do zero numa base de código separada da web. Dá o
resultado "mais nativo" possível, mas é **o maior esforço, de longe** — não
reaproveita o Next.js atual, dobra a manutenção (dois front-ends pra manter
sincronizados) e não se justifica pro estágio atual do produto.

**Recomendação: Capacitor.** É o único caminho que cobre as duas lojas com
o código que já existe, com esforço proporcional ao tamanho do produto hoje.

## Coisas específicas do CamFinx que precisam de atenção

- **Login (Supabase Auth) dentro da WebView**: o fluxo de "Esqueci minha
  senha" usa código por e-mail (já funciona bem em navegador comum) — dentro
  de uma WebView embrulhada isso tende a funcionar igual, mas precisa ser
  testado especificamente no app empacotado, não só no navegador.
- **Checkout do Mercado Pago dentro da WebView**: isso é o ponto de maior
  risco técnico. Processadores de pagamento costumam **bloquear ou
  desconfiar de checkouts abertos dentro de uma WebView embutida** (parece
  phishing pro sistema antifraude deles). O caminho correto é abrir o
  checkout do Mercado Pago no **navegador do sistema** (Chrome Custom Tabs
  no Android / SFSafariViewController no iOS), não dentro da WebView do
  app — o Capacitor tem plugin pronto pra isso (`@capacitor/browser`).
- **App dinâmico, não estático**: o CamFinx usa Server Actions, sessão via
  cookie, dados sempre atuais — não dá (e não faz sentido) gerar um build
  estático. A abordagem certa é apontar a WebView pra URL de produção
  (`https://www.camfinx.online`) already publicada, não empacotar arquivos
  dentro do app. Isso também significa que **a maioria das atualizações do
  app não exige nova submissão pra loja** — só muda quando algo nativo muda
  (ícone, permissão, plugin novo).
- **Notificação push**: hoje não existe nenhuma infraestrutura de push no
  projeto (nem Web Push, nem nativo). Se quiser notificar "sua fatura vence
  amanhã" ou "conta gerada esse mês", precisa construir isso do zero
  (Firebase Cloud Messaging pro lado de envio + telas de permissão).

## Apple App Store — o obstáculo real

A Apple tem a **Guideline 4.2 (Minimum Functionality)** — rejeitam apps que
são "só um site dentro de uma WebView" sem valor nativo agregado. Pra
aumentar a chance de aprovação, o app precisa ter pelo menos algumas
dessas coisas antes de submeter:

- Notificação push nativa (não só e-mail).
- Algum recurso nativo de verdade: biometria pra abrir o app (Face
  ID/Touch ID em vez de senha toda vez), compartilhamento nativo, etc.
- Não é ilegal nem impossível publicar um wrapper — mas "só embrulhar e
  mandar" tem risco real de rejeição na primeira submissão.

Custos/prazos:
- **Apple Developer Program: US$99/ano.**
- Revisão manual, pode levar de 1 a alguns dias (às vezes com idas e voltas
  se rejeitarem por algum motivo — é comum precisar de 2-3 tentativas).

## Google Play — mais tranquilo

- **Taxa única de registro: US$25** (não é anual).
- Bem mais tolerante com apps embrulhados/TWA que o Apple.
- Precisa configurar **Digital Asset Links** (`assetlinks.json` no domínio)
  pra provar que o app e o site são do mesmo dono — sem isso, aparece a
  barra de endereço do navegador dentro do app, o que não passa a sensação
  de "app nativo".
- Revisão costuma ser mais rápida que a da Apple.

## O que as duas lojas exigem, sem exceção

- **Política de Privacidade publicada num link acessível** — obrigatório
  nas duas, ainda mais crítico aqui por ser um app financeiro (dados de
  gasto, renda, e agora dados de pagamento do Mercado Pago).
- **Formulário de "segurança de dados"**: Apple (Privacy Nutrition Labels) e
  Google (Data Safety) pedem uma declaração detalhada de quais dados o app
  coleta, com quem compartilha (aqui: Supabase, Mercado Pago) e por quê.
  Precisa ser preenchido com cuidado — declarar errado é motivo de rejeição
  ou, pior, problema depois de já estar no ar.
- **Ícones em todos os tamanhos exigidos** — hoje só existe um ícone único
  (1254×1254). Faltam os conjuntos completos: iOS pede o ícone em várias
  resoluções (culminando no de 1024×1024 pra App Store) e o Android pede
  ícone adaptativo (camadas separadas de primeiro plano/fundo).
- **Screenshots pra ficha da loja**: já existem screenshots de marketing
  gerados nesta sessão (`marketing/screenshots/`), mas as lojas pedem
  tamanhos específicos por classe de dispositivo (iPhone, iPad, tablets
  Android) — os atuais são screenshots de desktop (1440×900), não servem
  direto, precisam ser recapturados em resolução mobile.
- **Descrição da ficha, categoria do app, classificação etária** — conteúdo
  textual simples, mas precisa ser escrito.

## Ordem de trabalho sugerida

1. Decidir e confirmar o caminho (Capacitor, recomendado).
2. Resolver o checkout do Mercado Pago via navegador do sistema (não WebView) — maior risco técnico, testar isso primeiro.
3. Gerar o conjunto completo de ícones (todas as resoluções das duas plataformas).
4. Publicar uma Política de Privacidade (página nova no site).
5. Configurar o projeto Capacitor apontando pra `https://www.camfinx.online`.
6. Configurar Digital Asset Links (Android) e testar login/checkout dentro do app empacotado de verdade (emulador + dispositivo físico).
7. Registrar conta Apple Developer (US$99/ano) e Google Play Console (US$25 único).
8. Preencher os formulários de segurança de dados das duas lojas.
9. Capturar screenshots mobile nos tamanhos exigidos por loja.
10. Submeter Android primeiro (revisão mais rápida/tolerante) — usar o aprendizado antes de submeter iOS.
11. Se a Apple rejeitar por Guideline 4.2, adicionar push nativo e/ou biometria antes de resubmeter.

## Resumo de custo

| Item | Custo |
|---|---|
| Apple Developer Program | US$99/ano |
| Google Play Console | US$25 único |
| Trabalho de engenharia | Maior item — configuração Capacitor + fluxo de pagamento fora da WebView + push (se for atrás de aprovação na Apple) + ícones/assets |
