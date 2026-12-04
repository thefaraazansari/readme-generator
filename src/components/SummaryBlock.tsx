import type { RepoAi } from "../hooks/useRepoAi";
import { ErrorCallout } from "./ErrorCallout";
import { Waiting } from "./Waiting";

const GET_KEY_URL = "https://aistudio.google.com/apikey";

/** The AI summary as readable prose: sans-serif, no card, running the full section width. */
export function SummaryBlock({
  ai,
  geminiKey,
  setGeminiKey,
}: Readonly<{ ai: RepoAi; geminiKey: string; setGeminiKey: (key: string) => void }>) {
  const summarizing = ai.status === "loading" && ai.kind === "summary";
  const paragraphs = ai.summary.split(/\n{2,}/).filter((p) => p.trim());

  return (
    <section aria-labelledby="summary-title" className="flex flex-col gap-4 border-line border-t pt-8">
      <div className="flex items-center justify-between gap-4">
        <h2 id="summary-title" className="font-semibold text-2xl">
          Summary
        </h2>
        {ai.canUse && (
          <button
            type="button"
            onClick={ai.generateSummary}
            disabled={ai.status === "loading"}
            className="pill"
          >
            {summarizing ? "Writing..." : "Regenerate"}
          </button>
        )}
      </div>

      {!ai.canUse && (
        <p className="text-muted">
          AI is only available for public repositories, so private code is never sent to an AI provider.
        </p>
      )}

      {summarizing && !ai.summary && <Waiting />}

      {paragraphs.length > 0 && (
        <div role="region" aria-label="AI summary" className="flex flex-col gap-4 break-words text-body text-lg leading-8">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}

      <div aria-live="polite" className="empty:hidden">
        {ai.kind === "summary" && ai.error && <ErrorCallout message={ai.error} onRetry={ai.generateSummary} />}
      </div>

      <details open={ai.status === "error" || undefined} className="group disclosure bg-skeleton/60 text-sm in-data-[theme=dark]:border-line/60 in-data-[theme=dark]:bg-skeleton/20">
        <summary className="focus-ring inline-flex cursor-pointer list-none items-center gap-2 rounded-sm py-3 text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
          <svg
            viewBox="0 0 16 16"
            width="12"
            height="12"
            aria-hidden="true"
            fill="currentColor"
            className="transition-transform group-open:rotate-90 motion-reduce:transition-none"
          >
            <path d="M6 3.5 10.5 8 6 12.5 5 11.5 8.5 8 5 4.5Z" />
          </svg>
          Use your own Gemini key (optional)
          {geminiKey && (
            <span className="rounded-full bg-skeleton px-2 py-0.5 font-semibold text-ink text-xs">Added</span>
          )}
        </summary>
        <div className="flex flex-col gap-2 pb-4">
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            aria-label="Gemini API key"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value.trim())}
            placeholder="AIza..."
            className="h-11 rounded-xl border border-line bg-sheet px-4 font-readme text-ink text-sm pointer-coarse:text-base placeholder:text-faint focus:border-link focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-link"
          />
          <p className="text-faint text-xs leading-relaxed">
            Used when the shared free quota runs out. Sent only to Google, kept in memory until you reload.{" "}
            <a href={GET_KEY_URL} target="_blank" rel="noreferrer" className="focus-ring rounded-sm text-link underline underline-offset-2">
              Get a free key
            </a>
            .
          </p>
        </div>
      </details>
    </section>
  );
}
