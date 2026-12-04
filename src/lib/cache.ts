import type { RepoSnapshot } from "./ai/buildPrompt";
import type { CommitWeek, RecentCommit } from "../services/github";
import { parseGithubUrl } from "../utils/parseGithubUrl";
import { readRepoParam } from "../utils/repoParam";

/** Every key this app saves results under starts with this, so "Start over" can find them all. */
const PREFIX = "readme-generator:";

/** A saved JSON value, or null when there is none, storage is blocked or the entry is damaged. */
function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

/** Save a value, or remove the key for null. A full or blocked storage only means the next visit asks again. */
function writeJson(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The page works the same without the saved copy.
  }
}

/** Remove every saved result and answer. Settings such as the token stay. */
export function clearSavedResults() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage blocked: nothing was saved.
  }
}

// -------------------------
// The last generated result
// -------------------------

/**
 * The last generated result, kept in this browser so a reload shows it at once
 * while GitHub is checked again in the background.
 *
 * Only public repositories are stored (a private repo's files never go to browser
 * storage), only the last one, and only for a week.
 */
const RESULT_KEY = `${PREFIX}last-result`;
const RESULT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
// shortcut: very large repos (huge file trees) are simply not cached; storage allows about 5 MB.
const RESULT_MAX_CHARS = 1_500_000;

export interface CachedResult {
  key: string;
  savedAt: number;
  snapshot?: RepoSnapshot;
  readme?: string;
  repoName?: string;
  activity?: CommitWeek[];
  commits?: RecentCommit[];
}

export const repoKey = (owner: string, repo: string) => `${owner}/${repo}`.toLowerCase();

function read(): CachedResult | null {
  const entry = readJson<CachedResult>(RESULT_KEY);
  if (!entry?.key || Date.now() - entry.savedAt > RESULT_MAX_AGE_MS) return null;
  return entry;
}

export function loadResult(key: string): CachedResult | null {
  const entry = read();
  return entry?.key === key ? entry : null;
}

/** The saved result for the repository named in the address bar, if there is one. */
export function cachedForAddress(): CachedResult | null {
  const raw = readRepoParam();
  const parsed = raw ? parseGithubUrl(raw) : null;
  return parsed?.success && parsed.data ? loadResult(repoKey(parsed.data.owner, parsed.data.repo)) : null;
}

/**
 * Save part of a result. The generator creates the entry (with `snapshot`); the other hooks only add to an
 * entry that already exists, so nothing is ever stored for a repo the generator did not accept.
 */
export function saveResult(key: string, patch: Partial<Omit<CachedResult, "key" | "savedAt">>) {
  const existing = loadResult(key);
  if (patch.snapshot) {
    if (patch.snapshot.metadata.isPrivate) return writeJson(RESULT_KEY, null);
  } else if (!existing) {
    return;
  }
  const entry: CachedResult = { ...(existing ?? { key }), ...patch, key, savedAt: Date.now() };
  writeJson(RESULT_KEY, JSON.stringify(entry).length > RESULT_MAX_CHARS ? null : entry);
}

/** Changes when the repo's content changes (not when only stars or watchers do); decides whether to redo the AI summary. */
export function fingerprint(s: RepoSnapshot): string {
  const text = JSON.stringify([
    s.metadata.description,
    s.metadata.license,
    s.metadata.topics,
    s.languages.map((l) => [l.name, Math.round(l.percentage)]),
    s.tree.map((e) => e.path),
  ]);
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return String(hash >>> 0);
}

/**
 * AI answers, kept per repository so going back to one costs no AI request. Each answer carries the
 * fingerprint of the repo it was written for. Only public repositories ever get one.
 */
const AI_KEY = `${PREFIX}ai`;
const AI_MAX_REPOS = 20;

export interface AiAnswer {
  text: string;
  fingerprint: string;
}

interface AiEntry {
  savedAt: number;
  summary?: AiAnswer;
  readme?: AiAnswer;
}

const readAi = () => readJson<Record<string, AiEntry>>(AI_KEY) ?? {};

export const loadAi = (key: string): AiEntry | undefined => readAi()[key];

/** Save one answer; the least recently written repositories are dropped past the limit. */
export function saveAi(key: string, patch: Omit<AiEntry, "savedAt">) {
  const all = readAi();
  all[key] = { ...all[key], ...patch, savedAt: Date.now() };
  const newest = Object.entries(all).sort(([, a], [, b]) => b.savedAt - a.savedAt);
  writeJson(AI_KEY, Object.fromEntries(newest.slice(0, AI_MAX_REPOS)));
}

export function removeAi(key: string) {
  const all = readAi();
  if (!(key in all)) return;
  delete all[key];
  writeJson(AI_KEY, all);
}

// --------------
// GitHub answers
// --------------

/**
 * GitHub answers kept in this browser for an hour, so a reload or the same repository again costs
 * nothing from the rate limit. Only public repositories are stored, even when a token is used.
 */
const GITHUB_KEY = `${PREFIX}github`;
const GITHUB_MAX_AGE_MS = 60 * 60 * 1000;
// shortcut: oldest answers are dropped past this size (storage allows about 5 MB); move to IndexedDB if big repos keep missing.
const GITHUB_MAX_CHARS = 2_000_000;

interface GithubEntry {
  at: number;
  body: unknown;
}

/** "/repos/Owner/Repo/rest" -> ["/repos/owner/repo", "/rest"]; file paths in the rest keep their case. */
function split(path: string): [string, string] {
  const repo = /^\/repos\/[^/?]+\/[^/?]+/.exec(path)?.[0] ?? "";
  return [repo.toLowerCase(), path.slice(repo.length)];
}

function readGithub(): Record<string, GithubEntry> {
  const all = readJson<Record<string, GithubEntry>>(GITHUB_KEY) ?? {};
  return Object.fromEntries(Object.entries(all).filter(([, e]) => Date.now() - e?.at < GITHUB_MAX_AGE_MS));
}

/** The saved answer for an API path; `body` is null for a saved "not found". */
export const loadGithub = (path: string): GithubEntry | undefined => readGithub()[split(path).join("")];

export function saveGithub(path: string, body: unknown) {
  const [repo, rest] = split(path);
  let all = readGithub();
  if (rest === "") {
    // The repository's own answer says whether anything about it may be stored.
    if ((body as { private?: boolean } | null)?.private !== false) {
      all = Object.fromEntries(Object.entries(all).filter(([k]) => k !== repo && !k.startsWith(`${repo}/`) && !k.startsWith(`${repo}?`)));
      body = undefined;
    }
  } else if (!all[repo]) {
    return; // not known to be public
  }
  if (body !== undefined) all[repo + rest] = { at: Date.now(), body };

  const oldestFirst = Object.entries(all).sort(([, a], [, b]) => a.at - b.at);
  const sizes = oldestFirst.map((e) => JSON.stringify(e).length);
  let total = sizes.reduce((sum, n) => sum + n, 0);
  let drop = 0;
  while (total > GITHUB_MAX_CHARS) total -= sizes[drop++];
  writeJson(GITHUB_KEY, Object.fromEntries(oldestFirst.slice(drop)));
}
