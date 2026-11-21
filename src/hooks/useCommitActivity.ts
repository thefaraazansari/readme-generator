import { useEffect, useState } from "react";
import type { RepoSnapshot } from "../lib/ai/buildPrompt";
import { cachedForAddress, repoKey, saveResult } from "../lib/resultCache";
import { fetchCommitActivity, type CommitWeek, type GithubToken } from "../services/github";

export interface CommitActivity {
  status: "idle" | "loading" | "ready" | "unavailable";
  weeks: CommitWeek[];
}

/**
 * Loads a year of commit counts for the generated repo in the background, so
 * the README never waits for it (GitHub can take a few seconds to compute it).
 */
export function useCommitActivity(snapshot: RepoSnapshot | null, token: GithubToken): CommitActivity {
  // Keyed by repo name, not by snapshot: while the same repo is refreshed the old data stays on screen.
  const key = snapshot ? repoKey(snapshot.owner, snapshot.repo) : null;
  const [result, setResult] = useState<{ key: string; weeks: CommitWeek[] | null } | null>(() => {
    const cached = cachedForAddress();
    return cached?.activity ? { key: cached.key, weeks: cached.activity } : null;
  });

  useEffect(() => {
    if (!snapshot || !key) return;
    let stale = false;
    void fetchCommitActivity(snapshot.owner, snapshot.repo, token, () => stale).then((weeks) => {
      if (stale) return;
      // A failed refresh keeps the data already showing for this repo.
      setResult((prev) => ({ key, weeks: weeks ?? (prev?.key === key ? prev.weeks : null) }));
      if (weeks) saveResult(key, { activity: weeks });
    });
    return () => {
      stale = true;
    };
  }, [snapshot, key, token]);

  if (!snapshot) return { status: "idle", weeks: [] };
  if (result?.key !== key) return { status: "loading", weeks: [] };
  return result.weeks ? { status: "ready", weeks: result.weeks } : { status: "unavailable", weeks: [] };
}
