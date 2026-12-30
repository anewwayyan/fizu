const crypto = require("node:crypto");
const { TableClient } = require("@azure/data-tables");

const TABLE_NAME = "FelhasznaloiMunkamenetek";
const COOKIE_NAME = "beofizu_session";
const IDLE_LIMIT_MS = 7 * 24 * 60 * 60 * 1000;
const ABSOLUTE_LIMIT_MS = 30 * 24 * 60 * 60 * 1000;

let tablePromise;

function getTable() {
    if (!tablePromise) {
        const connectionString = process.env.MuszakModositasokStorage;
        if (!connectionString) {
            throw new Error("Hiányzik a MuszakModositasokStorage környezeti változó.");
        }
        tablePromise = (async () => {
            const client = TableClient.fromConnectionString(connectionString, TABLE_NAME);
            try {
                await client.createTable();
            } catch (error) {
                if (error.statusCode !== 409) throw error;
            }
            return client;
        })().catch(error => {
            tablePromise = null;
            throw error;
        });
    }
    return tablePromise;
}

function readCookie(request) {
    const header = request.headers.get("cookie") || "";
    const item = header.split(";").map(value => value.trim())
        .find(value => value.startsWith(COOKIE_NAME + "="));
    if (!item) return null;
    try {
        return decodeURIComponent(item.slice(COOKIE_NAME.length + 1));
    } catch (_) {
        return null;
    }
}

function cookieHeader(value, maxAge) {
    return COOKIE_NAME + "=" + encodeURIComponent(value) +
        "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + maxAge;
}

function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

function isSessionExpired(createdAtValue, lastActivityAtValue, now = Date.now()) {
    const createdAt = Date.parse(createdAtValue);
    const lastActivityAt = Date.parse(lastActivityAtValue);
    return !Number.isFinite(createdAt) || !Number.isFinite(lastActivityAt) ||
        now - lastActivityAt >= IDLE_LIMIT_MS || now - createdAt >= ABSOLUTE_LIMIT_MS;
}

async function createSession(profile) {
    const token = crypto.randomBytes(32).toString("base64url");
    const now = Date.now();
    const client = await getTable();
    await client.createEntity({
        partitionKey: "session",
        rowKey: hashToken(token),
        profile,
        createdAt: new Date(now).toISOString(),
        lastActivityAt: new Date(now).toISOString()
    });
    return cookieHeader(token, ABSOLUTE_LIMIT_MS / 1000);
}

function isAllowedRequestOrigin(originHeader, allowedOriginsValue = process.env.ALLOWED_ORIGINS) {
    if (typeof originHeader !== "string" || !originHeader || originHeader === "null") {
        return false;
    }

    let requestOrigin;
    try {
        const parsedOrigin = new URL(originHeader);
        // Origin headers contain an origin only, not a path, query, or fragment.
        if (parsedOrigin.origin !== originHeader) return false;
        requestOrigin = parsedOrigin.origin;
    } catch (_) {
        return false;
    }

    if (typeof allowedOriginsValue !== "string" || !allowedOriginsValue.trim()) {
        return false;
    }

    return allowedOriginsValue.split(",").some(value => {
        const configuredOrigin = value.trim();
        if (!configuredOrigin) return false;

        try {
            const parsedAllowedOrigin = new URL(configuredOrigin);
            return (parsedAllowedOrigin.protocol === "https:" || parsedAllowedOrigin.protocol === "http:") &&
                parsedAllowedOrigin.origin === configuredOrigin &&
                parsedAllowedOrigin.origin === requestOrigin;
        } catch (_) {
            return false;
        }
    });
}

async function authenticateSessionRequest(request) {
    const method = String(request.method || "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
        const origin = request.headers.get("origin");

        if (!isAllowedRequestOrigin(origin)) {
            return {
                ok: false,
                status: 403,
                error: "Érvénytelen kérésforrás. Origin=" +
                    (origin || "hiányzik") + "."
            };
        }
    }

    const token = readCookie(request);
    if (!token || token.length > 256) {
        return { ok: false, status: 401, error: "A munkamenet lejárt. Jelentkezz be újra." };
    }

    const client = await getTable();
    const key = hashToken(token);
    let entity;
    try {
        entity = await client.getEntity("session", key);
    } catch (error) {
        if (error.statusCode === 404) {
            return { ok: false, status: 401, error: "A munkamenet nem érvényes. Jelentkezz be újra." };
        }
        throw error;
    }

    const now = Date.now();
    const expired = isSessionExpired(entity.createdAt, entity.lastActivityAt, now);

    if (expired) {
        await client.deleteEntity("session", key).catch(error => {
            if (error.statusCode !== 404) throw error;
        });
        return { ok: false, status: 401, error: "A munkamenet lejárt. Jelentkezz be újra.", clearCookie: true };
    }

    // Refresh activity at most once per minute to limit Table Storage writes.
    const lastActivityAt = Date.parse(entity.lastActivityAt);
    if (now - lastActivityAt >= 60 * 1000) {
        await client.updateEntity({
            partitionKey: "session",
            rowKey: key,
            lastActivityAt: new Date(now).toISOString()
        }, "Merge");
    }

    if (typeof entity.profile !== "string" || !["tamas", "reka", "eni"].includes(entity.profile)) {
        return { ok: false, status: 401, error: "Érvénytelen munkamenet.", clearCookie: true };
    }

    return { ok: true, identity: { profile: entity.profile } };
}

async function revokeSession(request) {
    const token = readCookie(request);
    if (token && token.length <= 256) {
        const client = await getTable();
        await client.deleteEntity("session", hashToken(token)).catch(error => {
            if (error.statusCode !== 404) throw error;
        });
    }
    return cookieHeader("", 0);
}

module.exports = {
    createSession,
    authenticateSessionRequest,
    revokeSession,
    clearSessionCookie: () => cookieHeader("", 0),
    isSessionExpired,
    isAllowedRequestOrigin,
    IDLE_LIMIT_MS,
    ABSOLUTE_LIMIT_MS
};
