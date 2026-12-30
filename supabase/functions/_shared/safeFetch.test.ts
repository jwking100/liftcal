import { isSafeUrl, safeFetch } from "./safeFetch.ts";
import { parseImageDataUrl, readLimited } from "./http.ts";

function equal(actual: unknown, expected: unknown, label = "") {
  if (actual !== expected) throw new Error(`${label} expected ${expected}, got ${actual}`);
}

const resolve = (host: string) =>
  Promise.resolve(host === "internal.example" ? ["10.0.0.5"] : ["93.184.216.34"]);

Deno.test("blocks internal addresses", async () => {
  for (const url of [
    "http://127.0.0.1/", "http://2130706433/", "http://169.254.169.254/", "http://[::1]/",
    "http://[::ffff:127.0.0.1]/", "http://[fd00::1]/", "http://internal.example/",
    "file:///etc/passwd", "http://example.com:6379/",
  ]) {
    equal(await isSafeUrl(new URL(url), resolve), false, url);
  }
});

Deno.test("allows public hosts, including names starting fc or fd", async () => {
  for (const url of ["https://example.com/a.mp4", "https://fdn.example.com/a.mp4", "http://[2606:4700::1111]/"]) {
    equal(await isSafeUrl(new URL(url), resolve), true, url);
  }
});

Deno.test("checks every redirect", async () => {
  const fetcher = (() =>
    Promise.resolve(new Response(null, { status: 302, headers: { location: "http://127.0.0.1/" } }))) as typeof fetch;
  const result = await safeFetch(new URL("https://example.com/"), AbortSignal.timeout(1000), resolve, fetcher);
  equal(result, null);
});

Deno.test("stops reading oversized bodies", async () => {
  equal(await readLimited(new Response("x".repeat(11)), 10), null);
  equal((await readLimited(new Response("x".repeat(10)), 10))?.length, 10);
});

Deno.test("accepts only image data URLs", () => {
  equal(parseImageDataUrl("data:text/html;base64,AAAA"), null);
  equal(parseImageDataUrl("data:image/png;base64,AAAA")?.mediaType, "image/png");
});
