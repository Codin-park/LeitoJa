# LeitoJá

**Pedidos de vaga hospitalar completos e verificáveis, montados por IA a partir do prontuário, e uma fila de regulação em tempo real ordenada por gravidade.**

🔗 **Página do projeto:** https://leitoja.vercel.app (explica o que o LeitoJá faz e para quem)
🔐 **Entrar no sistema:** https://leitoja.vercel.app/login

> Todos os pacientes são **fictícios** (gerados por script), inclusive os usados para treinar o modelo de sepse. Nenhum dado real de paciente é usado. O LeitoJá não faz diagnóstico nem prescrição: a IA organiza o pedido e quem decide é sempre o médico.

---

## Para o júri: como testar

### Contas de teste

| Perfil | E-mail | Senha | O que faz |
| --- | --- | --- | --- |
| **Hospital Solicitante** | `solicitante@leitoja.test` | `LeitoJa-demo-2026` | Vê os pacientes do seu hospital, gera e envia pedidos de vaga |
| **Central de Regulação** | `central@leitoja.test` | `LeitoJa-demo-2026` | Vê a fila de pedidos e aprova, nega ou pede complemento |
| **Secretaria de Saúde (admin)** | `admin@leitoja.test` | `LeitoJa-demo-2026` | Cria usuários (com perfil e hospital) e desativa acessos |

Na tela de login também há botões **"Contas de demonstração"** que entram com um clique.

> **Não há cadastro aberto, de propósito:** num sistema de regulação, o acesso é concedido pela secretaria de saúde, com perfil e hospital definidos. Se qualquer pessoa pudesse se cadastrar, poderia se passar por regulador. Por isso existe o perfil **Secretaria (admin)**, que cria e desativa usuários.

> **Dica:** abra o Solicitante numa janela normal e a Central numa **janela anônima**, lado a lado. Assim dá para ver o pedido chegando na fila em tempo real. O mesmo navegador só guarda uma sessão por vez.

### Roteiro de 5 minutos

1. **Entre como Solicitante.** A lista mostra os pacientes internados do hospital, com NEWS2 e sinais vitais.
2. **Abra um paciente** e veja o prontuário (evoluções escritas com abreviações, como na vida real), o NEWS2 e o **risco de sepse**.
3. **Clique em "Gerar pedido de vaga".** Em 10 a 40 segundos a IA monta o pedido: motivo, especialidade, tipo de leito, prioridade, resumo clínico, exames e pendências.
4. **Clique nas fontes** ao lado de cada frase do resumo: aparece o trecho original do prontuário de onde ela saiu.
5. **Edite o que quiser e envie para a central.**
6. **Na janela da Central**, o pedido aparece na fila sem recarregar a página, já posicionado pela gravidade.
7. **Abra o pedido e decida:** aprovar (escolhendo o hospital de destino), negar (motivo obrigatório) ou pedir complemento (a pergunta volta para o solicitante, que responde e devolve o pedido à fila).
8. **Veja o Painel:** tempo médio até a decisão, % aprovados e negados, motivos de negativa.
9. **Entre como Secretaria (admin)** para ver a gestão de acessos: criar um usuário com perfil e hospital, e desativar o acesso de alguém.

---

## O problema

Hospitais pequenos pedem vaga em hospitais maiores por meio de uma central de regulação. O médico regulador recebe pedidos incompletos e confusos, demora para analisar e muitas vezes devolve ou nega por falta de informação.

## A solução

- **Pedido completo na origem:** a IA lê o prontuário e monta o pedido estruturado, apontando o que falta para ele ser aprovado (ex.: "falta gasometria recente") **antes** do envio.
- **IA verificável:** cada afirmação do resumo cita o trecho do prontuário de onde saiu. O sistema confere se a citação existe de verdade; frase sem fonte válida é descartada. A IA nunca inventa dado.
- **Gravidade calculada, não opinada:** o NEWS2 é calculado pelo sistema a partir dos sinais vitais (tabela oficial do Royal College of Physicians), nunca pela IA.
- **Fila por gravidade e em tempo real:** prioridade → NEWS2 → tempo de espera.
- **A IA sugere, o médico decide:** o solicitante revisa e edita tudo; quem aprova ou nega é sempre o regulador.

## Risco de sepse (machine learning — demonstração com dados fictícios)

O LeitoJá mostra, ao lado do NEWS2, um **risco de sepse** calculado por um modelo de machine learning (*gradient boosting*, scikit-learn) que roda dentro do próprio site, em TypeScript, sem servidor Python.

> ⚠️ **Os dados de treino são 100% fictícios.** Foram gerados por um script nosso (`ml/gerar_ficticio.py`): 15.000 pacientes inventados, hora a hora, em que os sinais vitais e exames pioram seguindo uma **regra que nós mesmos escrevemos**. Por isso, o modelo **apenas decora essa regra (overfitting)**. O acerto alto (AUROC 0,98) não mede nada clínico: mede só o quanto ele reaprendeu a regra do gerador. O recurso serve para **demonstrar o pipeline de ML** (gerar dados → treinar em Python → exportar → rodar no site), **não tem valor clínico**, não faz diagnóstico e **não altera a ordem da fila**.
>
> Com dados reais e autorização (por exemplo, de um hospital parceiro com aprovação ética), o mesmo pipeline poderia ser treinado e validado de verdade.

## Tecnologia

- **Next.js 15** (App Router) + TypeScript + Tailwind + shadcn/ui
- **Supabase:** Postgres, autenticação, Realtime e regras de acesso por perfil (RLS): o hospital só vê os próprios pacientes; a central só vê pedidos enviados
- **Vercel AI SDK** + **Google Gemini** com saída estruturada (`generateObject` + zod)
- **scikit-learn** para treinar o modelo de sepse com dados fictícios (pasta `ml/`)
- Prontuário em formato inspirado em **FHIR** (Patient, Observation, Condition, MedicationStatement)
- Deploy na **Vercel**

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha as chaves do Supabase e do Gemini
```

1. No SQL Editor do Supabase, rode em ordem os arquivos de `supabase/migrations/` (`0001`, `0002`, `0003`).
2. Popule o banco e crie as contas de teste:

```bash
npm run seed
```

3. Suba o servidor:

```bash
npm run dev
```

Outros comandos:

- `npm run seed:demo`: **recria a demonstração inteira** (pacientes, contas e uma fila de 8 pedidos com prioridades P1 a P4, gerados pela IA). Apaga os dados atuais; leva ~30 s
- `npm test`: testes (NEWS2 e modelo de sepse)
- `npm run seed:users`: recria só as contas de teste, sem apagar dados
- Treinar o modelo de sepse de novo (dados fictícios): `python3 -m venv ml/.venv && ml/.venv/bin/pip install scikit-learn pandas numpy`, depois `python3 -I ml/gerar_ficticio.py ml/data/ficticio.csv` e `ml/.venv/bin/python -I ml/train.py ml/data/ficticio.csv lib/ml/sepsis-model.json`

## Limitações conhecidas

- Todos os dados são fictícios, inclusive os de treino do modelo de sepse, que por isso só decora a regra do gerador (overfitting) e não tem valor clínico.
- Sem integração com prontuário eletrônico nem com o SISREG (proposta futura, via FHIR).
- O LeitoJá não cria leito: a negativa por falta de vaga continua existindo. A promessa é decidir mais rápido e negar menos por falta de informação.
