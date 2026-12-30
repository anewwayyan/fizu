const test = require("node:test");
const assert = require("node:assert/strict");
const { isSessionExpired, isAllowedRequestOrigin, IDLE_LIMIT_MS, ABSOLUTE_LIMIT_MS } = require("../src/lib/session");

const now = Date.parse("2026-12-28T12:00:00.000Z");

test("session remains valid before both limits", () => {
    assert.equal(isSessionExpired(
        new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
        new Date(now - 60 * 60 * 1000).toISOString(),
        now
    ), false);
});

test("session expires at seven days without activity", () => {
    assert.equal(isSessionExpired(
        new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(),
        new Date(now - IDLE_LIMIT_MS).toISOString(),
        now
    ), true);
});

test("session expires at thirty days even with recent activity", () => {
    assert.equal(isSessionExpired(
        new Date(now - ABSOLUTE_LIMIT_MS).toISOString(),
        new Date(now - 1000).toISOString(),
        now
    ), true);
});

test("invalid or missing timestamps fail closed", () => {
    assert.equal(isSessionExpired("not-a-date", new Date(now).toISOString(), now), true);
    assert.equal(isSessionExpired(new Date(now).toISOString(), null, now), true);
});


test("configured www frontend origin is allowed", () => {
    assert.equal(isAllowedRequestOrigin("https://www.beoesfizu.nl", "https://www.beoesfizu.nl"), true);
});

test("unconfigured apex and Azure API origins are rejected", () => {
    assert.equal(isAllowedRequestOrigin("https://beoesfizu.nl", "https://www.beoesfizu.nl"), false);
    assert.equal(isAllowedRequestOrigin("https://example.azurewebsites.net", "https://www.beoesfizu.nl"), false);
});

test("missing, null, malformed, and non-origin headers are rejected", () => {
    const allowed = "https://www.beoesfizu.nl";
    assert.equal(isAllowedRequestOrigin(null, allowed), false);
    assert.equal(isAllowedRequestOrigin("null", allowed), false);
    assert.equal(isAllowedRequestOrigin("not a url", allowed), false);
    assert.equal(isAllowedRequestOrigin("https://www.beoesfizu.nl/path", allowed), false);
});

test("multiple configured origins are matched exactly", () => {
    const allowed = "https://www.beoesfizu.nl, https://beoesfizu.nl";
    assert.equal(isAllowedRequestOrigin("https://beoesfizu.nl", allowed), true);
    assert.equal(isAllowedRequestOrigin("https://evil-beoesfizu.nl", allowed), false);
});

test("missing or malformed allowlist fails closed", () => {
    assert.equal(isAllowedRequestOrigin("https://www.beoesfizu.nl", undefined), false);
    assert.equal(isAllowedRequestOrigin("https://www.beoesfizu.nl", "not a url"), false);
});
