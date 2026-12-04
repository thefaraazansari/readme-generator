import type { ReadmeGenerator } from "../hooks/useReadmeGenerator";
import { ErrorCallout } from "./ErrorCallout";
import { parseGithubUrl } from "../utils/parseGithubUrl";
import { scrollToResults } from "../utils/scrollToResults";

export function RepoForm({ generator: g }: Readonly<{ generator: ReadmeGenerator }>) {
  const busy = g.status === "loading";
  const hasError = g.status === "error";

  const generate = () => void g.handleGenerate().then(scrollToResults);

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        generate();
      }}
    >
      <label htmlFor="repo-url" className="font-semibold text-sm">
        GitHub Repository URL
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          id="repo-url"
          type="text"
          inputMode="url"
          autoComplete="url"
          value={g.repoUrl}
          onChange={(e) => g.updateRepoUrl(e.target.value)}
          placeholder="https://github.com/owner/repo"
          disabled={busy}
          aria-invalid={hasError}
          aria-describedby={hasError ? "repo-url-error" : undefined}
          className="h-12 min-w-0 rounded-xl border border-line bg-sheet px-4 text-ink sm:flex-1 text-lg placeholder:text-faint focus:border-link focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-link disabled:text-muted aria-invalid:border-error"
        />
        <button
          type="submit"
          disabled={!g.repoUrl.trim() || busy}
          className="focus-ring press h-12 w-full shrink-0 rounded-full bg-primary px-8 font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled sm:w-fit"
        >
          {busy ? "Generating..." : "Generate"}
        </button>
      </div>
      {hasError && (
        <div role="alert">
          {/* Retrying a URL that cannot be read would only fail again. */}
          <ErrorCallout id="repo-url-error" message={g.errorMessage} onRetry={parseGithubUrl(g.repoUrl).success ? generate : undefined} />
        </div>
      )}
    </form>
  );
}
