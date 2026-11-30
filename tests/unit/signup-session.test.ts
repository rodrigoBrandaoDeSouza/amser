import { describe, expect, it } from "vitest";
import { readSignupSession } from "@/lib/whatsapp/signup-session";

describe("readSignupSession (mensagem WA_EMBEDDED_SIGNUP)", () => {
  it("v5: usa messaging_account_ids no lugar de waba_id", () => {
    const s = readSignupSession({
      event: "FINISH",
      data: { phone_number_id: "1111111111", is_on_biz_app: false, messaging_account_ids: ["2222222222"], primary_waac_ids: [], business_id: "3333333333" },
    });
    expect(s).toEqual({ event: "FINISH", phoneNumberId: "1111111111", wabaId: "2222222222", businessId: "3333333333" });
  });

  it("v5 coexistência: evento próprio e IDs numéricos", () => {
    const s = readSignupSession({ event: "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING", data: { phone_number_id: 123456789, messaging_account_ids: [987654321] } });
    expect(s.wabaId).toBe("987654321");
    expect(s.phoneNumberId).toBe("123456789");
    expect(s.businessId).toBeNull();
  });

  it("v4: continua lendo waba_id", () => {
    const s = readSignupSession({ event: "FINISH", data: { phone_number_id: "1111111111", waba_id: "4444444444", business_id: "3333333333" } });
    expect(s.wabaId).toBe("4444444444");
  });

  it("sem conta: devolve vazio (o servidor recusa com mensagem clara)", () => {
    expect(readSignupSession({ event: "FINISH", data: { phone_number_id: "1", messaging_account_ids: [] } }).wabaId).toBe("");
    expect(readSignupSession({ event: "FINISH" }).phoneNumberId).toBe("");
  });
});
