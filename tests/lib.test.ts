import { describe, expect, it } from "vitest";
import { layoutCommits } from "../src/lib/graph/layoutCommits";
import { buildTechStackSummary, detectManifests } from "../src/lib/readme/detectStack";
import { generateReadme } from "../src/lib/readme/generateReadme";
import { roundToTotal } from "../src/lib/roundToTotal";
import type { FileTreeEntry, RepoMetadata } from "../src/services/github";
import { parseGithubUrl } from "../src/utils/parseGithubUrl";

const files = (...paths: string[]): FileTreeEntry[] => paths.map((path) => ({ path, type: "blob" }));
const metadata: RepoMetadata = {
  name: "demo",
  fullName: "me/demo",
  description: "A demo",
  htmlUrl: "https://github.com/me/demo",
  defaultBranch: "main",
  license: "MIT License",
  stargazersCount: 1,
  topics: [],
  isPrivate: false,
};
const readmeFor = (tree: FileTreeEntry[], over: Partial<RepoMetadata> = {}) =>
  generateReadme({
    metadata: { ...metadata, ...over },
    techStack: buildTechStackSummary([], detectManifests(tree), tree),
    packageInfo: null,
    tree,
  });

describe("parseGithubUrl", () => {
  it.each([
    "me/demo",
    "github.com/me/demo",
    "https://github.com/me/demo.git",
    "https://www.github.com/me/demo/tree/main",
    "https://github.com/me/demo?tab=readme-ov-file",
    "https://github.com/me/demo#readme",
    "github.com/me/demo.git?x=1",
  ])("reads %s", (input) => {
    expect(parseGithubUrl(input).data).toEqual({ owner: "me", repo: "demo" });
  });

  it.each(["", "demo", "https://gitlab.com/me/demo"])("rejects %j", (input) => {
    expect(parseGithubUrl(input).success).toBe(false);
  });
});

describe("generateReadme", () => {
  it.each(["bun.lock", "bun.lockb"])("installs with bun when the repo has %s", (lock) => {
    expect(readmeFor(files("package.json", lock))).toContain("bun install");
  });

  it("has a title, clone steps and the license", () => {
    const readme = readmeFor(files("README.md"));
    expect(readme).toContain("# demo");
    expect(readme).toContain("git clone https://github.com/me/demo.git");
    expect(readme).toContain("This project is licensed under the MIT License.");
  });

  it("leaves out shields.io badges for a private repo", () => {
    expect(readmeFor([], { isPrivate: true })).not.toContain("img.shields.io");
  });
});

describe("layoutCommits", () => {
  it("keeps a straight history in one lane", () => {
    const { lanes, laneCount } = layoutCommits([
      { sha: "c", parents: ["b"] },
      { sha: "b", parents: ["a"] },
    ]);
    expect(lanes).toEqual([0, 0]);
    expect(laneCount).toBe(1);
  });

  it("gives a merged branch its own lane", () => {
    const { lanes } = layoutCommits([
      { sha: "m", parents: ["a", "b"] },
      { sha: "b", parents: ["a"] },
      { sha: "a", parents: [] },
    ]);
    expect(lanes).toEqual([0, 1, 0]);
  });
});

it("rounds percentages so they add up to 100", () => {
  expect(roundToTotal([100 / 3, 100 / 3, 100 / 3]).reduce((a, b) => a + b)).toBeCloseTo(100);
});
