const { app } = require("@azure/functions");
const { TableClient } = require("@azure/data-tables");
const { authenticateSessionRequest } = require("../lib/session");
const { resolveReadProfile, resolveWriteProfile } = require("../lib/previewTest");

const TABLA_NEV = "MuszakModositasok";

function isValidDateKey(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;
}

function getTableClient() {
    const connectionString =
        process.env.MuszakModositasokStorage;

    if (!connectionString) {
        throw new Error(
            "Hiányzik a MuszakModositasokStorage környezeti változó."
        );
    }

    return TableClient.fromConnectionString(
        connectionString,
        TABLA_NEV
    );
}


// =====================================
// GET /api/muszakok
// Összes műszakmódosítás lekérése
// =====================================

app.http("muszakokGet", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "muszakok",

    handler: async (request) => {
        const auth = await authenticateSessionRequest(request);
        if (!auth.ok) {
            return { status: auth.status, jsonBody: { hiba: auth.error } };
        }
        const readAccess = resolveReadProfile(request, auth.identity.profile);
        if (!readAccess.ok) {
            return { status: readAccess.status, jsonBody: { hiba: readAccess.error } };
        }
        const profile = readAccess.profile;

        try {

            const client = getTableClient();

            const modositasok = {};

            // Preview reads start with the real schedule, then apply isolated
            // preview overrides. A tombstone hides a real entry without deleting it.
            for await (const entity of client.listEntities({ queryOptions: { filter: "PartitionKey eq '" + profile + "'" } })) {
                modositasok[entity.rowKey] = entity.tipus;
            }

            if (readAccess.preview) {
                for await (const entity of client.listEntities({ queryOptions: { filter: "PartitionKey eq '" + readAccess.storagePartition + "'" } })) {
                    if (entity.tipus === "__preview_deleted__") {
                        delete modositasok[entity.rowKey];
                    } else {
                        modositasok[entity.rowKey] = entity.tipus;
                    }
                }
            }

            return {
                status: 200,
                jsonBody: modositasok
            };

        } catch (error) {

            console.error(error);

            return {
                status: 500,
                jsonBody: {
                    hiba: "Nem sikerült lekérni a műszakokat."
                }
            };
        }
    }
});


// =====================================
// POST /api/muszakok
// Műszak létrehozása / módosítása
// =====================================

