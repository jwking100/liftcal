/** Fetching a user-supplied URL without letting it reach internal addresses. */

export function isPublicIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
  if (a === 169 && b === 254) return false; // link-local, cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)))) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

/** Only global unicast (2000::/3), minus ranges that can wrap a private IPv4. */
export function isPublicIpv6(ip: string): boolean {
  const [first, second = ""] = ip.toLowerCase().split(":");
  if (!/^[23][0-9a-f]{3}$/.test(first)) return false;
  if (first === "2002") return false; // 6to4
  if (first === "2001" && (second === "" || second === "0" || second === "db8")) return false;
  return true;
}

export type Resolver = (hostname: string) => Promise<string[]>;

/** DNS over HTTPS, so it behaves the same on every runtime. */
export const resolveHost: Resolver = async (hostname) => {
  const lookups = ["A", "AAAA"].map(async (type) => {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`,
      { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) throw new Error("DNS lookup failed");
    const wanted = type === "A" ? 1 : 28;
    const answers: { type: number; data: string }[] = (await res.json()).Answer ?? [];
    return answers.filter((a) => a.type === wanted).map((a) => a.data);
  });
  return (await Promise.all(lookups)).flat();
};

export async function isSafeUrl(url: URL, resolve: Resolver = resolveHost): Promise<boolean> {
  // HTTPS only: see the note on safeFetch.
  if (url.protocol !== "https:") return false;
  if (url.username || url.password || url.port) return false;

  const host = url.hostname;
  if (host.startsWith("[")) return isPublicIpv6(host.slice(1, -1));
  if (/^[0-9.]+$/.test(host)) return isPublicIpv4(host);

  const addresses = await resolve(host);
  return (
    addresses.length > 0 &&
    addresses.every((ip) => (ip.includes(":") ? isPublicIpv6(ip) : isPublicIpv4(ip)))
  );
}

/**
 * Follows redirects by hand so every hop is checked. Returns null if any hop is
 * not allowed. fetch() resolves DNS again itself, so a host could change its
 * answer between the two lookups. Requiring HTTPS covers that: the internal
 * server it pointed at would need a valid certificate for the original hostname.
 */
export async function safeFetch(
  start: URL,
  signal: AbortSignal,
  resolve: Resolver = resolveHost,
  fetcher: typeof fetch = fetch,
): Promise<Response | null> {
  let url = start;
  for (let hop = 0; hop <= 3; hop++) {
    if (!(await isSafeUrl(url, resolve))) return null;
    const response = await fetcher(url, { signal, redirect: "manual" });
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return response;
    await response.body?.cancel();
    url = new URL(location, url);
  }
  return null;
}
