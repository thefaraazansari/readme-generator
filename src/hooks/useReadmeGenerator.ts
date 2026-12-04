import { useEffect, useRef, useState } from "react";
import { parseGithubUrl } from "../utils/parseGithubUrl";
import { cachedForAddress, repoKey, saveResult } from "../lib/cache";
import { readRepoParam, writeRepoParam } from "../utils/repoParam";
import {
  fetchFileContent,
  fetchFileTree,
  fetchLanguages,
  fetchRepoMetadata,
  type GithubToken,
} from "../services/github";
import {
  buildTechStackSummary,
  detectManifests,
  parsePackageJson,
} from "../lib/readme/detectStack";
import { generateReadme } from "../lib/readme/generateReadme";
import type { RepoSnapshot } from "../lib/ai/buildPrompt";

export type ViewMode = "preview" | "edit";
export type Status = "initial" | "loading" | "error" | "success";

/**
 * State and actions for turning a GitHub repository URL into a README.
 * Pass a personal access token to raise the rate limit and read private repos.
 */
export function useReadmeGenerator(token: GithubToken = "") {
  // A link like ?repo=owner/repo opens with that repository filled in. If this browser saved its last result,
  // it is shown straight away and GitHub is checked again in the background (see the effect below).
  const [cached] = useState(cachedForAddress);
  const [repoUrl, setRepoUrl] = useState(readRepoParam);
  const [status, setStatus] = useState<Status>(cached?.snapshot ? "success" : "initial");
  const [viewMode, setViewMode] = useState<ViewMode>("preview");
  const [errorMessage, setErrorMessage] = useState("");
  const [generatedReadme, setGeneratedReadme] = useState(cached?.readme ?? "");
  const [repoName, setRepoName] = useState(cached?.repoName ?? "");
  const [snapshot, setSnapshot] = useState<RepoSnapshot | null>(cached?.snapshot ?? null);
  const [refreshing, setRefreshing] = useState(false);

  const latestRun = useRef(0);

  const updateRepoUrl = (value: string) => {
    setRepoUrl(value);
    // Clear a stale error once the person starts correcting the URL.
    if (status === "error") {
      setStatus("initial");
      setErrorMessage("");
    }
  };

  /**
   * `url` lets a caller generate right after setting the URL, before state has updated.
   * `silent` refreshes behind a result that is already on screen: no loading state, and a failure keeps what is shown.
   */
  const handleGenerate = async (url: string = repoUrl, { silent = false }: { silent?: boolean } = {}) => {
    // Only the newest run may touch the page: a slow background refresh must not replace a later result.
    const run = ++latestRun.current;
    setRefreshing(silent);
    const result = parseGithubUrl(url);

    if (!result.success || !result.data) {
      setStatus("error");
      setErrorMessage(result.error ?? "Invalid URL.");
      return false;
    }

    const { owner, repo } = result.data;
    // Keep the address bar in step with what was generated, so a reload or a shared link shows the same result.
    writeRepoParam(`${owner}/${repo}`);

    if (!silent) {
      setStatus("loading");
      setErrorMessage("");
      setGeneratedReadme("");
    }

    try {
      // Metadata first, because the file tree needs the default branch.
      const metadata = await fetchRepoMetadata(owner, repo, token);

      // These two don't depend on each other, so fetch them in parallel.
      const [languages, { tree, truncated }] = await Promise.all([
        fetchLanguages(owner, repo, token),
        fetchFileTree(owner, repo, metadata.defaultBranch, token),
      ]);

      const manifests = detectManifests(tree);
      const nodeManifest = manifests.find((m) => m.ecosystem === "node");

      let packageInfo = null;
      if (nodeManifest) {
        const rawPackageJson = await fetchFileContent(
          owner,
          repo,
          nodeManifest.manifestPath,
          token,
        );
        if (rawPackageJson) {
          packageInfo = parsePackageJson(rawPackageJson);
        }
      }

      const techStack = buildTechStackSummary(
        languages,
        manifests,
        tree,
        packageInfo?.packageManager,
      );

      const readme = generateReadme({ metadata, techStack, packageInfo, tree });
      if (run !== latestRun.current) return false;

      const fresh: RepoSnapshot = { owner, repo, metadata, languages, tree, truncated };
      // A refresh does not overwrite edits made to the saved README while GitHub was being checked.
      setGeneratedReadme((current) => (silent && cached && current !== cached.readme ? current : readme));
      setRepoName(metadata.name);
      setSnapshot(fresh);
      setStatus("success");
      saveResult(repoKey(owner, repo), { snapshot: fresh, readme, repoName: metadata.name });
      return true;
    } catch (err) {
      if (run !== latestRun.current) return false;
      if (silent) {
        console.warn("Background refresh failed; keeping the saved result:", err);
      } else {
        console.error("Generation failed:", err);
        setStatus("error");
        setErrorMessage(err instanceof Error ? err.message : "Something went wrong.");
      }
      return false;
    } finally {
      if (run === latestRun.current) setRefreshing(false);
    }
  };

  // Generate once on load when the address has ?repo= (quietly, if a saved result is already showing).
  // Deferred so the state updates run in a callback, and guarded so React's dev double-run does not fetch twice.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || !repoUrl) return;
    autoStarted.current = true;
    queueMicrotask(() => void handleGenerate(repoUrl, { silent: Boolean(cached?.snapshot) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    repoUrl,
    updateRepoUrl,
    status,
    viewMode,
    setViewMode,
    errorMessage,
    generatedReadme,
    setGeneratedReadme,
    repoName,
    snapshot,
    refreshing,
    handleGenerate,
  };
}

export type ReadmeGenerator = ReturnType<typeof useReadmeGenerator>;