app.http("muszakokPost", {
    methods: ["POST"],
    authLevel: "anonymous",
    route: "muszakok",

    handler: async (request) => {
        const auth = await authenticateSessionRequest(request);
        if (!auth.ok) {
            return { status: auth.status, jsonBody: { hiba: auth.error } };
        }
        const writeAccess = resolveWriteProfile(request, auth.identity.profile);
        if (!writeAccess.ok) {
            return { status: writeAccess.status, jsonBody: { hiba: writeAccess.error } };
        }
        const profile = writeAccess.profile;

        try {

            let body;
            try {
                body = await request.json();
            } catch (_) {
                return { status: 400, jsonBody: { hiba: "Hibás JSON-kérés." } };
            }

            if (!body || typeof body !== "object" || Array.isArray(body)) {
                return { status: 400, jsonBody: { hiba: "Érvénytelen kérésadat." } };
            }

            const datum = body.datum;
            const tipus = body.tipus;

            if (!isValidDateKey(datum) || !tipus) {

                return {
                    status: 400,
                    jsonBody: {
                        hiba: "Hiányzik a dátum vagy a műszaktípus."
                    }
                };
            }

            const engedelyezettTipusokProfilonkent = {
                tamas: [
                    "nappal", "ejszaka", "szabad", "szabi", "tsz",
                    "nappal_tulora_150", "ejszaka_tulora_150",
                    "nappal_tulora", "ejszaka_tulora"
                ],
                reka: ["nyitas", "zaras", "nyitas_kalvin", "zaras_kalvin", "nyitas_moricz", "zaras_moricz", "nyitas_blaha", "zaras_blaha", "nyitas_budafok", "zaras_budafok", "szombat", "szabad", "szabi"],
                eni: ["nyitas", "zaras", "szabad", "szabi", "eni_0730_1330_itis", "eni_0730_1330_tripla", "eni_1030_1530_itis", "eni_1030_1530_tripla", "eni_1530_2030_itis", "eni_1530_2030_tripla", "eni_1630_2030_itis", "eni_1630_2030_tripla", "eni_0800_1500_itis", "eni_0800_1500_tripla", "eni_0900_1300_itis", "eni_0900_1300_tripla", "eni_1000_1500_itis", "eni_1000_1500_tripla", "eni_1100_1600_itis", "eni_1100_1600_tripla", "eni_1300_2030_itis", "eni_1300_2030_tripla", "eni_1500_2030_itis", "eni_1500_2030_tripla"]
            };
            const engedelyezettTipusok = engedelyezettTipusokProfilonkent[profile] || [];
            const eniDinamikusMuszak = profile === "eni" && (() => {
                const match = /^eni_(\d{4})_(\d{4})_(itis|tripla)$/.exec(tipus);
                if (!match) return false;
                const [, start, end] = match;
                const validTime = value => {
                    const hour = Number(value.slice(0, 2));
                    const minute = Number(value.slice(2));
                    return hour >= 0 && hour <= 23 && [0, 30].includes(minute);
                };
                const startMinutes = Number(start.slice(0, 2)) * 60 + Number(start.slice(2));
                const endMinutes = Number(end.slice(0, 2)) * 60 + Number(end.slice(2));
                return validTime(start) && validTime(end) &&
                    startMinutes >= 360 && startMinutes <= 1200 &&
                    endMinutes >= 390 && endMinutes <= 1230 &&
                    endMinutes > startMinutes;
            })();

            if (!engedelyezettTipusok.includes(tipus) && !eniDinamikusMuszak) {

                return {
                    status: 400,
                    jsonBody: {
                        hiba: "Érvénytelen műszaktípus."
                    }
                };
            }

            const client = getTableClient();

            await client.upsertEntity(
                {
                    partitionKey: writeAccess.storagePartition,
                    rowKey: datum,
                    tipus: tipus
                },
                "Replace"
            );

            return {
                status: 200,
                jsonBody: {
                    siker: true,
                    datum: datum,
                    tipus: tipus
                }
            };

        } catch (error) {

            console.error(error);

            return {
                status: 500,
                jsonBody: {
                    hiba: "Nem sikerült elmenteni a műszakot."
                }
            };
        }
    }
});


// =====================================
// DELETE /api/muszakok?datum=2026-09-20
// Visszaállítás az alapbeosztásra
// =====================================

app.http("muszakokDelete", {
    methods: ["DELETE"],
    authLevel: "anonymous",
    route: "muszakok",

    handler: async (request) => {
        const auth = await authenticateSessionRequest(request);
        if (!auth.ok) {
            return { status: auth.status, jsonBody: { hiba: auth.error } };
        }
        const writeAccess = resolveWriteProfile(request, auth.identity.profile);
        if (!writeAccess.ok) {
            return { status: writeAccess.status, jsonBody: { hiba: writeAccess.error } };
        }
        const profile = writeAccess.profile;

        try {

            const datum =
                request.query.get("datum");

            if (!isValidDateKey(datum)) {

                return {
                    status: 400,
                    jsonBody: {
                        hiba: "Hiányzik a dátum."
                    }
                };
            }

            const client = getTableClient();

            try {

                if (writeAccess.preview) {
                    await client.upsertEntity({
                        partitionKey: writeAccess.storagePartition,
                        rowKey: datum,
                        tipus: "__preview_deleted__"
                    }, "Replace");
                } else {
                    await client.deleteEntity(profile, datum);
                }

            } catch (error) {

                if (error.statusCode !== 404) {
                    throw error;
                }
            }

            return {
                status: 200,
                jsonBody: {
                    siker: true
                }
            };

        } catch (error) {

            console.error(error);

            return {
                status: 500,
                jsonBody: {
                    hiba: "Nem sikerült törölni a módosítást."
                }
            };
        }
    }
});
