import type { RepoSnapshot } from "./ai/buildPrompt";
import type { CommitWeek, RecentCommit } from "../services/github";
import { parseGithubUrl } from "../utils/parseGithubUrl";
import { readRepoParam } from "../utils/repoParam";

/**
 * The last generated result, kept in this browser so a reload shows it at once
 * while GitHub is checked again in the background.
 *
 * Only public repositories are stored (a private repo's files never go to browser
 * storage), only the last one, and only for a week.
 */
const STORAGE_KEY = "readme-generator:last-result";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
// shortcut: very large repos (huge file trees) are simply not cached; storage allows about 5 MB.
const MAX_CHARS = 1_500_000;

export interface CachedResult {
  key: string;
  savedAt: number;
  snapshot?: RepoSnapshot;
  readme?: string;
  repoName?: string;
  activity?: CommitWeek[];
  commits?: RecentCommit[];
  summary?: { text: string; fingerprint: string };
}

export const repoKey = (owner: string, repo: string) => `${owner}/${repo}`.toLowerCase();

function read(): CachedResult | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const entry = raw ? (JSON.parse(raw) as CachedResult) : null;
    if (!entry?.key || Date.now() - entry.savedAt > MAX_AGE_MS) return null;
    return entry;
  } catch {
    return null; // storage blocked or the entry is damaged: behave as if there is no cache
  }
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
  try {
    const existing = loadResult(key);
    if (patch.snapshot) {
      if (patch.snapshot.metadata.isPrivate) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
    } else if (!existing) {
      return;
    }
    const entry: CachedResult = { ...(existing ?? { key }), ...patch, key, savedAt: Date.now() };
    const json = JSON.stringify(entry);
    if (json.length > MAX_CHARS) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(STORAGE_KEY, json);
  } catch {
    // Storage full or blocked: the page works the same, a reload just starts from scratch.
  }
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
