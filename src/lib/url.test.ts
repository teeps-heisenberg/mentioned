import { describe, expect, it } from "vitest";
import { isPublicAddress, parseWebsite } from "./url";

describe("parseWebsite", () => {
  it.each([
    ["example.com", "example.com", "https://example.com/"],
    ["  Example.COM  ", "example.com", "https://example.com/"],
    ["www.example.com/pricing?a=1#top", "example.com", "https://www.example.com/"],
    ["https://example.com/about", "example.com", "https://example.com/"],
    ["http://example.com", "example.com", "http://example.com/"],
    ["shop.example.co.uk", "shop.example.co.uk", "https://shop.example.co.uk/"],
    ["example.com.", "example.com", "https://example.com/"],
    ["müller.de", "xn--mller-kva.de", "https://xn--mller-kva.de/"],
  ])("reads %s", (input, domain, url) => {
    expect(parseWebsite(input)).toEqual({ ok: true, domain, url });
  });

  it.each([
    "",
    "example",
    "my website",
    "ftp://example.com",
    "javascript:alert(1)",
    "file:///etc/passwd",
    "mailto:me@example.com",
    "https://user:pass@example.com",
    "me@example.com",
    "example.com:8080",
    "example.123",
  ])("refuses %s as not a website address", (input) => {
    expect(parseWebsite(input)).toEqual({ ok: false, reason: "invalid" });
  });

  it.each([
    "localhost",
    "http://localhost:3000",
    "app.localhost",
    "http://127.0.0.1",
    "10.0.0.5",
    "172.16.4.1",
    "192.168.1.1",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "http://[fd00::1]/",
    "http://2130706433/",
    "http://0x7f.1/",
    "http://0177.0.0.1/",
    "8.8.8.8",
    "printer.local",
    "metadata.google.internal",
  ])("refuses %s as not public", (input) => {
    expect(parseWebsite(input)).toEqual({ ok: false, reason: "blocked" });
  });
});

describe("isPublicAddress", () => {
  it.each(["8.8.8.8", "93.184.216.34", "172.15.0.1", "172.32.0.1", "2606:4700::6810:84e5"])(
    "allows %s",
    (address) => {
      expect(isPublicAddress(address)).toBe(true);
    },
  );

  it.each([
    "0.0.0.0",
    "10.1.2.3",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "172.16.0.1",
    "172.31.255.255",
    "192.0.2.1",
    "192.168.0.1",
    "198.18.0.1",
    "224.0.0.1",
    "255.255.255.255",
    "::",
    "::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "64:ff9b::7f00:1",
    "2001:db8::1",
    "2002:7f00:1::",
    "fc00::1",
    "fe80::1",
    "fe80::1%eth0",
    "ff02::1",
    "not-an-address",
    "1.2.3",
    "1.2.3.999",
    "1:2:3",
    "2606::1::2",
  ])("refuses %s", (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });
});
