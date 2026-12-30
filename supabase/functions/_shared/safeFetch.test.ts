import { isSafeUrl, safeFetch } from "./safeFetch.ts";
import { parseImageDataUrl, readLimited } from "./http.ts";

function equal(actual: unknown, expected: unknown, label = "") {
  if (actual !== expected) throw new Error(`${label} expected ${expected}, got ${actual}`);
}

const resolve = (host: string) =>
  Promise.resolve(host === "internal.example" ? ["10.0.0.5"] : ["93.184.216.34"]);

Deno.test("blocks internal addresses", async () => {
  for (const url of [
    "https://127.0.0.1/", "https://2130706433/", "https://169.254.169.254/", "https://[::1]/",
    "https://[::ffff:127.0.0.1]/", "https://[fd00::1]/", "https://internal.example/",
    "file:///etc/passwd", "https://example.com:6379/",
  ]) {
    equal(await isSafeUrl(new URL(url), resolve), false, url);
  }
});

Deno.test("allows public hosts, including names starting fc or fd", async () => {
  for (const url of ["https://example.com/a.mp4", "https://fdn.example.com/a.mp4", "https://[2606:4700::1111]/"]) {
    equal(await isSafeUrl(new URL(url), resolve), true, url);
  }
});

Deno.test("checks every redirect", async () => {
  for (const location of ["https://127.0.0.1/", "https://internal.example/", "http://example.com/"]) {
    let calls = 0;
    const fetcher = (() => {
      calls++;
      return Promise.resolve(new Response(null, { status: 302, headers: { location } }));
    }) as typeof fetch;
    const result = await safeFetch(new URL("https://example.com/"), AbortSignal.timeout(1000), resolve, fetcher);
    equal(result, null, location);
    equal(calls, 1, `${location} requests made`);
  }
});

Deno.test("refuses plain http, which DNS rebinding could exploit", async () => {
  equal(await isSafeUrl(new URL("http://example.com/a.mp4"), resolve), false);
});

Deno.test("stops reading oversized bodies", async () => {
  equal(await readLimited(new Response("x".repeat(11)), 10), null);
  equal((await readLimited(new Response("x".repeat(10)), 10))?.length, 10);
});

Deno.test("accepts only image data URLs", () => {
  equal(parseImageDataUrl("data:text/html;base64,AAAA"), null);
  equal(parseImageDataUrl("data:image/png;base64,AAAA")?.mediaType, "image/png");
});
