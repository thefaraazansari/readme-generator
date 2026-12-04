import { useState } from "react";
import { stripFence, type RepoSnapshot } from "../lib/ai/buildPrompt";
import { fingerprint, loadAi, repoKey, saveAi } from "../lib/cache";
import { downloadTextFile } from "../utils/downloadFile";
import type { ReadmeGenerator } from "./useReadmeGenerator";
import type { RepoAi } from "./useRepoAi";

export type Version = "auto" | "ai";

export const VERSION_LABELS: Record<Version, string> = { auto: "Auto-generated", ai: "AI-generated" };

/**
 * The auto-generated README and the AI one, kept side by side so they can be
 * compared.
 */
export function useReadmeVersions(g: ReadmeGenerator, ai: RepoAi) {
  // The AI README and the snapshot it was written for; a new generation makes a new snapshot, which drops it.
  const [aiOwner, setAiOwner] = useState<{ text: string; snapshot: RepoSnapshot | null }>({ text: "", snapshot: null });
  const aiReadme = aiOwner.text;
  const [version, setVersion] = useState<Version>("auto");

  // A new result brings back the AI README saved for it, if the repo has not changed since it was written.
  const [seen, setSeen] = useState<RepoSnapshot | null>(null);
  if (seen !== g.snapshot) {
    setSeen(g.snapshot);
    const s = g.snapshot;
    const saved = s && !s.metadata.isPrivate ? loadAi(repoKey(s.owner, s.repo))?.readme : undefined;
    if (s && saved && saved.fingerprint === fingerprint(s)) {
      setAiOwner({ text: saved.text, snapshot: s });
      // Show it for a newly opened repo; a refresh of the same one keeps the tab the person picked.
      if (!seen || repoKey(seen.owner, seen.repo) !== repoKey(s.owner, s.repo)) setVersion("ai");
    }
  }

  const hasAi = aiOwner.snapshot !== null && aiOwner.snapshot === g.snapshot && aiReadme !== "";
  const shown: Version = hasAi && version === "ai" ? "ai" : "auto";
  const text = shown === "ai" ? aiReadme : g.generatedReadme;
  const setAiText = (next: string) => setAiOwner((owner) => ({ ...owner, text: next }));
  const setText = shown === "ai" ? setAiText : g.setGeneratedReadme;
  const writing = ai.status === "loading" && ai.kind === "readme";

  // The AI README a rewrite replaced, edits included, so it can be brought back.
  const [replaced, setReplaced] = useState<{ text: string; snapshot: RepoSnapshot } | null>(null);
  const canUndo = replaced !== null && replaced.snapshot === g.snapshot && !writing;

  const save = (s: RepoSnapshot, readme: string) =>
    saveAi(repoKey(s.owner, s.repo), { readme: { text: readme, fingerprint: fingerprint(s) } });

  const writeReadme = async () => {
    const s = g.snapshot;
    if (!s) return;
    // The current AI README stays on screen until the new one starts arriving.
    const previous = hasAi ? aiReadme : "";
    g.setViewMode("preview");
    setVersion("ai");
    setReplaced(null);
    if (!previous) {
      setAiOwner({ text: "", snapshot: null });
    }
    let last = "";
    const ok = await ai.generateReadme((t) => {
      const next = stripFence(t);
      if (!next) return;
      last = next;
      setAiOwner({ text: next, snapshot: s });
    });
    if (ok && last) {
      save(s, last);
      if (previous) setReplaced({ text: previous, snapshot: s });
    } else if (previous) {
      // Failed or cancelled: bring the old one back, unless another repo's README has taken its place.
      setAiOwner((owner) => (owner.snapshot === s ? { snapshot: s, text: previous } : owner));
    }
  };

  const undoRewrite = () => {
    if (!replaced) return;
    setAiOwner(replaced);
    setVersion("ai");
    save(replaced.snapshot, replaced.text);
    setReplaced(null);
  };

  const copy = () => navigator.clipboard.writeText(text);

  // GitHub only renders a README at the repo root named exactly README.md.
  const download = () => downloadTextFile("README.md", text);

  return { hasAi, shown, text, setText, setVersion, writing, writeReadme, canUndo, undoRewrite, copy, download };
}

export type ReadmeVersions = ReturnType<typeof useReadmeVersions>;
