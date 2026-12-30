// Shared by the build and the update scripts: fetching the files other projects publish here, by
// pinned version and SHA-256, and asking GitHub about their releases.
import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export const root = new URL("..", import.meta.url).pathname;
const cache = join(root, ".artifacts", "cache");
const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN;

// An answer that trying again won't change.
class RefusedDownload extends Error {}

export function sha256Of(data) {
  return createHash("sha256").update(data).digest("hex");
}

// A file's bytes. A network failure, a 429 or a server error is tried again after each of the
// delays (in milliseconds); any other answer, such as a 404, fails at once.
export async function download(url, { delays = [2000, 4000, 8000] } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    let problem;
    let cause;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (response.ok) return Buffer.from(await response.arrayBuffer());
      problem = `Couldn't download ${url}: ${response.status}`;
      if (response.status !== 429 && response.status < 500) throw new RefusedDownload(problem);
    } catch (error) {
      if (error instanceof RefusedDownload) throw error;
      problem = `Couldn't download ${url}: ${error.cause?.message ?? error.message}`;
      cause = error;
    }
    if (attempt === delays.length) throw new Error(problem, { cause });
    console.warn(`${problem}. Trying again in ${delays[attempt] / 1000} s.`);
    await sleep(delays[attempt]);
  }
}

// A pinned file: from the cache (.artifacts/cache/NAME) or downloaded, and always checked against
// its pinned SHA-256 before it's used. Returns its path in the cache.
export async function fetchPinned(url, sha256, name) {
  const path = join(cache, name);
  const data = (await readFile(path).catch(() => null)) ?? (await download(url));
  const actual = sha256Of(data);
  if (actual !== sha256) {
    await rm(path, { force: true });
    throw new Error(`${url} has SHA-256 ${actual}, but the pin says ${sha256}`);
  }
  await mkdir(cache, { recursive: true });
  await writeFile(path, data);
  return path;
}

export async function readPin(name) {
  return JSON.parse(await readFile(join(root, name), "utf8"));
}

export async function writePin(name, pin) {
  await writeFile(join(root, name), `${JSON.stringify(pin, null, 2)}\n`);
}

// GitHub's REST API, with the Actions token when there is one (fewer rate limits). Null for 404.
export async function github(path) {
  const response = await fetch(`https://api.github.com/${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`GitHub API ${path}: ${response.status} ${await response.text()}`);
  }
  return response.json();
}

// Step outputs for GitHub Actions; does nothing elsewhere.
export async function setOutputs(outputs) {
  if (process.env.GITHUB_OUTPUT) {
    const lines = Object.entries(outputs).map(([name, value]) => `${name}=${value}\n`);
    await appendFile(process.env.GITHUB_OUTPUT, lines.join(""));
  }
}
