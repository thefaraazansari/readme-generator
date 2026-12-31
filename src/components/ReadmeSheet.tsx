import { lazy, Suspense, useEffect, useState, type KeyboardEvent } from "react";
import type { ReadmeGenerator, ViewMode } from "../hooks/useReadmeGenerator";
import type { ReadmeVersions } from "../hooks/useReadmeVersions";
import { VERSION_LABELS, type Version } from "../hooks/useReadmeVersions";
import { useRadioKeys } from "../hooks/useRadioKeys";
import type { RepoAi } from "../hooks/useRepoAi";
import { ErrorCallout } from "./ErrorCallout";
import { PREVIEW_CLASSES } from "./previewClasses";
import { Waiting } from "./Waiting";

/** Shown while the Markdown renderer loads, and instead of it if that download fails. */
function PlainMarkdown({ children }: Readonly<{ children: string }>) {
  return <div className="whitespace-pre-wrap break-words">{children}</div>;
}

// Loaded only once there is a README to show, which keeps it out of the first download. A failed download
// must not reach the error boundary, whose "Start over" would throw away saved results.
const Markdown = lazy(() =>
  import("./Markdown").then((m) => ({ default: m.Markdown })).catch(() => ({ default: PlainMarkdown })),
);

const VIEW_MODES: ViewMode[] = ["preview", "edit"];
const VERSIONS: Version[] = ["auto", "ai"];

