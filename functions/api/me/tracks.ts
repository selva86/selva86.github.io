// GET /api/me/tracks
//
// Returns the current user's progress across every certification track:
//   {
//     tracks: [{
//       id, name, tagline, color_primary, color_accent, icon, skills,
//       threshold, total_exercises, solved, pct, eligible,
//       minted: { public_id, verify_url, issued_at } | null
//     }, ...]
//   }
//
// Powers:
//   - /account-certificates.html (progress bars + claim buttons)
//   - exercise-hub.js post-completion claim CTA
//   - The future dashboard
//
// One D1 query (getSolvedByHub) covers all 5 tracks; eligibility is computed
// in pure JS from the resulting Map. listCertificates is a second query.
//
// ?include=courses additionally returns `courses: [...]`, one row per Course
// Certificate. It costs NO extra database work: solvedByHub, certs and access
// are already loaded above, and a course's progress is the same pure function
// over the same Map. Callers that do not ask for it see a byte-identical
// response, which is why the flag is opt-in rather than always-on.

import type { Env, RequestData } from "../../_middleware";
import { json, err401 } from "../../_lib/errors";
import { getSolvedByHub, listCertificates } from "../../_lib/db";
import { getAllTracks, getAllCourseCerts, computeTrackProgress } from "../../_lib/tracks";
import { certAccess, claimBlock } from "../../_lib/cert-access";

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();

  const [solvedByHub, certs, access] = await Promise.all([
    getSolvedByHub(context.env.DB, u.id),
    listCertificates(context.env.DB, u.id),
    certAccess(context.env, u),
  ]);
  const mintedByTrack = new Map<string, { public_id: string | null; issued_at: number }>();
  for (const c of certs) {
    mintedByTrack.set(c.track, { public_id: c.public_id, issued_at: c.issued_at });
  }

  const origin = new URL(context.request.url).origin;
  const tracks = getAllTracks().map(t => {
    const p = computeTrackProgress(t, solvedByHub);
    const minted = mintedByTrack.get(t.id);
    // block: null = the plan covers it; "closed" | "needs_pro" | "needs_track".
    const block = claimBlock(access, t);
    return {
      id: t.id,
      name: t.name,
      code: t.code,
      mastery: t.mastery,
      roadmap_track: t.roadmap_track,
      roadmap_url: t.roadmap_url,
      free: !!t.free,
      open: !!t.open,
      lessons: t.lessons,
      block,
      // The only flag a Claim button should read: eligible, open, covered, not yet minted.
      claimable: p.eligible && !block && !(minted && minted.public_id),
      tagline: t.tagline,
      color_primary: t.color_primary,
      color_accent: t.color_accent,
      icon: t.icon,
      skills: t.skills,
      threshold: t.threshold,
      total_exercises: t.total_exercises,
      solved: p.solved,
      pct: p.pct,
      eligible: p.eligible,
      minted: minted && minted.public_id ? {
        public_id: minted.public_id,
        verify_url: `${origin}/cert/${minted.public_id}`,
        issued_at: minted.issued_at,
      } : null,
    };
  });

  // True total of solved exercises across ALL hubs (not just the 5 cert
  // tracks) — the dashboard's "Exercises solved" stat. solvedByHub is already
  // loaded, so this is free.
  let total_solved = 0;
  for (const ids of solvedByHub.values()) total_solved += ids.size;

  // Opt-in second tier. Same three inputs, no further queries.
  const include = (new URL(context.request.url).searchParams.get("include") || "")
    .split(",").map(x => x.trim()).filter(Boolean);
  if (!include.includes("courses")) return json({ tracks, total_solved });

  const courses = getAllCourseCerts().map(c => {
    const p = computeTrackProgress(c, solvedByHub);
    const minted = mintedByTrack.get(c.id);
    const block = claimBlock(access, c);
    return {
      id: c.id,
      course_id: c.course_id,
      kind: "course" as const,
      name: c.name,
      roadmap_track: c.roadmap_track,
      section: c.section,
      parent_track_id: c.parent_track_id,
      parent_track_name: c.parent_track_name,
      code: c.code,
      free: !!c.free,
      open: !!c.open,
      lessons: c.lessons,
      threshold: c.threshold,
      xp_award: c.xp_award,
      total_exercises: c.total_exercises,
      solved: p.solved,
      pct: p.pct,
      eligible: p.eligible,
      block,
      // Identical rule to the track tier: eligible, open, plan covers it, and
      // not already held. The Claim button reads this and nothing else.
      claimable: p.eligible && !block && !(minted && minted.public_id),
      minted: minted && minted.public_id ? {
        public_id: minted.public_id,
        verify_url: `${origin}/cert/${minted.public_id}`,
        issued_at: minted.issued_at,
      } : null,
    };
  });

  return json({ tracks, total_solved, courses });
};
