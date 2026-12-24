import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { load } from "cheerio";

const DEFAULT_TIMEOUT_MS = 12_000;
const MAX_TIMEOUT_MS = 30_000;
const MAX_PAGE_BYTES = 1_500_000;
const MAX_SEARCH_BYTES = 1_000_000;
const MAX_REDIRECTS = 4;
const SEARCH_ENDPOINT = "https://html.duckduckgo.com/html/";
const USER_AGENT = "NILE-Crawler/1.0";

const IPV4_NON_PUBLIC_CIDRS: ReadonlyArray<readonly [string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

const LOCAL_HOST_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".test",
  ".invalid",
  ".example",
  ".home.arpa",
  ".onion",
] as const;

const LOCAL_HOSTNAMES = new Set([
  "localhost",
  "metadata",
  "metadata.google.internal",
  "instance-data",
]);

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: "live";
}

export interface FetchedPage {
  url: string;
  title: string;
  text: string;
  html: string;
  fetchedAt: string;
}

interface TimeoutScope {
  signal: AbortSignal;
  dispose: () => void;
}

function createTimeoutScope(timeoutMs?: number): TimeoutScope {
  const controller = new AbortController();
  const effectiveTimeout = normalizeTimeout(timeoutMs);
  const timer = setTimeout(() => {
    controller.abort(new Error("Crawler request timed out"));
  }, effectiveTimeout);

  return {
    signal: controller.signal,
    dispose: () => clearTimeout(timer),
  };
}

function normalizeTimeout(timeoutMs?: number): number {
  if (typeof timeoutMs !== "number" || !Number.isFinite(timeoutMs)) {
    return DEFAULT_TIMEOUT_MS;
  }
  return Math.max(1, Math.min(MAX_TIMEOUT_MS, Math.floor(timeoutMs)));
}

function awaitWithSignal<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(signal.reason ?? new Error("Crawler request aborted"));
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = (): void => {
      cleanup();
      reject(signal.reason ?? new Error("Crawler request aborted"));
    };
    const cleanup = (): void => signal.removeEventListener("abort", onAbort);

    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (error: unknown) => {
        cleanup();
        reject(error);
      },
    );
  });
}

function parseIpv4(address: string): bigint | null {
  const parts = address.split(".");
  if (parts.length !== 4) return null;

  let value = 0n;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return null;
    value = (value << 8n) | BigInt(octet);
  }
  return value;
}

function ipv4CidrContains(address: bigint, baseAddress: string, prefix: number): boolean {
  const base = parseIpv4(baseAddress);
  if (base === null) return true;
  const mask = (0xffff_ffffn << BigInt(32 - prefix)) & 0xffff_ffffn;
  return (address & mask) === (base & mask);
}

function isPublicIpv4(address: string): boolean {
  const value = parseIpv4(address);
  if (value === null || value === 0xffff_ffffn) return false;
  return !IPV4_NON_PUBLIC_CIDRS.some(([base, prefix]) =>
    ipv4CidrContains(value, base, prefix),
  );
}

function ipv6ToBigInt(address: string): bigint | null {
  let normalized = address.toLowerCase();

  if (normalized.includes(".")) {
    const lastColon = normalized.lastIndexOf(":");
    if (lastColon < 0) return null;
    const ipv4 = parseIpv4(normalized.slice(lastColon + 1));
    if (ipv4 === null) return null;
    const high = Number((ipv4 >> 16n) & 0xffffn).toString(16);
    const low = Number(ipv4 & 0xffffn).toString(16);
    normalized = `${normalized.slice(0, lastColon)}:${high}:${low}`;
  }

  const separator = normalized.indexOf("::");
  let groups: string[];
  if (separator >= 0) {
    const left = normalized.slice(0, separator).split(":").filter(Boolean);
    const right = normalized.slice(separator + 2).split(":").filter(Boolean);
    const missing = 8 - left.length - right.length;
    if (missing < 1) return null;
    groups = [...left, ...Array.from({ length: missing }, () => "0"), ...right];
  } else {
    groups = normalized.split(":");
    if (groups.length !== 8) return null;
  }

  if (groups.length !== 8 || groups.some((group) => !/^[\da-f]{1,4}$/.test(group))) {
    return null;
  }

  let value = 0n;
  for (const group of groups) {
    value = (value << 16n) | BigInt(Number.parseInt(group, 16));
  }
  return value;
}

