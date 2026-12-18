import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

export const directory = fileURLToPath(new URL(".", import.meta.url));
export const cache = join(directory, ".cache");
export const root = fileURLToPath(new URL("../../", import.meta.url));

export const sourceCommit = () => {
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const changes = git(
    "status",
    "--porcelain",
    "--untracked-files=no",
    "--",
    "packages/benchmarks",
    "packages/svg",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "apps/web/public",
  );
  if (changes) throw new Error("Commit benchmark and SVG input changes before collecting results.");
  return git("rev-parse", "HEAD");
};

export const readPreparedManifest = async () => {
  const manifest = JSON.parse(await readFile(join(cache, "manifest.json"), "utf8"));
  if (manifest.sourceCommit !== sourceCommit())
    throw new Error(
      "Benchmark preparation belongs to a different commit. Run bench:prepare again.",
    );
  return manifest;
};
export const narrow = {
  plugins: [
    "removeDoctype",
    "removeXMLProcInst",
    "removeComments",
    "removeMetadata",
    {
      name: "convertPathData",
      params: {
        floatPrecision: 8,
        applyTransforms: false,
        applyTransformsStroked: false,
        straightCurves: false,
        convertToQ: false,
        convertToZ: false,
        smartArcRounding: false,
        removeUseless: false,
      },
    },
  ],
};

const allProfiles = [
  { id: "released-raw", kind: "better", released: true, svgo: false },
  { id: "released-precompiled", kind: "better", released: true, svgo: false, precompiled: true },
  { id: "released-url", kind: "url", released: true },
  { id: "better-raw", kind: "better", svgo: false },
  { id: "better-current", kind: "better", svgo: true },
  { id: "better-narrow", kind: "better", svgo: narrow },
  { id: "better-precompiled", kind: "better", svgo: false, precompiled: true },
  { id: "better-precompiled-current", kind: "better", svgo: true, precompiled: true },
  { id: "better-precompiled-narrow", kind: "better", svgo: narrow, precompiled: true },
  { id: "better-tree", kind: "better", svgo: false, precompiled: "tree" },
  { id: "better-static", kind: "static", svgo: false },
  { id: "better-static-content", kind: "static", svgo: false, staticContent: true },
  { id: "svgr-raw", kind: "svgr", svgo: false },
  { id: "svgr-optimized", kind: "svgr", svgo: true },
  { id: "unplugin-icons", kind: "unplugin" },
  { id: "inline", kind: "inline" },
  { id: "better-url", kind: "url" },
  { id: "react-svg", kind: "injector" },
  { id: "react-inlinesvg", kind: "inlinesvg" },
];

const selectedProfiles = process.env.SVG_BENCH_PROFILES?.split(",").filter(Boolean);
if (selectedProfiles?.some((id) => !allProfiles.some((profile) => profile.id === id)))
  throw new Error("SVG_BENCH_PROFILES contains an unknown profile");
export const profiles = selectedProfiles
  ? allProfiles.filter((profile) => selectedProfiles.includes(profile.id))
  : allProfiles;

export const summarize = (values) => {
  const sorted = [...values].sort((left, right) => left - right);
  return {
    samples: values,
    median: sorted[Math.floor(sorted.length / 2)] ?? null,
    p95: sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)] ?? null,
  };
};
