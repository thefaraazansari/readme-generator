/** An error next to what caused it, with a way to try again when trying again can help. */
export function ErrorCallout({ id, message, onRetry }: Readonly<{ id?: string; message: string; onRetry?: () => void }>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error/30 bg-error/8 px-4 py-2 text-sm">
      <p id={id} className="min-w-0 flex-1 basis-56 py-2 text-error">
        {message}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="pill">
          Try again
        </button>
      )}
    </div>
  );
}
