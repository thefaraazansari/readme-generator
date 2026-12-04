import { expect, it, vi } from "vitest";
import worker from "../worker/index";

const env = (success: boolean) => ({
  GEMINI_API_KEY: "key",
  ALLOWED_ORIGINS: "https://a.test",
  RATE_LIMITER: { limit: async () => ({ success }) },
});
const request = (origin: string) =>
  new Request("https://w.test", { method: "POST", headers: { Origin: origin }, body: JSON.stringify({ prompt: "hi" }) });

it("forwards allowed requests only, within the rate limit", async () => {
  const upstream = vi.fn(async () => new Response("ok"));
  vi.stubGlobal("fetch", upstream);
  expect((await worker.fetch(request("https://evil.test"), env(true))).status).toBe(403);
  expect((await worker.fetch(request("https://a.test"), env(false))).status).toBe(429);
  expect(upstream).not.toHaveBeenCalled();
  expect((await worker.fetch(request("https://a.test"), env(true))).status).toBe(200);
  vi.unstubAllGlobals();
});
