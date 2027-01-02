// GET /api/admin/campaigns                         every campaign with its totals
// GET /api/admin/campaigns?c=<id>&filter=&q=&page= one campaign: each email, and each person
//
// Read-only. Admin-gated like the other /api/admin routes. See _lib/campaigns.ts.

import type { Env, RequestData } from "../../_middleware";
import { json, err401, err403, err404 } from "../../_lib/errors";
import { CAMPAIGNS, PAGE, campaignTotals, campaignEmails, campaignPeople } from "../../_lib/campaigns";
import { lifepriceAudience } from "../../_lib/lifeprice";

const DEFAULT_ADMIN = "selva86@gmail.com";

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  const admin = (context.env as { ADMIN_EMAIL?: string }).ADMIN_EMAIL || DEFAULT_ADMIN;
  if ((u.email || "").toLowerCase() !== admin.toLowerCase()) return err403("Restricted.");

  const { DB, KV } = context.env;
  const p = new URL(context.request.url).searchParams;
  const id = p.get("c");
  if (id) {
    const c = CAMPAIGNS.find((x) => x.id === id);
    if (!c) return err404("No such campaign.");
    const page = Math.max(0, Math.min(1000, parseInt(p.get("page") || "0", 10) || 0));
    const [emails, people] = await Promise.all([
      campaignEmails(DB, c),
      campaignPeople(DB, c, p.get("filter") || "all", (p.get("q") || "").slice(0, 80), page),
    ]);
    return json({ id: c.id, name: c.name, about: c.about, emails, people: people.rows, total: people.total, page, page_size: PAGE });
  }

  const now = Math.floor(Date.now() / 1000);
  const [totals, at, all, audience, ...flags] = await Promise.all([
    campaignTotals(DB), KV.get("lifeprice:at"), KV.get("flag:lifeprice-all"), lifepriceAudience(DB, now),
    ...CAMPAIGNS.map((c) => c.flag ? KV.get(`flag:${c.flag}`) : null),
  ]);
  return json({
    campaigns: CAMPAIGNS.map((c, i) => ({
      id: c.id, name: c.name, about: c.about, on: flags[i] === "on", ...(totals.get(c.id) ?? { people: 0 }),
      ...(c.id === "lifeprice" ? { audience, include_all: all === "on", change_at: parseInt(at || "0", 10) || null } : {}),
    })),
  });
};
