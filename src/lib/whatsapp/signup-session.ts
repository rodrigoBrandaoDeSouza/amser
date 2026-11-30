/**
 * Lê a mensagem WA_EMBEDDED_SIGNUP que a janela da Meta envia ao terminar o cadastro integrado.
 * Puro (sem servidor): roda no navegador e nos testes.
 *
 * v4: data.waba_id. v5: data.messaging_account_ids (lista; "substitui waba_id").
 * Aceita os dois para não depender da versão que a Meta efetivamente serviu.
 */
export type SignupSessionInfo = { event: string; phoneNumberId: string; wabaId: string; businessId: string | null };

type Raw = { event?: unknown; data?: Record<string, unknown> | null };

const asId = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

export function readSignupSession(msg: Raw): SignupSessionInfo {
  const d = msg.data ?? {};
  const accounts = Array.isArray(d.messaging_account_ids) ? d.messaging_account_ids.map(asId).filter(Boolean) : [];
  return {
    event: asId(msg.event),
    phoneNumberId: asId(d.phone_number_id),
    wabaId: asId(d.waba_id) || accounts[0] || "",
    businessId: asId(d.business_id) || null,
  };
}
