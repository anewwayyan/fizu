const test = require("node:test");
const assert = require("node:assert/strict");
const { isSessionExpired, IDLE_LIMIT_MS, ABSOLUTE_LIMIT_MS } = require("../src/lib/session");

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
