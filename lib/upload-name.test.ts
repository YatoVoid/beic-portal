import { describe, expect, it } from "vitest";
import { cleanUploadName, contentDisposition } from "./upload-name";

describe("cleanUploadName", () => {
  it("keeps an ordinary name, including non-Latin letters", () => {
    expect(cleanUploadName("Pasport surəti.pdf")).toBe("Pasport surəti.pdf");
  });

  it.each([
    ["../../../../srv/beic-portal/app/server.js", "server.js"],
    ["..\\..\\windows\\evil.exe", "evil.exe"],
    ["..", "document"],
    [".env", "env"],
    ["", "document"],
  ])("strips folders and leading dots from %j", (input, expected) => {
    expect(cleanUploadName(input)).toBe(expected);
  });

  it("drops quotes, control characters, and header-breaking characters", () => {
    expect(cleanUploadName('a"b\r\nc;d.pdf')).toBe("abcd.pdf");
  });

  it("caps long names and keeps the extension", () => {
    const name = cleanUploadName(`${"x".repeat(300)}.pdf`);
    expect(name).toHaveLength(120);
    expect(name.endsWith(".pdf")).toBe(true);
  });
});

describe("contentDisposition", () => {
  it("gives an ASCII fallback and the exact UTF-8 name", () => {
    expect(contentDisposition("surət.pdf")).toBe(`attachment; filename="sur_t.pdf"; filename*=UTF-8''sur%C9%99t.pdf`);
  });

  it("can't be broken out of by a quote in an old stored name", () => {
    expect(contentDisposition('a".pdf')).toBe(`attachment; filename="a_.pdf"; filename*=UTF-8''a%22.pdf`);
  });
});
