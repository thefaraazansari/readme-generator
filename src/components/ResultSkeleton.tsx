const WIDTHS = ["w-2/5", "w-full", "w-11/12", "w-4/5", "w-full", "w-3/5"];

function Lines({ widths }: Readonly<{ widths: string[] }>) {
  return widths.map((w, i) => <div key={i} className={`h-4 rounded-sm bg-skeleton ${w}`} />);
}

/** Holds the place of the summary, README and repo facts while they load. StatusText announces the loading. */
export function ResultSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-12 lg:gap-16">
      <div className="flex flex-col gap-4 border-line border-t pt-8">
        <div className="h-8 w-32 rounded-sm bg-skeleton" />
        <Lines widths={["w-full", "w-11/12", "w-3/5"]} />
      </div>
      <div className="grid gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(300px,340px)] xl:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:gap-x-8">
        <div className="h-64 rounded-2xl border border-line bg-sheet lg:col-start-2 lg:row-start-1 lg:mt-18" />
        <div className="flex flex-col lg:col-start-1 lg:row-start-1">
          <div className="flex min-h-11 items-center pb-4 sm:min-h-18">
            <div className="h-4 w-24 rounded-sm bg-skeleton" />
          </div>
          <div className="flex min-h-128 flex-col gap-4 rounded-2xl border border-line bg-sheet px-6 py-10 shadow-sheet sm:px-12 sm:py-14">
            <Lines widths={WIDTHS} />
          </div>
        </div>
      </div>
    </div>
  );
}
