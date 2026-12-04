import { useEffect, useRef, useState } from "react";
import { buildPrompt, pickKeyFiles, type AiKind, type RepoContext, type RepoSnapshot } from "../lib/ai/buildPrompt";
import { fingerprint, loadAi, removeAi, repoKey, saveAi } from "../lib/cache";
import { streamAi } from "../services/ai";
import { fetchExistingReadme, fetchFileContent, type GithubToken } from "../services/github";

export type AiStatus = "idle" | "loading" | "done" | "error";

/**
 * AI summary and README for the last generated repo. `apiKey` is the person's
 * own Gemini key; without one the shared Worker is used.
 */
export function useRepoAi(snapshot: RepoSnapshot | null, token: GithubToken, apiKey: string) {
  const [summary, setSummary] = useState("");
  // The repo state the saved summary was written for; the summary is only redone when this changes.
  const [summaryFp, setSummaryFp] = useState("");
  const [status, setStatus] = useState<AiStatus>("idle");
  const [error, setError] = useState("");
  const [kind, setKind] = useState<AiKind>("summary"); // what the latest run was for
  const abort = useRef<AbortController | null>(null);
  const cache = useRef<{ snapshot: RepoSnapshot; context: RepoContext } | null>(null);

  // A different repo makes the old summary stale. A refresh of the same repo does not.
  const key = snapshot ? repoKey(snapshot.owner, snapshot.repo) : null;
  const [summaryKey, setSummaryKey] = useState<string | null>(null);
  if (summaryKey !== key) {
    const saved = key && !snapshot?.metadata.isPrivate ? loadAi(key)?.summary : undefined;
    setSummaryKey(key);
    setSummary(saved?.text ?? "");
    setSummaryFp(saved?.fingerprint ?? "");
    setStatus("idle");
    setError("");
  }

  /** Fetch the extra files once per repo; reused by both summary and README. */
  const loadContext = async (s: RepoSnapshot): Promise<RepoContext> => {
    if (cache.current?.snapshot === s) return cache.current.context;
    const [readme, files] = await Promise.all([
      fetchExistingReadme(s.owner, s.repo, token),
      Promise.all(
        pickKeyFiles(s.tree).map(async (path) => ({
          path,
          content: (await fetchFileContent(s.owner, s.repo, path, token)) ?? "",
        })),
      ),
    ]);
    const context = { ...s, readme: readme?.content ?? null, files: files.filter((f) => f.content) };
    cache.current = { snapshot: s, context };
    return context;
  };

  const run = async (kind: AiKind, sink: (text: string) => void) => {
    if (!snapshot || snapshot.metadata.isPrivate) return false;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;

    setKind(kind);
    setStatus("loading");
    setError("");
    try {
      const context = await loadContext(snapshot);
      await streamAi(buildPrompt(kind, context), { apiKey, signal: controller.signal, onText: sink });
      setStatus("done");
      return true;
    } catch (err) {
      if (controller.signal.aborted) return false;
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    }
  };

  const generateSummary = async () => {
    setSummary(""); // so the loader shows again on regenerate
    setSummaryFp(""); // an unfinished answer must never count as up to date
    let last = "";
    const ok = await run("summary", (text) => {
      last = text;
      setSummary(text);
    });
    if (ok && last && snapshot && key) {
      const fp = fingerprint(snapshot);
      setSummaryFp(fp);
      saveAi(key, { summary: { text: last, fingerprint: fp } });
    }
  };

  // The summary starts by itself when a repo is generated, unless the one on screen or saved in this browser
  // is still up to date: that saves a request to the free AI quota.
  useEffect(() => {
    abort.current?.abort(); // an answer still streaming belongs to the previous result
    if (!snapshot) return;
    if (snapshot.metadata.isPrivate && key) removeAi(key); // saved while the repo was still public
    if (summary && summaryFp === fingerprint(snapshot)) {
      queueMicrotask(() => setStatus("idle"));
      return;
    }
    // Deferred so the state updates happen in a callback, not in the effect body.
    queueMicrotask(() => void generateSummary());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot]);

  return {
    summary,
    status,
    error,
    kind,
    canUse: snapshot !== null && !snapshot.metadata.isPrivate,
    generateSummary,
    generateReadme: (sink: (text: string) => void) => run("readme", sink),
  };
}

export type RepoAi = ReturnType<typeof useRepoAi>;
