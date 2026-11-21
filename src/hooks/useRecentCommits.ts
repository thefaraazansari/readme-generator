import { useEffect, useState } from "react";
import type { RepoSnapshot } from "../lib/ai/buildPrompt";
import { cachedForAddress, repoKey, saveResult } from "../lib/resultCache";
import { fetchRecentCommits, type GithubToken, type RecentCommit } from "../services/github";

/** The repo's latest commits, loaded in the background so the README never waits for them. */
export function useRecentCommits(snapshot: RepoSnapshot | null, token: GithubToken): RecentCommit[] {
  // Keyed by repo name, not by snapshot: while the same repo is refreshed the old commits stay on screen.
  const key = snapshot ? repoKey(snapshot.owner, snapshot.repo) : null;
  const [result, setResult] = useState<{ key: string; commits: RecentCommit[] } | null>(() => {
    const cached = cachedForAddress();
    return cached?.commits ? { key: cached.key, commits: cached.commits } : null;
  });

  useEffect(() => {
    if (!snapshot || !key) return;
    let stale = false;
    void fetchRecentCommits(snapshot.owner, snapshot.repo, token).then((commits) => {
      if (stale) return;
      // A failed refresh keeps the commits already showing for this repo.
      setResult((prev) => ({ key, commits: commits ?? (prev?.key === key ? prev.commits : []) }));
      if (commits) saveResult(key, { commits });
    });
    return () => {
      stale = true;
    };
  }, [snapshot, key, token]);

  return result?.key === key ? result.commits : [];
}