function ipv6CidrContains(value: bigint, base: bigint, prefix: number): boolean {
  const mask = ((1n << 128n) - 1n) ^ ((1n << BigInt(128 - prefix)) - 1n);
  return (value & mask) === (base & mask);
}

function isPublicIpv6(address: string): boolean {
  const value = ipv6ToBigInt(address);
  if (value === null) return false;

  // IPv4-mapped IPv6 addresses inherit the embedded IPv4 address's policy.
  if ((value >> 32n) === 0xffffn) {
    const embeddedIpv4 = value & 0xffff_ffffn;
    const octets = [24n, 16n, 8n, 0n].map((shift) =>
      Number((embeddedIpv4 >> shift) & 0xffn),
    );
    return isPublicIpv4(octets.join("."));
  }

  // Permit only global-unicast space, then reject special-purpose allocations.
  if ((value >> 125n) !== 1n) return false;
  const documentation = ipv6ToBigInt("2001:db8::");
  const special2001 = ipv6ToBigInt("2001::");
  const sixToFour = ipv6ToBigInt("2002::");
  const documentation3fff = ipv6ToBigInt("3fff::");
  if (
    (documentation !== null && ipv6CidrContains(value, documentation, 32)) ||
    (special2001 !== null && ipv6CidrContains(value, special2001, 23)) ||
    (sixToFour !== null && ipv6CidrContains(value, sixToFour, 16)) ||
    (documentation3fff !== null && ipv6CidrContains(value, documentation3fff, 20))
  ) {
    return false;
  }
  return true;
}

function isPublicIp(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return isPublicIpv4(address);
  if (family === 6) return isPublicIpv6(address);
  return false;
}

function hostFromUrl(url: URL): string {
  return url.hostname.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.$/, "");
}

