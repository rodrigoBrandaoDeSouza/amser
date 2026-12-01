# ADR 0017 — Resposta automática no WhatsApp

**Status:** aceita · **Data:** 2026-12-01 · Complementa as ADRs 0011 e 0015

**Contexto.** O dono de salão está com as mãos ocupadas atendendo e não responde o WhatsApp na hora. Quem escreve para marcar horário fica esperando e às vezes desiste. O app WhatsApp Business tem saudação e mensagem de ausência, mas sem o link de agendamento do Amser. Um chatbot (identificar cliente, consultar e criar horários) é da Fase 3 (spec §3 e §11) e continua fora de escopo.

**Decisão.** Uma **resposta automática** configurável em `/painel/mensagens`. Não é chatbot: o texto é fixo, escrito pela empresa e enviado no máximo uma vez por contato.
- **Texto livre, sem template.** Quem escreve abre a janela de atendimento de 24h, e dentro dela a Meta aceita texto livre. Por isso não depende de aprovação de modelo.
- **Variáveis:**
  - `{nome}` é o primeiro nome do perfil do WhatsApp, só com letras. Sem nome, a variável some sem deixar vírgula sobrando.
  - `{negocio}` é o nome do negócio.
  - `{link}` é o link da página de agendamento, o mesmo do "Link para a bio".
- **Quando responde:**
  - `always`: sempre;
  - `outside_hours`: só fora do expediente. A empresa está "atendendo" se algum profissional ativo tem horário naquele instante, no fuso da unidade dele, e não está bloqueado. Um bloqueio para todos, como feriado, fecha a empresa.
- **Intervalo por contato:** 12h, 1 dia, 3 dias ou 7 dias, para não repetir a cada mensagem da conversa. A reserva é atômica (`INSERT … ON CONFLICT DO UPDATE … WHERE last_sent_at <= corte`), então webhooks simultâneos não duplicam. Se o envio falha, a reserva é desfeita.
- **Mensagens que recebem a resposta:** texto e mídia (foto, áudio, vídeo, documento, figurinha, localização, contato). Botões de resposta rápida, reações e "SAIR" seguem os fluxos que já existiam.
- **Opt-out:** quem saiu das mensagens automáticas não recebe.
- **Dados (LGPD):** a tabela `whatsapp_auto_replies` guarda só `HMAC(SESSION_SECRET, tenant + número)` e a data do último envio. Não guarda o número nem o texto da conversa. As linhas são apagadas depois de 30 dias, na janela diária de retenção.
- **Cobrança:** a resposta é mensagem de atendimento (gratuita na Meta) e não entra na franquia de mensagens.
- **Coexistência:** o painel avisa para desligar a saudação ou a ausência do app WhatsApp Business, para a pessoa não receber duas respostas.

**Consequências.**
- Uma falha no envio nunca afeta o webhook nem a agenda. A falha é registrada no log, e a próxima mensagem da pessoa tenta de novo.
- Se `SESSION_SECRET` mudar, o intervalo recomeça. Na pior hipótese, um contato recebe a resposta uma vez a mais.
