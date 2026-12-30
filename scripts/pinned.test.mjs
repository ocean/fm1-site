import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { download } from "./pinned.mjs";

// A local server that gives each status in turn, then keeps giving the last; "drop" closes the
// connection without answering.
async function serve(t, answers) {
  const seen = { requests: 0 };
  const server = createServer((request, response) => {
    const answer = answers[Math.min(seen.requests, answers.length - 1)];
    seen.requests += 1;
    if (answer === "drop") return request.socket.destroy();
    response.writeHead(answer).end(answer === 200 ? "the file" : "no");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  return { url: `http://127.0.0.1:${server.address().port}/file`, seen };
}

const delays = [1, 1, 1];

test("a download is tried again after a server error, a 429 or a dropped connection", async (t) => {
  const { url, seen } = await serve(t, [503, 429, "drop", 200]);
  assert.equal((await download(url, { delays })).toString(), "the file");
  assert.equal(seen.requests, 4);
});

test("a download that keeps failing gives up with the last status", async (t) => {
  const { url, seen } = await serve(t, [503]);
  await assert.rejects(download(url, { delays }), /Couldn't download .*: 503/);
  assert.equal(seen.requests, 4);
});

test("a missing file fails at once", async (t) => {
  const { url, seen } = await serve(t, [404]);
  await assert.rejects(download(url, { delays }), /Couldn't download .*: 404/);
  assert.equal(seen.requests, 1);
});
