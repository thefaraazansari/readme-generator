const KEY = "repo";

/** The repository named in the address bar (?repo=...), or an empty string. */
export function readRepoParam(): string {
  return new URLSearchParams(location.search).get(KEY)?.trim() ?? "";
}

/** Put the repository in the address bar, keeping the page path and #hash, without adding a history entry. */
export function writeRepoParam(value: string) {
  const url = new URL(location.href);
  // "/" and ":" are legal in a query string, so keep the link readable instead of %2F and %3A.
  url.search = `?${KEY}=${encodeURIComponent(value).replace(/%2F/g, "/").replace(/%3A/g, ":")}`;
  history.replaceState(null, "", url);
}