export function ReadmeSheet({
  generator: g,
  ai,
  versions: v,
}: Readonly<{
  generator: ReadmeGenerator;
  ai: RepoAi;
  versions: ReadmeVersions;
}>) {
  const { hasAi, shown, text, setText, setVersion, writing, writeReadme, canUndo, undoRewrite, copy, download } = v;
  const versionKeys = useRadioKeys<Version>(VERSIONS, shown, setVersion);

  // Counts clicks so a repeat download restarts the confirmation; 0 means none is showing.
  const [downloaded, setDownloaded] = useState(0);
  useEffect(() => {
    if (!downloaded) return;
    const id = setTimeout(() => setDownloaded(0), 2000);
    return () => clearTimeout(id);
  }, [downloaded]);

  const [copied, setCopied] = useState<"" | "Copied" | "Failed">("");
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(""), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  /** Arrow keys, Home and End move between the Preview and Edit tabs (they wrap around). */
  const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = VIEW_MODES.length - 1;
    const current = VIEW_MODES.indexOf(g.viewMode);
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? last
      : e.key === "ArrowRight" ? (current === last ? 0 : current + 1)
      : e.key === "ArrowLeft" ? (current === 0 ? last : current - 1)
      : null;
    if (next === null) return;
    e.preventDefault();
    g.setViewMode(VIEW_MODES[next]);
    e.currentTarget.querySelector<HTMLElement>(`#readme-tab-${VIEW_MODES[next]}`)?.focus();
  };

  return (
    <section
      aria-labelledby="readme-title"
      className="flex min-w-0 flex-col lg:col-span-8 lg:col-start-1 lg:row-start-1"
    >
      {/* From sm up the toolbar floats as a glass capsule while the README scrolls under it. */}
      <div className="pb-4 sm:sticky sm:top-0 sm:z-10 sm:-mt-3 sm:pt-3 sm:pb-3">
        <div className="sm:glass flex min-h-11 flex-wrap items-center justify-between gap-3 sm:-mx-2 sm:rounded-[1.875rem] sm:py-[7px] sm:pr-2 sm:pl-4">
        <h2 id="readme-title" className="font-semibold text-sm sm:max-xl:sr-only">
          README.md
        </h2>
        {g.status === "success" && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div role="tablist" aria-label="README view" onKeyDown={onTabKeyDown} className="segmented">
              {VIEW_MODES.map((mode) => (
                <button
                  key={mode}
                  id={`readme-tab-${mode}`}
                  type="button"
                  role="tab"
                  aria-selected={g.viewMode === mode}
                  aria-controls="readme-panel"
                  tabIndex={g.viewMode === mode ? 0 : -1}
                  onClick={() => g.setViewMode(mode)}
                  className={`focus-ring press min-h-10 rounded-full px-3.5 text-sm capitalize ${
                    g.viewMode === mode
                      ? "segment-on"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            {ai.canUse && (
              <button
                type="button"
                onClick={writeReadme}
                disabled={ai.status === "loading"}
                className="focus-ring press h-11 rounded-full bg-skeleton px-4 font-semibold text-link text-sm hover:bg-line disabled:cursor-wait disabled:opacity-60"
              >
                {writing ? "Writing with AI..." : hasAi ? "Rewrite with AI" : "Create with AI"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                // Rejects when the browser blocks the clipboard.
                void copy().then(() => setCopied("Copied"), () => setCopied("Failed"));
              }}
              className="focus-ring press h-11 min-w-20 rounded-full bg-skeleton px-4 font-semibold text-link text-sm hover:bg-line"
            >
              {copied || "Copy"}
            </button>
            <span role="status" className="sr-only">
              {copied === "Copied" ? "README copied" : copied ? "Copy failed" : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                download();
                setDownloaded((n) => n + 1);
              }}
              className="focus-ring press h-11 min-w-32 rounded-full bg-primary px-5 font-semibold text-on-primary text-sm hover:bg-primary-hover"
            >
              {downloaded ? "Downloaded" : "Download"}
            </button>
            <span role="status" className="sr-only">
              {downloaded ? "README.md downloaded" : ""}
            </span>
          </div>
        )}
      </div>
      </div>

      <div className="min-h-128 flex-1 overflow-clip rounded-2xl border border-line bg-sheet shadow-sheet">
        {g.status === "success" && (
          <div className="flex flex-col gap-3 px-6 pt-6 sm:px-12 sm:pt-8">
            {/* Display only: kept outside the markdown, so it never reaches the .md text or download. */}
            {hasAi ? (
              <div
                role="radiogroup"
                aria-label="README version"
                onKeyDown={versionKeys.onKeyDown}
                className="segmented w-fit"
              >
                {VERSIONS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    {...versionKeys.itemProps(v)}
                    onClick={() => setVersion(v)}
                    className={`focus-ring press min-h-10 rounded-full px-3 text-xs ${
                      shown === v ? "segment-on" : "text-muted hover:text-ink"
                    }`}
                  >
                    {VERSION_LABELS[v]}
                  </button>
                ))}
              </div>
            ) : (
              <span className="w-fit rounded-full bg-skeleton px-2.5 py-1 font-semibold text-ink text-xs">
                {VERSION_LABELS.auto}
              </span>
            )}
            {writing && !hasAi && <Waiting />}
            {canUndo && (
              <p className="flex items-center gap-3 text-muted text-sm">
                README rewritten.
                <button
                  type="button"
                  onClick={undoRewrite}
                  className="focus-ring press min-h-11 rounded-full bg-skeleton px-4 font-semibold text-link hover:bg-line"
                >
                  Undo
                </button>
              </p>
            )}
            <div aria-live="polite" className="empty:hidden">
              {ai.kind === "readme" && ai.error && <ErrorCallout message={ai.error} onRetry={writeReadme} />}
            </div>
          </div>
        )}


        {g.status === "success" && (
          // One panel for both tabs. Preview and editor share one grid cell and the inactive one is hidden, so the
          // editor is exactly as tall as the preview. Not a Tab stop: the README text is not interactive.
          <div id="readme-panel" role="tabpanel" aria-labelledby={`readme-tab-${g.viewMode}`} className="grid grid-cols-1">
            <div className={`${PREVIEW_CLASSES} col-start-1 row-start-1 ${g.viewMode === "edit" ? "invisible" : ""}`}>
              <Suspense fallback={<PlainMarkdown>{text}</PlainMarkdown>}>
                <Markdown>{text}</Markdown>
              </Suspense>
            </div>
            <textarea
              aria-label="README markdown"
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              className={`col-start-1 row-start-1 block h-full w-full resize-none rounded-sm whitespace-pre bg-sheet px-6 py-10 font-mono text-ink text-sm pointer-coarse:text-base leading-6 focus:outline-2 focus:outline-link focus:-outline-offset-2 sm:px-12 sm:py-14 ${
                g.viewMode === "edit" ? "" : "invisible"
              }`}
            />
          </div>
        )}
      </div>
    </section>
  );
}
