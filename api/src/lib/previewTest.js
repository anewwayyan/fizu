const PREVIEW_HOSTS = new Set([
    "jolly-plant-07e0f0310-3.centralus.5.azurestaticapps.net"
]);

function previewTargetAllowed(request, authenticatedProfile, targetProfile) {
    if (authenticatedProfile !== "tamas" || !["reka", "eni"].includes(targetProfile)) {
        return false;
    }

    try {
        const origin = request.headers.get("origin") || "";
        return PREVIEW_HOSTS.has(new URL(origin).hostname);
    } catch (_) {
        return false;
    }
}

function resolveReadProfile(request, authenticatedProfile) {
    const requestedProfile = request.query.get("profile");
    const previewProfile = request.headers.get("x-preview-profile");

    if (previewProfile) {
        if (requestedProfile !== previewProfile || !previewTargetAllowed(request, authenticatedProfile, previewProfile)) {
            return { ok: false, status: 403, error: "A preview tesztmód nem engedélyezett ezen a profilon vagy környezetben." };
        }
        return {
            ok: true,
            profile: previewProfile,
            preview: true,
            storagePartition: "preview_" + previewProfile
        };
    }

    if (!requestedProfile || requestedProfile === authenticatedProfile) {
        return { ok: true, profile: authenticatedProfile, preview: false, storagePartition: authenticatedProfile };
    }

    if (authenticatedProfile !== "tamas") {
        return { ok: false, status: 403, error: "Nincs jogosultság másik profil adatainak megtekintéséhez." };
    }

    if (!["tamas", "reka", "eni"].includes(requestedProfile)) {
        return { ok: false, status: 400, error: "Érvénytelen profil." };
    }

    return { ok: true, profile: requestedProfile, preview: false, storagePartition: requestedProfile };
}

function resolveWriteProfile(request, authenticatedProfile) {
    const requestedProfile = request.headers.get("x-preview-profile");

    if (!requestedProfile) {
        return { ok: true, profile: authenticatedProfile, preview: false, storagePartition: authenticatedProfile };
    }

    if (!previewTargetAllowed(request, authenticatedProfile, requestedProfile)) {
        return {
            ok: false,
            status: 403,
            error: "A preview tesztmód nem engedélyezett ezen a profilon vagy környezetben."
        };
    }

    return {
        ok: true,
        profile: requestedProfile,
        preview: true,
        storagePartition: "preview_" + requestedProfile
    };
}

module.exports = { resolveReadProfile, resolveWriteProfile };
