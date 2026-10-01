import { beforeEach, describe, expect, it } from "vitest";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure, resetLoginThrottle } from "./login-throttle";

describe("login throttle", () => {
  beforeEach(() => resetLoginThrottle());

  it("blocks an email after 5 failures and lets it through again after 15 minutes", () => {
    const t = 1_000_000;
    for (let i = 0; i < 4; i++) recordLoginFailure("a@x.com", `10.0.0.${i}`, t);
    expect(isLoginBlocked("a@x.com", "10.0.0.99", t)).toBe(false);
    recordLoginFailure("a@x.com", "10.0.0.5", t);
    expect(isLoginBlocked("a@x.com", "10.0.0.99", t)).toBe(true);
    expect(isLoginBlocked("a@x.com", "10.0.0.99", t + 15 * 60 * 1000)).toBe(false);
  });

  it("blocks an IP after 20 failures across different emails", () => {
    for (let i = 0; i < 20; i++) recordLoginFailure(`u${i}@x.com`, "1.2.3.4", 0);
    expect(isLoginBlocked("new@x.com", "1.2.3.4", 0)).toBe(true);
    expect(isLoginBlocked("new@x.com", "5.6.7.8", 0)).toBe(false);
  });

  it("clears an email's failures after a successful login", () => {
    for (let i = 0; i < 5; i++) recordLoginFailure("a@x.com", `10.0.0.${i}`, 0);
    clearLoginFailures("a@x.com");
    expect(isLoginBlocked("a@x.com", "10.0.0.99", 0)).toBe(false);
  });
});
