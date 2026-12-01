"use client";

import { useRef, useState } from "react";
import { Field, Select, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AUTO_REPLY_COOLDOWNS, AUTO_REPLY_MAX, renderAutoReply, type AutoReplyMode } from "@/lib/whatsapp/auto-reply-text";
import { saveAutoReplyAction } from "../actions-mensagens";

const VARS = [
  { token: "{nome}", label: "Nome de quem escreveu" },
  { token: "{negocio}", label: "Nome do negócio" },
  { token: "{link}", label: "Link de agendamento" },
];

/** Resposta automática do WhatsApp: liga/desliga, texto com variáveis e prévia ao vivo. */
export function AutoReplyEditor(props: {
  initial: { enabled: boolean; mode: AutoReplyMode; text: string; cooldownHours: number; sentLastWeek: number };
  business: string;
  link: string;
  coexistence: boolean;
}) {
  const [enabled, setEnabled] = useState(props.initial.enabled);
  const [mode, setMode] = useState<AutoReplyMode>(props.initial.mode);
  const [text, setText] = useState(props.initial.text);
  const ref = useRef<HTMLTextAreaElement>(null);
  const preview = renderAutoReply(text, { profileName: "Maria", business: props.business, link: props.link });

  function insert(token: string) {
    const el = ref.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const next = text.slice(0, start) + token + text.slice(end);
    if (next.length > AUTO_REPLY_MAX) return;
    setText(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <form action={saveAutoReplyAction} className="rounded-2xl border border-line bg-white" aria-labelledby="auto-reply-title">
      <label className="flex min-h-16 cursor-pointer items-center gap-4 p-4 sm:p-5">
        <span className="min-w-0 flex-1">
          <span id="auto-reply-title" className="block text-[17px] font-semibold tracking-tight">Resposta automática</span>
          <span className="block text-sm text-ink-soft">
            {enabled ? "Quem mandar mensagem para o seu WhatsApp recebe este texto na hora." : "Desligada. Quem escreve espera você responder."}
          </span>
        </span>
        <input
          type="checkbox"
          name="autoReplyEnabled"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="peer sr-only"
        />
        {/* Interruptor visual; o checkbox real fica acessível ao leitor de tela. */}
        <span
          aria-hidden
          className="relative h-8 w-13 shrink-0 rounded-full bg-line transition peer-checked:bg-mint peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-plum after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
        />
      </label>

      <div className={`grid gap-5 border-t border-line p-4 sm:p-5 lg:grid-cols-[1fr_300px] ${enabled ? "" : "opacity-60"}`}>
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Quando responder</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["always", "Sempre", "Bom para quem está com as mãos ocupadas atendendo."],
                  ["outside_hours", "Só fora do expediente", "Usa os horários da equipe e os bloqueios para todos, como feriados."],
                ] as const
              ).map(([value, title, hint]) => (
                <label
                  key={value}
                  className={`flex min-h-11 cursor-pointer gap-3 rounded-xl border p-3 ${mode === value ? "border-plum bg-plum-wash" : "border-line"}`}
                >
                  <input type="radio" name="autoReplyMode" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-0.5 size-5 accent-plum" />
                  <span>
                    <span className="block text-[15px] font-semibold">{title}</span>
                    <span className="block text-sm text-ink-soft">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="autoReplyText" className="flex items-baseline justify-between text-sm font-semibold">
              Mensagem
              <span className={`text-xs font-normal ${text.length > AUTO_REPLY_MAX - 50 ? "text-alert" : "text-ink-faint"}`}>
                {text.length}/{AUTO_REPLY_MAX}
              </span>
            </label>
            <Textarea
              ref={ref}
              id="autoReplyText"
              name="autoReplyText"
              rows={6}
              maxLength={AUTO_REPLY_MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="leading-relaxed"
            />
            <div className="flex flex-wrap gap-2" aria-label="Inserir no texto">
              {VARS.map((v) => (
                <button
                  key={v.token}
                  type="button"
                  onClick={() => insert(v.token)}
                  className="min-h-9 rounded-full border border-line bg-paper px-3 text-sm text-ink-soft hover:border-plum hover:text-plum"
                >
                  + {v.label}
                </button>
              ))}
            </div>
            {!text.includes("{link}") && text.trim() && (
              <p className="text-sm text-honey">Dica: com o link de agendamento, muita gente marca sozinha sem esperar você.</p>
            )}
          </div>

          <Field label="A mesma pessoa recebe de novo depois de" hint="Evita repetir a resposta a cada mensagem de uma conversa.">
            <Select name="autoReplyCooldownHours" defaultValue={String(props.initial.cooldownHours)}>
              {AUTO_REPLY_COOLDOWNS.map((c) => (
                <option key={c.hours} value={c.hours}>{c.label}</option>
              ))}
            </Select>
          </Field>

          {props.coexistence && (
            <p className="rounded-xl bg-honey-wash px-3 py-2.5 text-sm text-ink">
              Seu número também está no app WhatsApp Business. Se a mensagem de saudação ou de ausência do app estiver ligada, desligue uma das duas para a pessoa
              não receber duas respostas.
            </p>
          )}
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Como a pessoa vê</p>
          <div className="space-y-2 rounded-2xl bg-[#e7ddd3] p-3" aria-label="Prévia da resposta automática">
            <div className="ml-auto w-fit max-w-[85%] rounded-xl rounded-tr-none bg-[#d9fdd3] px-3 py-2 text-[14px] text-[#111b21]">Oi! Queria marcar um horário</div>
            <div className="w-fit max-w-[92%] whitespace-pre-line break-words rounded-xl rounded-tl-none bg-white px-3 py-2 text-[14px] leading-snug text-[#111b21]">
              {preview || <span className="text-ink-faint">Escreva a mensagem ao lado.</span>}
            </div>
          </div>
          <p className="mt-2 text-xs text-ink-soft">
            Mensagens de texto, áudio e foto recebem a resposta. Quem pediu para sair das mensagens automáticas não recebe.
            {props.initial.sentLastWeek > 0 &&
              ` Nos últimos 7 dias, ${props.initial.sentLastWeek === 1 ? "1 pessoa recebeu" : `${props.initial.sentLastWeek} pessoas receberam`}.`}
          </p>
        </div>

        <SubmitButton className="w-full sm:w-auto lg:col-span-2 lg:justify-self-start">Salvar resposta automática</SubmitButton>
      </div>
    </form>
  );
}
