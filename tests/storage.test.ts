import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearSavedResults, loadAi, loadGithub, loadResult, saveAi, saveGithub, saveResult } from "../src/lib/cache";
import { fetchFileContent, fetchFileTree } from "../src/services/github";
import { fakeStorage } from "./storage";

let store: Record<string, string>;
beforeEach(() => {
  store = fakeStorage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("GitHub cache", () => {
  it("stores a public repo and forgets it after an hour", () => {
    vi.useFakeTimers();
    saveGithub("/repos/Me/Demo", { private: false });
    saveGithub("/repos/Me/Demo/languages", { TS: 1 });
    expect(loadGithub("/repos/me/demo/languages")?.body).toEqual({ TS: 1 });
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(loadGithub("/repos/me/demo/languages")).toBeUndefined();
  });

  it("stores nothing for a private repo, and drops what it had", () => {
    saveGithub("/repos/me/demo", { private: false });
    saveGithub("/repos/me/demo/languages", { TS: 1 });
    saveGithub("/repos/me/demo", { private: true });
    saveGithub("/repos/me/demo/languages", { TS: 1 });
    expect(loadGithub("/repos/me/demo")).toBeUndefined();
    expect(loadGithub("/repos/me/demo/languages")).toBeUndefined();
  });
});

describe("saved results and AI answers", () => {
  it("only adds to a result the generator created", () => {
    saveResult("me/demo", { repoName: "demo" });
    expect(loadResult("me/demo")).toBeNull();
  });

  it("keeps the 20 most recent repositories' answers", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 21; i++) {
      vi.advanceTimersByTime(1);
      saveAi(`me/${i}`, { summary: { text: "s", fingerprint: "f" } });
    }
    expect(loadAi("me/0")).toBeUndefined();
    expect(loadAi("me/20")?.summary?.text).toBe("s");
  });

  it("starting over clears results but keeps the token", () => {
    store["github-token"] = "t";
    store["readme-generator:ai"] = "{}";
    clearSavedResults();
    expect(Object.keys(store)).toEqual(["github-token"]);
  });
});

it.each([true, undefined])("reports a truncated file tree (GitHub says %s)", async (truncated) => {
  vi.stubGlobal("fetch", async () => Response.json({ tree: [{ path: "a", type: "blob" }], truncated }));
  expect(await fetchFileTree("me", "big", "main")).toEqual({ tree: [{ path: "a", type: "blob" }], truncated: Boolean(truncated) });
});

it("URL-encodes branch names and file paths", async () => {
  const urls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    urls.push(url);
    return Response.json({});
  });
  await fetchFileTree("me", "demo", "fix/#1");
  await fetchFileContent("me", "demo", "a b/what?.ts");
  expect(urls[0]).toContain("/git/trees/fix%2F%231?recursive=1");
  expect(urls[1]).toContain("/contents/a%20b/what%3F.ts");
});
