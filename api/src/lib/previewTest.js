const PREVIEW_HOSTS = new Set([
    "jolly-plant-07e0f0310-3.centralus.5.azurestaticapps.net"
]);

function resolveWriteProfile(request, authenticatedProfile) {
    const requestedProfile = request.headers.get("x-preview-profile");

    if (!requestedProfile) {
        return { ok: true, profile: authenticatedProfile, preview: false };
    }

    let hostname = "";
    try {
        const origin = request.headers.get("origin") || "";
        hostname = new URL(origin).hostname;
    } catch (_) {
        return { ok: false, status: 403, error: "Érvénytelen preview kérés." };
    }

    // Preview impersonation is intentionally limited to Tamás' verified
    // account, this single PR preview hostname, and schedule/calendar data.
    if (
        authenticatedProfile !== "tamas" ||
        !PREVIEW_HOSTS.has(hostname) ||
        !["reka", "eni"].includes(requestedProfile)
    ) {
        return {
            ok: false,
            status: 403,
            error: "A preview tesztmód nem engedélyezett ezen a profilon vagy környezetben."
        };
    }

    return { ok: true, profile: requestedProfile, preview: true };
}

module.exports = { resolveWriteProfile };
