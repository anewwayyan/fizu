const { app } = require("@azure/functions");
const { authenticateSessionRequest, clearSessionCookie } = require("../lib/session");

app.http("sessionCheck", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "session-check",
    handler: async request => {
        try {
            const result = await authenticateSessionRequest(request);
            if (!result.ok) {
                return {
                    status: result.status,
                    headers: {
                        "Cache-Control": "no-store",
                        ...(result.clearCookie ? { "Set-Cookie": clearSessionCookie() } : {})
                    },
                    jsonBody: { authenticated: false, hiba: result.error }
                };
            }
            return {
                status: 200,
                headers: { "Cache-Control": "no-store" },
                jsonBody: { authenticated: true, profile: result.identity.profile }
            };
        } catch (error) {
            console.error("Session check failed:", error);
            return { status: 503, jsonBody: { authenticated: false, hiba: "A munkamenet ellenőrzése átmenetileg nem sikerült." } };
        }
    }
});

app.http("sessionLogout", {
    methods: ["POST"],
    authLevel: "anonymous",
    route: "session-logout",
    handler: async request => {
        try {
            const { revokeSession } = require("../lib/session");
            const cookie = await revokeSession(request);
            return { status: 200, headers: { "Set-Cookie": cookie }, jsonBody: { siker: true } };
        } catch (error) {
            console.error("Session logout failed:", error);
            return { status: 503, jsonBody: { siker: false, hiba: "A munkamenetet nem sikerült lezárni." } };
        }
    }
});
