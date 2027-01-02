// GET /api/me/emails            the daily emails this reader has been sent
// GET /api/me/emails?key=seq:4  the words of one of them
//
// Everything is worked out in _lib/inbox.ts; /api/me/dash carries the same
// list, so a dashboard load does not call this for it.

import type { Env, RequestData } from "../../_middleware";
import { json, err401, jsonError } from "../../_lib/errors";
import { buildInbox, readEmail } from "../../_lib/inbox";

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  const key = new URL(context.request.url).searchParams.get("key");
  if (key === null) return json(await buildInbox(context.env, u));
  const mail = await readEmail(context.env, u, key);
  return mail ? json(mail) : jsonError(404, "no_email", "No such email");
};
