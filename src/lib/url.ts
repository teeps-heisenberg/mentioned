/**
 * Reading a website address someone typed, and telling public addresses from private ones.
 * No I/O: the form uses `parseWebsite` in the browser, and the server uses both functions.
 */

export type ParsedWebsite =
  | { ok: true; domain: string; url: string }
  | { ok: false; reason: "invalid" | "blocked" };

const INVALID: ParsedWebsite = { ok: false, reason: "invalid" };
const BLOCKED: ParsedWebsite = { ok: false, reason: "blocked" };

/** Endings that only mean something inside a private network. */
const PRIVATE_SUFFIXES = [
  "localhost",
  "local",
  "internal",
  "intranet",
  "lan",
  "home",
  "corp",
  "home.arpa",
  "test",
  "invalid",
  "onion",
];

/** Turns what someone typed into a home page address, or says why it cannot be one. */
export function parseWebsite(input: string): ParsedWebsite {
  const typed = input.trim();
  if (!typed) return INVALID;

  const withScheme = typed.includes("://") ? typed : `https://${typed}`;
  if (!URL.canParse(withScheme)) return INVALID;

  const url = new URL(withScheme);
  if (url.protocol !== "https:" && url.protocol !== "http:") return INVALID;
  if (url.username || url.password) return INVALID;

  // The URL parser has already turned 2130706433, 0x7f.1 and similar into 127.0.0.1.
  const host = url.hostname.replace(/\.$/, "");
  if (isIpLiteral(host) || hasPrivateSuffix(host)) return BLOCKED;
  if (url.port) return INVALID;
  if (!/^(?:[a-z0-9_-]+\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/.test(host)) return INVALID;

  return { ok: true, domain: withoutWww(host), url: `${url.protocol}//${host}/` };
}

export function withoutWww(host: string): string {
  return host.replace(/^www\./, "");
}

/** Whether a site is this domain or a part of it, like blog.example.com of example.com. */
export function isWithin(site: string, domain: string): boolean {
  return site === domain || site.endsWith(`.${domain}`);
}

/** The site a link points to, without `www`, or null when it is not a web link. */
export function domainOf(link: string): string | null {
  if (!URL.canParse(link)) return null;
  const url = new URL(link);
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  return withoutWww(url.hostname);
}

function isIpLiteral(host: string): boolean {
  return host.startsWith("[") || /^\d+\.\d+\.\d+\.\d+$/.test(host);
}

function hasPrivateSuffix(host: string): boolean {
  return PRIVATE_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

/** IPv4 ranges that are private, local, reserved or not for a single public host. */
const IPV4_BLOCKED: readonly (readonly [base: string, bits: number])[] = [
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

/**
 * True only for an address on the public internet. Anything unreadable is not public, so a
 * format we did not think of is refused rather than fetched.
 */
export function isPublicAddress(address: string): boolean {
  const ipv4 = parseIpv4(address);
  if (ipv4 !== null) return isPublicIpv4(ipv4);
  const ipv6 = parseIpv6(address);
  return ipv6 !== null && isPublicIpv6(ipv6);
}

function parseIpv4(address: string): number | null {
  const parts = address.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255) return null;
    value = value * 256 + Number(part);
  }
  return value;
}

function isPublicIpv4(value: number): boolean {
  return !IPV4_BLOCKED.some(([base, bits]) => {
    const size = 2 ** (32 - bits);
    return Math.floor(value / size) === Math.floor((parseIpv4(base) ?? 0) / size);
  });
}

/** Eight 16-bit groups, or null when it is not a plain IPv6 address. */
function parseIpv6(address: string): number[] | null {
  let text = address;
  const lastColon = text.lastIndexOf(":");
  if (lastColon === -1) return null;
  if (text.includes(".")) {
    const ipv4 = parseIpv4(text.slice(lastColon + 1));
    if (ipv4 === null) return null;
    const high = Math.floor(ipv4 / 65536).toString(16);
    text = `${text.slice(0, lastColon + 1)}${high}:${(ipv4 % 65536).toString(16)}`;
  }

  const halves = text.split("::");
  if (halves.length > 2) return null;
  const [head = [], tail] = halves.map((half) => (half ? half.split(":") : []));
  const missing = 8 - head.length - (tail?.length ?? 0);
  if (tail ? missing < 1 : missing !== 0) return null;

  const groups = tail ? [...head, ...Array<string>(missing).fill("0"), ...tail] : head;
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/i.test(group))) return null;
  return groups.map((group) => parseInt(group, 16));
}

/** Only 2000::/3 is handed out to public hosts, and a few blocks inside it are not. */
function isPublicIpv6(groups: number[]): boolean {
  const [first = 0, second = 0] = groups;
  if (first < 0x2000 || first > 0x3fff) return false;
  if (first === 0x2001 && second < 0x200) return false; // protocol use, including tunnels
  if (first === 0x2001 && second === 0xdb8) return false; // documentation
  if (first === 0x2002) return false; // wraps an IPv4 address, which could be private
  if (first === 0x3fff && second < 0x1000) return false; // documentation
  return true;
}
