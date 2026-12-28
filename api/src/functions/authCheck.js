const { app } = require("@azure/functions");
const { authenticateRequest } = require("../lib/auth");
const { createSession } = require("../lib/session");

app.http("authCheck", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "auth-check",
    handler: async request => {
        const result = await authenticateRequest(request);
        if (!result.ok) {
            return { status: result.status, jsonBody: { authenticated: false, hiba: result.error } };
        }
        try {
            const cookie = await createSession(result.identity.profile);
            return {
                status: 200,
                headers: { "Set-Cookie": cookie, "Cache-Control": "no-store" },
                jsonBody: { authenticated: true, profile: result.identity.profile }
            };
        } catch (error) {
            console.error("Session creation failed:", error);
            return { status: 503, jsonBody: { authenticated: false, hiba: "A munkamenetet nem sikerült létrehozni." } };
        }
    }
});
