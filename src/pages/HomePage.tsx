import { ContributionGrid } from "../components/ContributionGrid";
import { HairlineFigure } from "../components/hairline/HairlineFigure";
import mountFiles from "../components/hairline/files.js";
import { ExampleRepos } from "../components/ExampleRepos";
import { RepoCommits } from "../components/RepoCommits";
import { ReadmeSheet } from "../components/ReadmeSheet";
import { RepoForm } from "../components/RepoForm";
import { StatusText } from "../components/StatusText";
import { ThemeSwitch } from "../components/ThemeSwitch";
import { TokenField } from "../components/TokenField";
import { ResultSkeleton } from "../components/ResultSkeleton";
import { RepoFacts } from "../components/RepoFacts";
import { SummaryBlock } from "../components/SummaryBlock";
import type { CommitActivity } from "../hooks/useCommitActivity";
import type { GithubTokenState } from "../hooks/useGithubToken";
import { useMediaQuery } from "../hooks/useMediaQuery";
import type { ReadmeGenerator } from "../hooks/useReadmeGenerator";
import type { ReadmeVersions } from "../hooks/useReadmeVersions";
import type { RepoAi } from "../hooks/useRepoAi";
import type { Theme } from "../hooks/useTheme";
import type { RecentCommit } from "../services/github";

/** Dotted grid behind the hero, fading out toward the contribution band. */
const DOT_GRID = {
  backgroundImage:
    "radial-gradient(circle, var(--color-line) 1.2px, transparent 1.6px)",
  backgroundSize: "22px 22px",
  maskImage: "linear-gradient(to bottom, black 40%, transparent)",
  WebkitMaskImage: "linear-gradient(to bottom, black 40%, transparent)",
};

/** What the commit grid is showing, in words. */
function activityCaption(activity: CommitActivity, weeks: number): string {
  if (activity.status === "loading") return "Loading commit activity...";
  if (activity.status !== "ready") return "GitHub hasn't calculated commit activity for this repository yet. Generate again in a minute.";
  const commits = activity.weeks.slice(-weeks).reduce((sum, w) => sum + w.total, 0);
  return `${commits.toLocaleString()} commit${commits === 1 ? "" : "s"} in the last ${weeks > 40 ? "year" : "6 months"}, one square per day.`;
}

interface HomePageProps {
  tokenState: GithubTokenState;
  generator: ReadmeGenerator;
  ai: RepoAi;
  versions: ReadmeVersions;
  activity: CommitActivity;
  commits: RecentCommit[];
  geminiKey: string;
  setGeminiKey: (key: string) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export function HomePage({ tokenState, generator, ai, versions, activity, commits, geminiKey, setGeminiKey, theme, setTheme }: Readonly<HomePageProps>) {
  // A full year of weeks from the sm breakpoint up, half a year on phones.
  const weeks = useMediaQuery("(min-width: 640px)") ? 53 : 26;
  // The commit graph sits above the README on small screens, so keep it short there.
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const visibleCommits = commits.slice(0, isDesktop ? 15 : 5);

  return (
    <div className={`relative min-h-screen overflow-x-clip ${generator.status === "success" ? "pb-12" : "pb-4"}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-190"
        style={DOT_GRID}
      />

      <main className="relative mx-auto flex max-w-310 flex-col gap-12 px-4 pt-6 sm:px-8 lg:gap-16">
        {/* Sticky on desktop only: on narrower screens it would cover the README toolbar. */}
        <div className="pointer-events-none -mb-4 flex items-center justify-end lg:sticky lg:top-3 lg:z-20 lg:-mb-12">
          <ThemeSwitch theme={theme} onChange={setTheme} />
        </div>

        <div className="flex flex-col items-center gap-12 lg:pt-6">
          <div className="flex flex-col items-center gap-4 text-center">
            <h1 className="text-balance font-semibold text-[clamp(2.5rem,4.5vw,4rem)] leading-[1.05] tracking-[-0.02em] sm:tracking-[-0.028em]">
              Turn a GitHub repo into a README
            </h1>
            <p className="text-balance text-muted text-xl leading-relaxed lg:whitespace-nowrap">
              Paste a GitHub repository URL to generate a README and an overall AI summary of the repo.
            </p>
          </div>

          {/* A card with the file tray beside the form on wide screens; just the form below that. */}
          <div className="grid w-full lg:grid-cols-12 lg:gap-x-6 xl:items-center xl:rounded-[20px] xl:border xl:border-line xl:bg-sheet xl:p-12">
            <div className="flex w-full max-w-2xl flex-col gap-3 justify-self-center lg:col-span-8 lg:col-start-3 lg:max-w-none xl:col-start-1">
              <RepoForm generator={generator} />
              {generator.status !== "success" && generator.status !== "loading" && (
                <ExampleRepos generator={generator} />
              )}
              <div className="mt-5">
                <TokenField
                  tokenState={tokenState}
                  disabled={generator.status === "loading"}
                />
              </div>
            </div>
            <HairlineFigure
              mount={mountFiles}
              value={40}
              label="A tray of the repository's files"
              className="-my-12 hidden w-full xl:col-span-4 xl:block"
            />
          </div>
        </div>

        <div id="results" className="flex scroll-mt-20 flex-col gap-3">
          <ContributionGrid status={generator.status} weeks={weeks} activity={activity} />
          <StatusText generator={generator} ai={ai} />
          {generator.status === "success" && (
            <p className="text-faint text-xs">{activityCaption(activity, weeks)}</p>
          )}
        </div>

        {generator.status === "loading" && <ResultSkeleton />}

        {generator.status === "success" && (
          <div className="animate-fade-in">
            <SummaryBlock ai={ai} geminiKey={geminiKey} setGeminiKey={setGeminiKey} />
          </div>
        )}

        {/* On desktop the repo column is pushed down by the README toolbar's height, so both cards start on the same line. On small screens the repo info comes before the README. */}
        {generator.status === "success" && generator.snapshot && (
          <div className="grid animate-fade-in gap-y-12 lg:grid-cols-12 lg:gap-x-6">
            {/* First in the page order so keyboard order matches the phone layout; on desktop the grid places it on the right. */}
            <div className="flex min-w-0 flex-col gap-8 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:mt-18">
              <RepoFacts snapshot={generator.snapshot} />
              <div className="[@media(min-width:1024px)_and_(min-height:760px)]:sticky [@media(min-width:1024px)_and_(min-height:760px)]:top-20">
                <RepoCommits commits={visibleCommits} />
              </div>
            </div>
            <ReadmeSheet generator={generator} ai={ai} versions={versions} />
          </div>
        )}
      </main>
    </div>
  );
}
