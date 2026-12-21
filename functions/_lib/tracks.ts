// Server-side certification tracks manifest + eligibility computation.
//
// Generated at build time by _build/build_tracks_manifest.py from
// _build/tracks-source.json (hand-authored) + functions/_data/exercise-manifest.json
// (derived). Bundled into the function — no runtime fetch.
//
// The runtime exposes:
//   - getAllTracks() / getTrack(id)         : flagship track manifest access
//   - getAllCourseCerts() / getCourseCert(id): per-course credential access
//   - getCredential(id)                     : either tier, by id
//   - computeEligibility(solvedSet, track)  : pure progress calculation
//   - generatePublicId()                    : RST-YYYY-XXXXXX format
//   - getIssuer()                           : issuer metadata for Open Badges
//
// One certificate per roadmap track (2026-10). A track's "hubs" are its
// published lessons; each hub's total is that lesson's graded checks.
// Eligibility model: a user is eligible when (solved checks in the track's
// lessons) / (total checks) >= track.threshold (default 0.8). Whether they may
// CLAIM it also needs track.open and a plan that covers the track (mint.ts).
// "Solved" means an `exercise_attempts` row exists with passed=1, regardless
// of when it was recorded (so backfilled anon solves count fully).

import tracksJson from "../_data/tracks.json";

export interface TrackSkill {
  name: string;
  level: string; // "Beginner" | "Intermediate" | "Advanced"
}

export interface TrackHub {
  slug: string;
  url: string;
  total: number;
}

export interface Track {
  // ---- two-tier fields. Absent on a flagship Track Certification, which is
  // why they are all optional: `kind` undefined means "track". A Course
  // Certificate carries kind "course" and is keyed "course:<course_id>".
  kind?: "track" | "course";
  course_id?: string;        // the courses.json course_id, course tier only
  section?: number;          // roadmap section the course sits in
  parent_track_id?: string;  // the flagship track this course rolls up to
  parent_track_name?: string;// that track as the roadmap shows it, e.g. "Applied Statistician"
  free?: boolean;          // mintable without Pro (flag:free-foundations-cert)
  open?: boolean;          // claimable now; false while the track is still being published
  roadmap_track?: string;  // roadmap key the track maps to (foundations, analyst, ds, ts, researcher, developer)
  roadmap_url?: string;
  code?: string;           // two-letter seal code (RF, DA, DS, FC, RS, RD)
  mastery?: string;        // the phrase in "Demonstrated mastery of ___"
  lessons?: number;        // published lessons in the track
  sections?: number;       // roadmap sections that have published lessons
  id: string;
  name: string;
  tagline: string;
  description: string;
  color_primary: string;
  color_accent: string;
  icon: string;
  skills: TrackSkill[];
  threshold: number;
  xp_award: number;
  total_exercises: number;
  hubs: TrackHub[];
}

export interface Issuer {
  id: string;
  name: string;
  url: string;
  email: string;
  image: string;
  description: string;
}

interface ManifestShape {
  version: number;
  issuer: Issuer;
  threshold_default: number;
  xp_award: number;
  tracks: Track[];
  // Sibling array, not folded into tracks[]: getAllTracks() has callers that
  // render one card per row, and handing them ~83 extra rows would break every
  // one of them. Optional so a deploy carrying an older tracks.json still boots.
  courses?: Track[];
  course_xp_award?: number;
}

const manifest = tracksJson as ManifestShape;

export function getAllTracks(): Track[] {
  return manifest.tracks;
}

export function getTrack(trackId: string): Track | null {
  return manifest.tracks.find(t => t.id === trackId) || null;
}

// Course Certificates. Separate accessors so nothing that wants the 7 flagship
// tracks can pick these up by accident.
export function getAllCourseCerts(): Track[] {
  return manifest.courses || [];
}

export function getCourseCert(id: string): Track | null {
  return (manifest.courses || []).find(c => c.id === id) || null;
}

// Either tier, by id. This is what every certificate-reading surface should
// call: /api/cert/mint, /cert/<id>, the Open Badges endpoint and the profile
// share card all take an id out of the database and cannot know which tier it
// came from. getTrack() is checked first so a flagship id can never be
// shadowed, and the "course:" prefix keeps the two id spaces disjoint anyway.
export function getCredential(id: string): Track | null {
  return getTrack(id) || getCourseCert(id);
}

// True for a credential minted from the course tier. Reads the field rather
// than the id prefix so a row is judged by what the manifest says it is.
export function isCourseCert(cred: Track | null | undefined): boolean {
  return !!cred && cred.kind === "course";
}

export function getIssuer(): Issuer {
  return manifest.issuer;
}

export interface TrackProgress {
  track: Track;
  solved: number;
  pct: number;          // 0..1 ratio of solved/total
  eligible: boolean;    // pct >= threshold
}

// Computes progress for a single track given a set of solved (hub, exercise)
// pairs encoded as "hub_slug/exercise_id" strings. The caller passes a Set
// for O(1) membership tests over what may be thousands of solves.
export function computeTrackProgress(
  track: Track, solvedByHub: Map<string, Set<string>>,
): TrackProgress {
  let solved = 0;
  for (const hub of track.hubs) {
    const ids = solvedByHub.get(hub.slug);
    if (!ids) continue;
    // Capped at the lesson's current check count: a renamed or removed check
    // that was solved earlier can never push anyone past 100% of a lesson.
    solved += Math.min(ids.size, hub.total);
  }
  const pct = track.total_exercises > 0 ? solved / track.total_exercises : 0;
  return {
    track,
    solved,
    pct,
    eligible: pct >= track.threshold,
  };
}

// Cryptographically-random 6-char base36 ID prefixed with year:
//   RST-2026-A7K3F9
// 36^6 = 2,176,782,336 IDs per year — collision probability negligible.
// Uses crypto.getRandomValues for unpredictability (don't want sequential
// IDs that leak total cert count).
export function generatePublicId(now?: Date): string {
  const d = now ?? new Date();
  const year = d.getUTCFullYear();
  const buf = new Uint8Array(6);
  crypto.getRandomValues(buf);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[buf[i] % alphabet.length];
  }
  return `RST-${year}-${suffix}`;
}

// Validates a user-supplied public ID looks plausible before doing a DB query.
// Cheap defence against bad URLs and SQL noise.
export function isValidPublicId(id: string): boolean {
  return /^RST-\d{4}-[A-Z0-9]{6}$/.test(id);
}