function isLocalHostname(hostname: string): boolean {
  if (!hostname || LOCAL_HOSTNAMES.has(hostname)) return true;
  if (LOCAL_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return true;
  // Single-label DNS names are commonly resolved only within private networks.
  if (!hostname.includes(".")) return true;
  return !/^[a-z0-9.-]+$/.test(hostname);
}

function parsePublicHttpUrl(input: string): URL | null {
  if (typeof input !== "string" || input.length === 0 || input.length > 8_192) return null;
  if (/[\u0000-\u0020\u007f]/.test(input)) return null;

  try {
    const url = new URL(input);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (url.port && url.port !== "80" && url.port !== "443") return null;

    const hostname = hostFromUrl(url);
    if (!hostname) return null;
    const family = isIP(hostname);
    if (family === 0 && isLocalHostname(hostname)) return null;
    if (family !== 0 && !isPublicIp(hostname)) return null;

    // Fragments are not sent in HTTP requests and should not distinguish results.
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

async function validateResolvedTarget(url: URL, signal: AbortSignal): Promise<void> {
  const hostname = hostFromUrl(url);
  const family = isIP(hostname);
  if (family !== 0) {
    if (!isPublicIp(hostname)) throw new Error("Non-public IP address");
    return;
  }

  const addresses = await awaitWithSignal(
    lookup(hostname, { all: true, verbatim: true }),
    signal,
  );
  if (addresses.length === 0 || addresses.some(({ address }) => !isPublicIp(address))) {
    throw new Error("Hostname resolves to a non-public address");
  }
}

/**
 * Checks URL syntax, hostname policy, and DNS answers before considering a URL public.
 * This is a best-effort preflight; fetchPage repeats it before every request and redirect.
 */
export async function isPublicHttpUrl(input: string): Promise<boolean> {
  const url = parsePublicHttpUrl(input);
  if (!url) return false;

  const scope = createTimeoutScope(3_000);
  try {
    await validateResolvedTarget(url, scope.signal);
    return true;
  } catch {
    return false;
  } finally {
    scope.dispose();
  }
}

async function readBoundedText(
  response: Response,
  maxBytes: number,
  signal: AbortSignal,
): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const item = await awaitWithSignal(reader.read(), signal);
      if (item.done) break;
      totalBytes += item.value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error("Response exceeded crawler size limit");
      }
      chunks.push(item.value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\f\v ]+/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Removes executable, hidden, and common non-content elements and risky attributes. */
export function cleanHtml(html: string): string {
  if (typeof html !== "string" || html.length === 0) return "";

  try {
    const $ = load(html);
    $(
      "script,style,noscript,template,svg,canvas,iframe,object,embed,form,button,nav,footer,header,aside,[hidden],[aria-hidden='true'],[role='banner'],[role='navigation'],[role='complementary'],.advertisement,.advert,.cookie,.cookie-banner,.modal,.popup",
    ).remove();

    $("*").each((_, element) => {
      const $element = $(element);
      const attributes = $element.attr();
      if (!attributes) return;

      for (const [name, value] of Object.entries(attributes)) {
        if (
          /^on/i.test(name) ||
          name.toLowerCase() === "style" ||
          name.toLowerCase() === "srcdoc" ||
          /^(?:href|src|xlink:href|action|formaction|poster)$/i.test(name) &&
            /^\s*(?:javascript|vbscript|data):/i.test(value)
        ) {
          $element.removeAttr(name);
        }
      }
    });

    return normalizeWhitespace($("body").html() ?? "");
  } catch {
    return "";
  }
}

function htmlToMarkdown(html: string): string {
  try {
    const $ = load(html);
    $("br").replaceWith("\n");
    $("h1,h2,h3,h4,h5,h6").each((_, element) => {
      const level = Number(element.tagName.slice(1));
      $(element).prepend(`${"#".repeat(Math.max(1, Math.min(6, level)))} `).append("\n\n");
    });
    $("li").each((_, element) => {
      $(element).prepend("- ").append("\n");
    });
    $("p,div,section,article,main,blockquote,pre,table,tr").append("\n");
    return normalizeWhitespace($("body").text());
  } catch {
    return normalizeWhitespace(html.replace(/<[^>]*>/g, " "));
  }
}

function containsHtml(text: string): boolean {
  return /<(?:!doctype\b|\/?(?:html|body|main|article|section|p|div|h[1-6]|ul|ol|li|br|a|table|tr|script|style)\b)/i.test(
    text,
  );
}

function estimateTokens(text: string): number {
  return text.length === 0 ? 0 : Math.ceil(text.length / 4);
}

/** Cleans content and truncates it to a conservative four-characters-per-token budget. */
export function packToTokenBudget(
  text: string,
  maxTokens: number,
): {
  markdown: string;
  rawTokenEstimate: number;
  cleanTokenEstimate: number;
  tokensSaved: number;
} {
  try {
    const safeText = typeof text === "string" ? text : "";
    const rawTokenEstimate = estimateTokens(safeText);
    const cleaned = containsHtml(safeText)
      ? htmlToMarkdown(cleanHtml(safeText))
      : normalizeWhitespace(safeText);
    const cleanTokenEstimate = estimateTokens(cleaned);
    const budget =
      typeof maxTokens === "number" && Number.isFinite(maxTokens)
        ? Math.max(0, Math.floor(maxTokens))
        : 0;

    let markdown = cleaned;
    if (cleanTokenEstimate > budget) {
      const maxCharacters = Math.min(cleaned.length, budget * 4);
      const candidate = cleaned.slice(0, maxCharacters);
      const lastSpace = Math.max(
        candidate.lastIndexOf(" "),
        candidate.lastIndexOf("\n"),
        candidate.lastIndexOf("\t"),
      );
      markdown = candidate.slice(0, lastSpace >= 0 ? lastSpace : maxCharacters).trimEnd();
    }

    return {
      markdown,
      rawTokenEstimate,
      cleanTokenEstimate,
      tokensSaved: Math.max(0, rawTokenEstimate - cleanTokenEstimate),
    };
  } catch {
    const safeText = typeof text === "string" ? normalizeWhitespace(text) : "";
    const rawTokenEstimate = estimateTokens(safeText);
    const budget =
      typeof maxTokens === "number" && Number.isFinite(maxTokens)
        ? Math.max(0, Math.floor(maxTokens))
        : 0;
    const markdown = safeText.slice(0, budget * 4).trimEnd();
    const cleanTokenEstimate = estimateTokens(safeText);
    return {
      markdown,
      rawTokenEstimate,
      cleanTokenEstimate,
      tokensSaved: 0,
    };
  }
}

function normalizeResultUrl(candidate: string | undefined, baseUrl: string): string | null {
  if (!candidate) return null;

  try {
    let resolved = new URL(candidate, baseUrl);
    const duckDuckGoHost = resolved.hostname.toLowerCase();
    if (
      (duckDuckGoHost === "duckduckgo.com" || duckDuckGoHost.endsWith(".duckduckgo.com")) &&
      resolved.pathname.startsWith("/l/")
    ) {
      const unwrapped = resolved.searchParams.get("uddg");
      if (!unwrapped) return null;
      resolved = new URL(unwrapped);
    }

    const validated = parsePublicHttpUrl(resolved.href);
    if (!validated) return null;
    return validated.href;
  } catch {
    return null;
  }
}

/** Searches DuckDuckGo's public HTML endpoint; network and parse failures return an empty list. */
export async function searchWeb(
  query: string,
  options?: { timeoutMs?: number; limit?: number },
): Promise<SearchResult[]> {
  if (typeof query !== "string" || query.trim().length === 0 || query.length > 1_000) return [];

  const limit =
    typeof options?.limit === "number" && Number.isFinite(options.limit)
      ? Math.max(0, Math.min(25, Math.floor(options.limit)))
      : 10;
  if (limit === 0) return [];

  const scope = createTimeoutScope(options?.timeoutMs);
  try {
    const endpoint = new URL(SEARCH_ENDPOINT);
    endpoint.searchParams.set("q", query.trim());
    const response = await awaitWithSignal(
      fetch(endpoint, {
        method: "GET",
        redirect: "error",
        signal: scope.signal,
        headers: {
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
          "user-agent": USER_AGENT,
        },
      }),
      scope.signal,
    );
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return [];
    }

    const html = await readBoundedText(response, MAX_SEARCH_BYTES, scope.signal);
    const $ = load(html);
    const results: SearchResult[] = [];
    const seen = new Set<string>();

    $("a.result__a").each((_, element) => {
      if (results.length >= limit) return;
      const anchor = $(element);
      const title = normalizeWhitespace(anchor.text());
      const url = normalizeResultUrl(anchor.attr("href"), SEARCH_ENDPOINT);
      if (!title || !url || seen.has(url)) return;

      const resultContainer = anchor.closest(".result");
      const snippet = normalizeWhitespace(
        resultContainer.find(".result__snippet").first().text(),
      );
      seen.add(url);
      results.push({ title, url, snippet, source: "live" });
    });

    return results;
  } catch {
    return [];
  } finally {
    scope.dispose();
  }
}

function emptyPage(url: URL | null): FetchedPage {
  return {
    url: url?.href ?? "",
    title: "",
    text: "",
    html: "",
    fetchedAt: new Date().toISOString(),
  };
}

function isRedirectStatus(status: number): boolean {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
}

/** Fetches a public HTTP(S) page, validating DNS/IP policy at every hop; failures return empty fields. */
export async function fetchPage(
  url: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<FetchedPage> {
  const initialUrl = parsePublicHttpUrl(url);
  if (!initialUrl) return emptyPage(null);

  const scope = createTimeoutScope(timeoutMs);
  let currentUrl = initialUrl;
  let redirectCount = 0;

  try {
    while (true) {
      await validateResolvedTarget(currentUrl, scope.signal);
      const response = await awaitWithSignal(
        fetch(currentUrl, {
          method: "GET",
          redirect: "manual",
          signal: scope.signal,
          headers: {
            accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.1",
            "user-agent": USER_AGENT,
          },
        }),
        scope.signal,
      );

      if (isRedirectStatus(response.status)) {
        const location = response.headers.get("location");
        await response.body?.cancel().catch(() => undefined);
        if (!location || redirectCount >= MAX_REDIRECTS) return emptyPage(currentUrl);

        const redirectUrl = parsePublicHttpUrl(new URL(location, currentUrl).href);
        if (!redirectUrl) return emptyPage(currentUrl);
        // Resolve and validate the redirect target before issuing any request to it.
        await validateResolvedTarget(redirectUrl, scope.signal);
        currentUrl = redirectUrl;
        redirectCount += 1;
        continue;
      }

      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        return emptyPage(currentUrl);
      }

      const originalHtml = await readBoundedText(response, MAX_PAGE_BYTES, scope.signal);
      const $ = load(originalHtml);
      const title = normalizeWhitespace($("title").first().text());
      const html = cleanHtml(originalHtml);
      const text = htmlToMarkdown(html);

      return {
        url: currentUrl.href,
        title,
        text,
        html,
        fetchedAt: new Date().toISOString(),
      };
    }
  } catch {
    return emptyPage(currentUrl);
  } finally {
    scope.dispose();
  }
}
