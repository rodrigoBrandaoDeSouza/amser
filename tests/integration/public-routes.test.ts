import { beforeEach, describe, expect, it } from "vitest";
import { POST as bookRoute } from "@/app/api/public/[slug]/appointments/route";
import { getAvailability } from "@/lib/scheduling/booking";
import { addDays, localDate } from "@/lib/time";
import { TZ, makeTenant, resetDb } from "./helpers";

beforeEach(resetDb);

let ipN = 0;
function post(slug: string, body: unknown, ip: string) {
  const req = new Request(`http://localhost/api/public/${slug}/appointments`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
  return bookRoute(req, { params: Promise.resolve({ slug }) });
}

describe("rota pública de agendamento", () => {
  it("erros de digitação dizem o campo e não esgotam o limite de tentativas", async () => {
    const { tenant, service, pros } = await makeTenant();
    const ip = `10.9.0.${++ipN}`;
    const [slot] = await getAvailability({ tenant, serviceId: service.id, professionalId: pros[0].id, date: addDays(localDate(new Date(), TZ), 2) });
    const body = (customer: object) => ({ serviceId: service.id, professionalId: pros[0].id, startsAt: slot.startsAt, customer: { name: "Carla Souza", phone: "(11) 98888-7777", consentWhatsapp: true, ...customer } });

    for (let i = 0; i < 12; i++) {
      const r = await post(tenant.slug, body({ phone: "1234" }), ip);
      expect(r.status).toBe(422);
      expect((await r.json()).message).toBe("Telefone inválido. Use DDD + número.");
    }
    const e = await post(tenant.slug, body({ email: "carla@gmail" }), ip);
    expect((await e.json()).message).toMatch(/E-mail inválido/);

    const ok = await post(tenant.slug, body({}), ip);
    expect(ok.status).toBe(201);
  });

  it("tentativas válidas repetidas ainda são limitadas por IP", async () => {
    const { tenant, service, pros } = await makeTenant();
    const ip = `10.9.1.${++ipN}`;
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      // Horário inexistente: passa na validação, conta no limite, devolve 409.
      const r = await post(tenant.slug, { serviceId: service.id, professionalId: pros[0].id, startsAt: "2030-02-05T03:17:00.000Z", customer: { name: "Carla Souza", phone: `(11) 9${String(1000 + i)}-7777`, consentWhatsapp: true } }, ip);
      statuses.push(r.status);
    }
    expect(statuses.slice(0, 10)).toEqual(Array(10).fill(409));
    expect(statuses[10]).toBe(429);
  });
});
