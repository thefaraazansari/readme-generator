import { vi } from "vitest";

/** An in-memory localStorage; Object.keys(localStorage) lists the saved keys, as in a browser. */
export function fakeStorage() {
  const store: Record<string, string> = {};
  const api = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => void (store[k] = v),
    removeItem: (k: string) => void delete store[k],
  };
  vi.stubGlobal(
    "localStorage",
    new Proxy(api, {
      ownKeys: () => Reflect.ownKeys(store),
      getOwnPropertyDescriptor: (_, k) => ({ configurable: true, enumerable: true, value: store[k as string] }),
    }),
  );
  return store;
}
