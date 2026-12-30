 	let temaAtmenetIdozito;
	let temaValtasFolyamatban = false;

	function temaGombFrissites() {
		const sotet = document.documentElement.getAttribute("data-theme") === "dark";
		const gomb = document.querySelector(".theme-toggle");
		if (!gomb) return;
		gomb.textContent = sotet ? "☀️" : "🌙";
		const angol = window.beoGetLanguage && window.beoGetLanguage() === "en";
		gomb.title = sotet
			? (angol ? "Switch to light mode" : "Váltás világos módra")
			: (angol ? "Switch to dark mode" : "Váltás sötét módra");
		gomb.setAttribute("aria-label", gomb.title);
	}

	function toggleTheme() {
		if (temaValtasFolyamatban) return;
		const root = document.documentElement;
		const sotet = root.getAttribute("data-theme") === "dark";

		function alkalmazTema() {
			if (sotet) {
				root.removeAttribute("data-theme");
				localStorage.setItem("theme", "light");
			} else {
				root.setAttribute("data-theme", "dark");
				localStorage.setItem("theme", "dark");
			}
			temaGombFrissites();
		}

		const csokkentettMozgas = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (typeof document.startViewTransition === "function" && !csokkentettMozgas) {
			// Az egész oldal egyetlen, szinkronizált átúszással vált.
			temaValtasFolyamatban = true;
			try {
				const atmenet = document.startViewTransition(alkalmazTema);
				atmenet.finished.catch(function () {}).finally(function () {
					temaValtasFolyamatban = false;
				});
			} catch (hiba) {
				alkalmazTema();
				temaValtasFolyamatban = false;
			}
		} else {
			// Tartalék megoldás olyan böngészőkhöz, ahol nincs View Transition API.
			clearTimeout(temaAtmenetIdozito);
			if (!csokkentettMozgas) root.classList.add("tema-atmenet");
			alkalmazTema();
			temaAtmenetIdozito = setTimeout(function () {
				root.classList.remove("tema-atmenet");
			}, 520);
		}
	}

	temaGombFrissites();
	window.temaGombFrissites = temaGombFrissites;

	/* =========================
	   ÖSSZEG ELREJTÉSE (adatvédelem)
	   ========================= */

	const SZEM_IKON =
		'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';

	const ATHUZOTT_SZEM_IKON =
		'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-6.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.22 4.53M14.12 14.12a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

	// Alapértelmezetten el van rejtve az összeg
	let osszegRejtve = true;

	function frissitPrivacyGomb() {

		const btn = document.getElementById("privacy-btn");

		const celok = [
			document.getElementById("fizu-osszeg"),
			document.getElementById("fizu-varhato")
		];

		celok.forEach(function (el) {
			if (osszegRejtve) {
				el.classList.add("osszeg-elrejtve");
			} else {
				el.classList.remove("osszeg-elrejtve");
			}
		});

		btn.innerHTML = osszegRejtve ? ATHUZOTT_SZEM_IKON : SZEM_IKON;

		if (!isOwner) {
			btn.title = "Az összeg megjelenítéséhez jelentkezz be";
			btn.style.opacity = "0.55";
			btn.style.cursor = "not-allowed";
		} else {
			btn.title = osszegRejtve ? "Összeg megjelenítése" : "Összeg elrejtése";
			btn.style.opacity = "1";
			btn.style.cursor = "pointer";
		}
	}

	function toggleOsszegLathatosag() {

		if (!isOwner) {
			osszegRejtve = true;
			frissitPrivacyGomb();
			return;
		}

		osszegRejtve = !osszegRejtve;
		frissitPrivacyGomb();
	}


	/* =========================
	   BEÁLLÍTÁSOK
	   ========================= */

	// Béradatok a 2026. júliusi és augusztusi bérpapír alapján.
	const HAVI_ALAPBER = 544600;

	// A pótlékok bázisa a bérpapírokból visszaszámolva:
	// 37 559 Ft / 12 óra ≈ 3 129,92 Ft/óra.
	// Ez gyakorlatilag 544 600 / 174.
	const POTLEK_ORADIJ = HAVI_ALAPBER / 174;

	// 15% SZJA + 18,5% TB = kb. 66,5% nettó.
	const NETTO_SZORZO = 0.665;

	// Fix bankszámla-hozzájárulás a bérpapíron.
	const BANKSZAMLA_HOZZAJARULAS = 500;

	// Becsült távolléti díj a két ismert bérpapír átlaga alapján:
	// 2026.07: 4 080,28 Ft/óra
	// 2026.08: 3 975,20 Ft/óra
	const TAVOLLETI_ORADIJ =
		(4080.28 + 3975.20) / 2; // 4 027,74 Ft/óra

	// Egy 12 órás fizetett szabadság becsült távolléti díja.
	const SZABI_12_ORA_TAVOLLETI =
		12 * TAVOLLETI_ORADIJ; // kb. 48 333 Ft

	/*
	   A havibéres alapbér sor szabadság esetén csökken,
	   és helyette külön jelenik meg a fizetett szabadság.
	   A két ismert hónapból visszaszámolt átlagos kieső alapbérrész:

	   Július: 544 600 - 504 751 = 39 849 Ft
	   Augusztus: 544 600 - 505 700 = 38 900 Ft
	*/
	const SZABI_ALAPBER_KIESO_RESZ =
		((544600 - 504751) + (544600 - 505700)) / 2;

	// A havi fix alapbérhez csak a kettő különbségét kell hozzáadni,
	// különben a szabadságot kétszer számolnánk.
	const SZABI_NAPI_KORREKCIO =
		SZABI_12_ORA_TAVOLLETI -
		SZABI_ALAPBER_KIESO_RESZ;

	// TSZ: nem fizetett nap. Becsült levonás 12 óra pótlékalappal.

	/*
	   2026. szeptember 8. = nappalos
	   Ciklus:
	   1. nappal
	   2. éjszaka
	   3. szabad
	   4. szabad
	*/

	const HORGONY = new Date(2026, 8, 8);
	HORGONY.setHours(0, 0, 0, 0);


	/* =========================
	   MŰSZAK TÍPUSA
	   ========================= */

	function muszakTipus(nap) {

	const napKezdet = new Date(
		nap.getFullYear(),
		nap.getMonth(),
		nap.getDate()
	);

	// Tamás utolsó napja: rövidített, 7:00–15:00 közötti nappalos műszak.
	if (selectedProfile === "tamas" && napKezdet.getFullYear() === 2026 && napKezdet.getMonth() === 11 && napKezdet.getDate() === 3) {
		return "nappal";
	}

	// Felhasználói módosítás elsőbbséget élvez.
	const datumKulcs =
		napKezdet.getFullYear() + "-" +
		String(napKezdet.getMonth() + 1).padStart(2, "0") + "-" +
		String(napKezdet.getDate()).padStart(2, "0");

	if (muszakModositasok[datumKulcs]) {
		return muszakModositasok[datumKulcs];
	}

	// Réka és Eni üres beosztással indulnak; nincs automatikus ciklusuk.
	if (selectedProfile === "reka" || selectedProfile === "eni") return "ures";

	const napokKulonbseg =
		Math.round((napKezdet - HORGONY) / 86400000);

	const ciklusIndex =
		((napokKulonbseg % 4) + 4) % 4;

	if (ciklusIndex === 0) {
		return "nappal";
	}

	if (ciklusIndex === 1) {
		return "ejszaka";
	}

	return "szabad";
}


	/* =========================
	   VISSZASZÁMLÁLÁS AZ UTOLSÓ MUNKANAPIG
	   ========================= */

	function frissitFelmondasiVisszaszamlalo() {
		const ertekElem = document.getElementById("felmondas-visszaszamlalo-ertek");
		const alcimElem = document.getElementById("felmondas-visszaszamlalo-alcim");
		if (!ertekElem || !alcimElem) return;

		const celDatum = new Date(2026, 11, 3);
		const ma = new Date();
		ma.setHours(0, 0, 0, 0);

		const napokHatra = Math.max(0, Math.round((celDatum - ma) / 86400000));
		let muszakokHatra = 0;

		// A mai napot nem számoljuk bele: a visszaszámláló a még előttünk álló műszakokat mutatja.
		for (let i = 1; i <= napokHatra; i++) {
			const datum = new Date(ma.getFullYear(), ma.getMonth(), ma.getDate() + i);
			const tipus = muszakTipus(datum);
			if ([
				"nappal", "ejszaka",
				"nappal_tulora", "ejszaka_tulora",
				"nappal_tulora_150", "ejszaka_tulora_150"
			].includes(tipus)) {
				muszakokHatra++;
			}
		}

		ertekElem.textContent = napokHatra + " nap, " + muszakokHatra + " műszak van hátra";

		if (napokHatra === 0) {
			const maAzUtolsoNap =
				ma.getFullYear() === celDatum.getFullYear() &&
				ma.getMonth() === celDatum.getMonth() &&
				ma.getDate() === celDatum.getDate();
			alcimElem.textContent = maAzUtolsoNap
				? "Ma van az utolsó napod."
				: "Az utolsó napod már elérkezett.";
		} else {
			alcimElem.textContent = "Utolsó nap: 2026. december 3.";
		}
	}


	/* =========================
	   MŰSZAK IDŐINTERVALLUM
	   ========================= */

	function muszakIdointervallum(nap) {

		const tipus = muszakTipus(nap);

		const ev = nap.getFullYear();
		const honap = nap.getMonth();
		const napSzam = nap.getDate();

		// 2026. december 3.: az utolsó munkanap csak 7:00–15:00.
		if (selectedProfile === "tamas" && ev === 2026 && honap === 11 && napSzam === 3) {
			return [new Date(ev, honap, napSzam, 7, 0, 0), new Date(ev, honap, napSzam, 15, 0, 0)];
		}

		if (
			tipus === "nappal" ||
			tipus === "nappal_tulora" ||
			tipus === "nappal_tulora_150"
		) {

			return [
				new Date(ev, honap, napSzam, 7, 0, 0),
				new Date(ev, honap, napSzam, 19, 0, 0)
			];
		}

		if (
			tipus === "ejszaka" ||
			tipus === "ejszaka_tulora" ||
			tipus === "ejszaka_tulora_150"
		) {

			return [
				new Date(ev, honap, napSzam, 19, 0, 0),
				new Date(ev, honap, napSzam + 1, 7, 0, 0)
			];
		}

		const eniReszek = selectedProfile === "eni" ? eniMuszakReszek(tipus) : null;
		if (eniReszek) {
			const parseIdo = value => [Number(value.slice(0, 2)), Number(value.slice(2, 4))];
			const [kezdesOra, kezdesPerc] = parseIdo(eniReszek.kezdes);
			const [veOra, vePerc] = parseIdo(eniReszek.befejezes);
			const kezdes = new Date(ev, honap, napSzam, kezdesOra, kezdesPerc);
			const vege = new Date(ev, honap, napSzam, veOra, vePerc);
			if (vege > kezdes) return [kezdes, vege];
			return null;
		}
		const rekaHetvegiMuszak = selectedProfile === "reka"
			? /^(szombat|vasarnap)_(kalvin|moricz|blaha|budafok)$/.exec(tipus)
			: null;
		if (rekaHetvegiMuszak) {
			return [
				new Date(ev, honap, napSzam, 10, 0, 0),
				new Date(ev, honap, napSzam, 18, 0, 0)
			];
		}
		const muszakAlapTipus = tipus.startsWith("nyitas_") ? "nyitas" : tipus.startsWith("zaras_") ? "zaras" : tipus;
		const profilMuszakok = {
			reka: { nyitas: ["08:00", "16:00"], zaras: ["11:00", "19:00"], szombat: ["10:00", "18:00"], vasarnap: ["10:00", "18:00"] }
		};
		const idopont = profilMuszakok[selectedProfile]?.[muszakAlapTipus];
		if (idopont) {
			const [kezdes, befejezes] = idopont;
			const [kezdesOra, kezdesPerc] = kezdes.split(":").map(Number);
			const [veOra, vePerc] = befejezes.split(":").map(Number);
			return [new Date(ev, honap, napSzam, kezdesOra, kezdesPerc), new Date(ev, honap, napSzam, veOra, vePerc)];
		}
		return null;
	}


	function frissitAktualisMuszakPanel() {
		const statuszElem = document.getElementById("aktualis-muszak-statusz");
		const savHatter = document.getElementById("aktualis-muszak-sav-hatter");
		const sav = document.getElementById("aktualis-muszak-sav");
		const idoElem = document.getElementById("aktualis-muszak-ido");
		if (!statuszElem || !savHatter || !sav || !idoElem) return;

		const most = new Date();
		const ma = new Date(most.getFullYear(), most.getMonth(), most.getDate());
		const tegnap = new Date(ma.getFullYear(), ma.getMonth(), ma.getDate() - 1);
		let intervallum = null;
		let tipus = null;
		let maiMuszak = false;

		// Először a tegnap kezdődött, éjszakába nyúló műszakot keressük.
		const tegnapiIntervallum = muszakIdointervallum(tegnap);
		if (tegnapiIntervallum && most >= tegnapiIntervallum[0] && most < tegnapiIntervallum[1]) {
			intervallum = tegnapiIntervallum;
			tipus = muszakTipus(tegnap);
		} else {
			const maiIntervallum = muszakIdointervallum(ma);
			if (maiIntervallum) {
				intervallum = maiIntervallum;
				tipus = muszakTipus(ma);
				maiMuszak = true;
			}
		}

		if (!intervallum) {
			const maiTipus = muszakTipus(ma);
			const uzenetek = {
				ures: "📅 Még nincs beosztás",
				szabad: "😴 Ma szabadnap van",
				szabi: "🅂 Ma szabadságon vagy",
				tsz: "TSZ Többlet szabadság – ma nem dolgozol",
				 nyitas: "🌅 Nyitás – az időpont még nincs megadva"
			};
			statuszElem.textContent = uzenetek[maiTipus] || "⏸️ Most nincs műszak";
			savHatter.hidden = true;
			idoElem.textContent = "";
			return;
		}

		const nevek = {
			nappal: "🌞 Nappalos műszak",
			ejszaka: "🌙 Éjszakás műszak",
			nappal_tulora: "🌞⚡ Nappalos túlóra (200%)",
			ejszaka_tulora: "🌙⚡ Éjszakás túlóra (200%)",
			nappal_tulora_150: "🌞⚡ Nappalos túlóra (150%)",
			ejszaka_tulora_150: "🌙⚡ Éjszakás túlóra (150%)",
			nyitas: "🌅 Nyitás",
			zaras: "🌇 Zárás",
			eni_0730_1330: "Eni · 7:30–13:30", eni_1030_1530: "Eni · 10:30–15:30",
			eni_1530_2030: "Eni · 15:30–20:30", eni_1630_2030: "Eni · 16:30–20:30",
			eni_0800_1500: "Eni · 8:00–15:00", eni_0900_1300: "Eni · 9:00–13:00",
			eni_1000_1500: "Eni · 10:00–15:00", eni_1100_1600: "Eni · 11:00–16:00",
			eni_1300_2030: "Eni · 13:00–20:30", eni_1500_2030: "Eni · 15:00–20:30",
			nyitas_kalvin: "🌅 Nyitás", zaras_kalvin: "🌇 Zárás",
			nyitas_moricz: "🌅 Nyitás", zaras_moricz: "🌇 Zárás",
			nyitas_blaha: "🌅 Nyitás", zaras_blaha: "🌇 Zárás",
			nyitas_budafok: "🌅 Nyitás", zaras_budafok: "🌇 Zárás",
			szombat: "😖🎭🦺 Szombati műszak", vasarnap: "🌤️ Vasárnapi műszak"
		};
		const megjelenitesiNev = selectedProfile === "eni"
			? eniMuszakCim(tipus)
			: (selectedProfile === "reka" && /^szombat_/.test(tipus)
				? "😖🎭🦺 Szombati műszak"
				: (selectedProfile === "reka" && /^vasarnap_/.test(tipus)
					? "🌤️ Vasárnapi műszak"
					: null));
		const kezdes = intervallum[0];
		const vege = intervallum[1];
		const teljes = vege - kezdes;
		const elsoPerc = Math.max(0, Math.min(teljes, most - kezdes));
		const szazalek = teljes > 0 ? (elsoPerc / teljes) * 100 : 100;
		const oraPerc = d => d.toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" });
		let hatra = 0;

		if (most < kezdes) {
			statuszElem.textContent = (megjelenitesiNev || nevek[tipus] || "Műszak") + " – még nem kezdődött el";
			savHatter.hidden = true;
			idoElem.textContent = "";
			return;
		} else if (most >= vege) {
			statuszElem.textContent = (megjelenitesiNev || nevek[tipus] || "Műszak") + " – a mai műszak már véget ért";
			savHatter.hidden = true;
			idoElem.textContent = "";
			return;
		}

		hatra = vege - most;
		savHatter.hidden = false;
		sav.style.width = szazalek.toFixed(1) + "%";
		const hatraPerc = Math.ceil(hatra / 60000);
		const hatraOra = Math.floor(hatraPerc / 60);
		const maradekPerc = hatraPerc % 60;
		statuszElem.textContent = (megjelenitesiNev || nevek[tipus] || "Műszak") + " – folyamatban";
		idoElem.textContent = oraPerc(kezdes) + "–" + oraPerc(vege) + " · " + hatraOra + " óra " + maradekPerc + " perc van hátra";
	}

	function frissitJelmagyarazat() {
		const tartalom = document.querySelector(".jelmagyarazat-tartalom");
		if (!tartalom) return;

		const kozos = [
			["<span class=\"jelmagyarazat-jel\"><span class=\"jelmagyarazat-pont\"></span></span>", "Naptárbejegyzés"],
			["<span class=\"jelmagyarazat-jel\"><span class=\"jelmagyarazat-ma\"></span></span>", "Mai nap"]
		];
		const profilElemek = {
			tamas: [
				["🌞", "Nappalos műszak"],
				["🌙", "Éjszakás műszak"],
				["😴", "Szabadnap"],
				["SZ", "Fizetett szabadság"],
				["TSZ", "Többlet szabadság"],
				["⚡", "Túlóra"]
			],
			reka: [
				["🌅", "Nyitás (08:00–16:00)"],
				["🌇", "Zárás (11:00–19:00)"],
				["😖🎭🦺", "Szombati műszak (10:00–18:00)"],
				["<span style='display:inline-block;width:14px;height:14px;border-radius:4px;background:#f28c28'></span>", "Kálvin"],
				["<span style='display:inline-block;width:14px;height:14px;border-radius:4px;background:#8b5cf6'></span>", "Móricz"],
				["<span style='display:inline-block;width:14px;height:14px;border-radius:4px;background:#5e2a47'></span>", "Blaha"],
				["<span style='display:inline-block;width:14px;height:14px;border-radius:4px;background:#F3E36C'></span>", "Budafok"],
				["😴", "Szabadnap"],
				["<span style='display:inline-block;width:14px;height:14px;border-radius:4px;background:#22c55e'></span>", "Szabadság"]
			],
			eni: [
				["<span style='display:inline-block;width:14px;height:14px;border-radius:4px;background:#FFFFFF;border:1px solid #999'></span>", "Itis"],
				["<span style='display:inline-block;width:14px;height:14px;border-radius:4px;background:#E53935'></span>", "Tripla"],
				["😴", "Szabadnap"],
				["SZ", "Fizetett szabadság"]
			]
		};
		const elemek = (profilElemek[selectedProfile] || profilElemek.tamas)
			.map(function (elem) {
				return '<div class="jelmagyarazat-sor"><span class="jelmagyarazat-jel">' +
					elem[0] + '</span><span>' + elem[1] + '</span></div>';
			});
		const kozosHtml = kozos.map(function (elem) {
			return '<div class="jelmagyarazat-sor">' + elem[0] + '<span>' + elem[1] + '</span></div>';
		}).join("");
		tartalom.innerHTML = elemek.join("") + kozosHtml;
	}

	/* =========================
	   BÉRSZÁMÍTÁS
	   ========================= */

	function husvetVasarnap(ev) {

		const a = ev % 19;
		const b = Math.floor(ev / 100);
		const c = ev % 100;
		const d = Math.floor(b / 4);
		const e = b % 4;
		const f = Math.floor((b + 8) / 25);
		const g = Math.floor((b - f + 1) / 3);
		const h = (19 * a + b - d - g + 15) % 30;
		const i = Math.floor(c / 4);
		const k = c % 4;
		const l = (32 + 2 * e + 2 * i - h - k) % 7;
		const m = Math.floor((a + 11 * h + 22 * l) / 451);
		const honap = Math.floor((h + l - 7 * m + 114) / 31) - 1;
		const nap = ((h + l - 7 * m + 114) % 31) + 1;

		return new Date(ev, honap, nap);
	}


	function datumEltol(datum, napok) {
		return new Date(
			datum.getFullYear(),
			datum.getMonth(),
			datum.getDate() + napok
		);
	}


	function magyarMunkaszunetiNap(datum) {

		const ev = datum.getFullYear();
		const honap = datum.getMonth() + 1;
		const nap = datum.getDate();

		const fix = [
			"1-1",
			"3-15",
			"5-1",
			"8-20",
			"10-23",
			"11-1",
			"12-25",
			"12-26"
		];

		if (fix.includes(honap + "-" + nap)) {
			return true;
		}

		// December 24 is a public holiday from 2026 onward.
		if (ev >= 2026 && honap === 12 && nap === 24) {
			return true;
		}

		const husvet = husvetVasarnap(ev);

		const mozgoUnnepek = [
			datumEltol(husvet, -2), // nagypéntek
			datumEltol(husvet, 1),  // húsvéthétfő
			datumEltol(husvet, 50)  // pünkösdhétfő
		];

		return mozgoUnnepek.some(function (d) {
			return (
				d.getFullYear() === ev &&
				d.getMonth() === datum.getMonth() &&
				d.getDate() === nap
			);
		});
	}


	function metszetOra(kezdet1, veg1, kezdet2, veg2) {

		const kezdet =
			kezdet1 > kezdet2 ? kezdet1 : kezdet2;

		const veg =
			veg1 < veg2 ? veg1 : veg2;

		return veg > kezdet
			? (veg - kezdet) / 3600000
			: 0;
	}


	function muszakPotlekOrak(datum, tipus, tol, ig) {

		if (
			tipus !== "nappal" &&
			tipus !== "nappal_tulora" &&
			tipus !== "nappal_tulora_150" &&
			tipus !== "ejszaka" &&
			tipus !== "ejszaka_tulora" &&
			tipus !== "ejszaka_tulora_150"
		) {
			return {
				husz: 0,
				otven: 0
			};
		}

		const ev = datum.getFullYear();
		const honap = datum.getMonth();
		const nap = datum.getDate();

		let husz = 0;
		let otven = 0;

		if (
			tipus === "nappal" ||
			tipus === "nappal_tulora" ||
			tipus === "nappal_tulora_150"
		) {

			husz += metszetOra(
				new Date(ev, honap, nap, 14, 0, 0),
				new Date(ev, honap, nap, 19, 0, 0),
				tol,
				ig
			);

		} else {

			husz += metszetOra(
				new Date(ev, honap, nap, 19, 0, 0),
				new Date(ev, honap, nap, 22, 0, 0),
				tol,
				ig
			);

			otven += metszetOra(
				new Date(ev, honap, nap, 22, 0, 0),
				new Date(ev, honap, nap + 1, 6, 0, 0),
				tol,
				ig
			);
		}

		return {
			husz: husz,
			otven: otven
		};
	}


	function haviBerOsszesites(ev, honap, ig) {

		const honapKezdete =
			new Date(ev, honap, 1, 0, 0, 0);

		const honapVege =
			new Date(ev, honap + 1, 0, 23, 59, 59, 999);

		const veg =
			ig && ig < honapVege
				? ig
				: honapVege;

		let teljesNormalOra = 0;
		let eddigiNormalOra = 0;

		let teljesLedolgozottOra = 0;
		let eddigiLedolgozottOra = 0;

		let teljesExtraBrutto = 0;
		let eddigiExtraBrutto = 0;

		let szabiNapok = 0;
		let tszNapok = 0;

		// IDEIGLENES DEBUG – részletes bérbontás
		let debugNappalDb = 0;
		let debugEjszakaDb = 0;

		let debugTulora150Db = 0;
		let debugTulora200Db = 0;

		let debugPotlek20Ora = 0;
		let debugPotlek50Ora = 0;

		let debugPotlek20Brutto = 0;
		let debugPotlek50Brutto = 0;

		let debugTulora150Brutto = 0;
		let debugTulora200Brutto = 0;

		let debugMunkaszunetiOra = 0;
		let debugMunkaszunetiBrutto = 0;

		const utolsoNap =
			new Date(ev, honap + 1, 0).getDate();

		for (let nap = 1; nap <= utolsoNap; nap++) {

			const datum =
				new Date(ev, honap, nap);

			const tipus =
				muszakTipus(datum);

			const intervallum =
				muszakIdointervallum(datum);

			const tulora150 =
				tipus === "nappal_tulora_150" ||
				tipus === "ejszaka_tulora_150";

			const tulora200 =
				tipus === "nappal_tulora" ||
				tipus === "ejszaka_tulora";

			const tulora =
				tulora150 || tulora200;

			// IDEIGLENES DEBUG – műszakdarabszámok
			if (
				tipus === "nappal" ||
				tipus === "nappal_tulora" ||
				tipus === "nappal_tulora_150"
			) {
				debugNappalDb++;
			}

			if (
				tipus === "ejszaka" ||
				tipus === "ejszaka_tulora" ||
				tipus === "ejszaka_tulora_150"
			) {
				debugEjszakaDb++;
			}

			if (tulora150) {
				debugTulora150Db++;
			}

			if (tulora200) {
				debugTulora200Db++;
			}

			if (tipus === "szabi") {

				szabiNapok++;

				teljesNormalOra += 12;

				if (veg >= new Date(ev, honap, nap, 19, 0, 0)) {
					eddigiNormalOra += 12;
				}

				continue;
			}

			if (tipus === "tsz") {

    tszNapok++;

    // A TSZ nem ledolgozott idő,
    // de a havi alapbért nem csökkenti.
    // Ezért az alapbér időarányos számlálásában
    // 12 fizetett óraként kezeljük.
    teljesNormalOra += 12;

    const tszNapVege =
        new Date(
            ev,
            honap,
            nap,
            19, 0, 0
        );

    if (veg >= tszNapVege) {
        eddigiNormalOra += 12;
    }

    continue;
}

			if (!intervallum) {
				continue;
			}

			const [ms, me] = intervallum;

			const teljesOra =
				(me - ms) / 3600000;

			const eddigiOra =
				metszetOra(
					ms,
					me,
					honapKezdete,
					veg
				);

			teljesLedolgozottOra += teljesOra;
			eddigiLedolgozottOra += eddigiOra;

			if (!tulora) {
				teljesNormalOra += teljesOra;
				eddigiNormalOra += eddigiOra;
			}

			// 20% és 50% műszakpótlék.
			const teljesPotlekOrak =
				muszakPotlekOrak(
					datum,
					tipus,
					honapKezdete,
					honapVege
				);

			const eddigiPotlekOrak =
				muszakPotlekOrak(
					datum,
					tipus,
					honapKezdete,
					veg
				);

			const potlek20Brutto =
				teljesPotlekOrak.husz *
				POTLEK_ORADIJ *
				0.20;

			const potlek50Brutto =
				teljesPotlekOrak.otven *
				POTLEK_ORADIJ *
				0.50;

			debugPotlek20Ora +=
				teljesPotlekOrak.husz;

			debugPotlek50Ora +=
				teljesPotlekOrak.otven;

			debugPotlek20Brutto +=
				potlek20Brutto;

			debugPotlek50Brutto +=
				potlek50Brutto;

			teljesExtraBrutto +=
				potlek20Brutto +
				potlek50Brutto;

			eddigiExtraBrutto +=
				eddigiPotlekOrak.husz *
					POTLEK_ORADIJ * 0.20 +
				eddigiPotlekOrak.otven *
					POTLEK_ORADIJ * 0.50;

			// Sima túlóra: alap + 50% pótlék = 150%.
			if (tulora150) {

				const tulora150Brutto =
					teljesOra *
					POTLEK_ORADIJ *
					1.5;

				debugTulora150Brutto +=
					tulora150Brutto;

				teljesExtraBrutto +=
					tulora150Brutto;

				eddigiExtraBrutto +=
					eddigiOra *
					POTLEK_ORADIJ *
					1.5;
			}

			// Pihenőnapos túlóra: alap + 100% pótlék = 200%.
			if (tulora200) {

				const tulora200Brutto =
					teljesOra *
					POTLEK_ORADIJ *
					2;

				debugTulora200Brutto +=
					tulora200Brutto;

				teljesExtraBrutto +=
					tulora200Brutto;

				eddigiExtraBrutto +=
					eddigiOra *
					POTLEK_ORADIJ *
					2;
			}

			// Munkaszüneti napon végzett műszak:
			// a bérpapír alapján +200% pótlék.
			if (magyarMunkaszunetiNap(datum)) {

				const munkaszunetiBrutto =
					teljesOra *
					POTLEK_ORADIJ *
					2;

				debugMunkaszunetiOra +=
					teljesOra;

				debugMunkaszunetiBrutto +=
					munkaszunetiBrutto;

				teljesExtraBrutto +=
					munkaszunetiBrutto;

				eddigiExtraBrutto +=
					eddigiOra *
					POTLEK_ORADIJ *
					2;
			}
		}

		const haviAlapKorrigalt =
			Math.max(
				0,
				HAVI_ALAPBER +
				szabiNapok * SZABI_NAPI_KORREKCIO
			);

		const alapArany =
			teljesNormalOra > 0
				? Math.min(
					eddigiNormalOra / teljesNormalOra,
					1
				)
				: 1;

		const teljesBrutto =
			haviAlapKorrigalt +
			teljesExtraBrutto +
			BANKSZAMLA_HOZZAJARULAS;

		const eddigiBrutto =
			haviAlapKorrigalt * alapArany +
			eddigiExtraBrutto +
			BANKSZAMLA_HOZZAJARULAS * alapArany;

		return {
			orak: teljesLedolgozottOra,
			eddigiOrak: eddigiLedolgozottOra,
			brutto: teljesBrutto,
			netto: teljesBrutto * NETTO_SZORZO,
			eddigiBrutto: eddigiBrutto,
			eddigiNetto: eddigiBrutto * NETTO_SZORZO,
			szabiNapok: szabiNapok,
			tszNapok: tszNapok,

			// IDEIGLENES DEBUG – ezt később ki lehet venni
			debug: {
				nappalDb: debugNappalDb,
				ejszakaDb: debugEjszakaDb,

				tulora150Db: debugTulora150Db,
				tulora200Db: debugTulora200Db,

				potlek20Ora: debugPotlek20Ora,
				potlek50Ora: debugPotlek50Ora,

				potlek20Brutto: debugPotlek20Brutto,
				potlek50Brutto: debugPotlek50Brutto,

				tulora150Brutto: debugTulora150Brutto,
				tulora200Brutto: debugTulora200Brutto,

				munkaszunetiOra: debugMunkaszunetiOra,
				munkaszunetiBrutto: debugMunkaszunetiBrutto,

				haviAlapKorrigalt: haviAlapKorrigalt,
				bank: BANKSZAMLA_HOZZAJARULAS
			}
		};
	}


	function idoszakOsszesites(tol, ig) {

		const havi =
			haviBerOsszesites(
				tol.getFullYear(),
				tol.getMonth(),
				ig
			);

		return {
			orak: havi.eddigiOrak,
			penz: havi.eddigiNetto,
			brutto: havi.eddigiBrutto
		};
	}

	/* =========================
	   FORMÁZÁS
	   ========================= */

	function formatFt(szam) {

		return Math.round(szam)
			.toLocaleString("hu-HU") + " Ft";
	}


	function formatDatum(d) {

		return d.getFullYear() + ". " +
			String(d.getMonth() + 1).padStart(2, "0") + ". " +
			String(d.getDate()).padStart(2, "0") + ".";
	}


	/* =========================
	   FIZU FRISSÍTÉSE
	   ========================= */

	function eniFizuOsszesites() {
		const period = window.EniPayCalculator.payrollPeriod(new Date());
		const muszakok = [];
		for (let d = new Date(period.start); d <= period.end; d.setDate(d.getDate() + 1)) {
			const tipus = muszakTipus(d);
			const intervallum = muszakIdointervallum(d);
			if (!intervallum || !/^eni_/.test(tipus)) continue;
			muszakok.push({
				datum: new Date(d),
				start: intervallum[0],
				end: intervallum[1],
				unnepnap: window.EniPayCalculator.isFinnishHoliday(d)
			});
		}
		return window.EniPayCalculator.calculate(muszakok, period.start, period.end);
	}

	function frissitEniFizu() {
		const b = eniFizuOsszesites();
		const eur = n => n.toLocaleString("hu-HU", { style: "currency", currency: "EUR" });
		document.getElementById("eni-pay-gross").textContent = eur(b.brutto);
		document.getElementById("eni-pay-net").textContent = eur(b.netto);
		const fmt = d => d.toLocaleDateString("hu-HU", { year: "numeric", month: "2-digit", day: "2-digit" });
		document.getElementById("eni-pay-info").textContent =
			"Elszámolási időszak: " + fmt(b.kezdet) + " – " + fmt(b.veg) +
			" · " + b.orak.toLocaleString("hu-HU", { maximumFractionDigits: 2 }) + " óra" +
			" · ebből vasárnap " + b.vasarnapiOrak.toLocaleString("hu-HU", { maximumFractionDigits: 2 }) + " óra, esti pótlék " +
			b.estiOrak.toLocaleString("hu-HU", { maximumFractionDigits: 2 }) + " óra";
	}

	function frissitFizu() {

		frissitJelmagyarazat();

		frissitAktualisMuszakPanel();

		if (selectedProfile === "eni") {
			if (bejelentkezve && (currentProfile === "eni" || previewTesztModAktiv())) frissitEniFizu();
			return;
		}
		if (selectedProfile === "reka") {
			const statusz = document.getElementById("fizu-status");
			if (statusz) statusz.textContent = "A bérszámítás jelenleg nincs bekapcsolva.";
			return;
		}

		const most = new Date();


		/* Aktuális hónap első napja */

		const honapKezdete = new Date(
			most.getFullYear(),
			most.getMonth(),
			1,
			0, 0, 0
		);


		/* Aktuális hónap utolsó napja */

		const honapVege = new Date(
			most.getFullYear(),
			most.getMonth() + 1,
			0,
			23, 59, 59
		);


		/* 
		   Következő fizetés:

		   Ha még nincs 8-a:
		   aktuális hónap 8.

		   Ha már elmúlt 8-a:
		   következő hónap 8.
		*/

		const fizetesHonap =
			most.getDate() < 8
				? most.getMonth()
				: most.getMonth() + 1;

		const fizetesEv =
			most.getFullYear() +
			(
				fizetesHonap > 11
					? 1
					: 0
			);

		const kovetkezo = new Date(
			fizetesEv,
			fizetesHonap % 12,
			8,
			0, 0, 0
		);


		/* Eddig megkeresett pénz */

		const eddig =
			idoszakOsszesites(honapKezdete, most);

		const eddigOsszeg =
			eddig.penz;

		document.getElementById("fizu-osszeg")
			.textContent = formatFt(eddigOsszeg);


		/* Teljes havi várható fizetés */

		const havi =
			haviBerOsszesites(
				most.getFullYear(),
				most.getMonth(),
				honapVege
			);

		const haviOrak =
			havi.orak;

		const haviOsszeg =
			havi.netto;

		document.getElementById("fizu-varhato")
			.textContent =
				"💰 Várható nettó 8-án: ~" +
				formatFt(haviOsszeg) +
				" (" +
				Math.round(haviOrak * 10) / 10 +
				" ledolgozott óra)";


		/* Progress bar */

		const progress =
			haviOsszeg > 0
				? Math.min(
					(eddigOsszeg / haviOsszeg) * 100,
					100
				)
				: 0;

		document.getElementById("progress-bar")
			.style.width = progress + "%";


		/* Aktuális műszak állapota */

		let aktivTipus = null;
		let aktivIntervallum = null;

		/*
		   Éjszakás műszak átnyúlik a következő napra.
		   Ezért először a tegnap kezdődött műszakot nézzük meg.
		*/

		const tegnap = new Date(
			most.getFullYear(),
			most.getMonth(),
			most.getDate() - 1
		);

		const tegnapiIntervallum =
			muszakIdointervallum(tegnap);

		if (tegnapiIntervallum) {

			const [tegnapKezdet, tegnapVeg] =
				tegnapiIntervallum;

			if (
				most >= tegnapKezdet &&
				most <= tegnapVeg
			) {
				aktivTipus = muszakTipus(tegnap);
				aktivIntervallum = tegnapiIntervallum;
			}
		}

		/*
		   Ha nem tart még a tegnapi műszak,
		   akkor megnézzük a mai nap műszakját.
		*/

		if (!aktivIntervallum) {

			const maiIntervallum =
				muszakIdointervallum(most);

			if (maiIntervallum) {

				const [maiKezdet, maiVeg] =
					maiIntervallum;

				if (
					most >= maiKezdet &&
					most <= maiVeg
				) {
					aktivTipus = muszakTipus(most);
					aktivIntervallum = maiIntervallum;
				}
			}
		}

		let statusSzoveg;

		if (aktivIntervallum) {

			let muszakNev;

			if (aktivTipus === "nyitas") {
				muszakNev = "🌅 Nyitás";
			} else if (aktivTipus === "zaras") {
				muszakNev = "🌇 Zárás";
			} else if (aktivTipus === "szombat" || /^szombat_/.test(aktivTipus)) {
				muszakNev = "😖🎭🦺 Szombati műszak";
			} else if (/^vasarnap_/.test(aktivTipus)) {
				muszakNev = "🌤️ Vasárnapi műszak";
			} else if (aktivTipus === "nappal") {

				muszakNev =
					"🌞 Nappalos műszak";

			} else if (aktivTipus === "nappal_tulora_150") {

				muszakNev =
					"🌞⚡ Nappalos túlóra (150%)";

			} else if (aktivTipus === "ejszaka_tulora_150") {

				muszakNev =
					"🌙⚡ Éjszakás túlóra (150%)";

			} else if (aktivTipus === "nappal_tulora") {

				muszakNev =
					"🌞⚡ P-Nappalos túlóra (200%)";

			} else if (aktivTipus === "ejszaka_tulora") {

				muszakNev =
					"🌙⚡ P-Éjszakás túlóra (200%)";

			} else {

				muszakNev =
					"🌙 Éjszakás műszak";
			}

			if (selectedProfile === "tamas" && isOwner) {
				statusSzoveg = muszakNev + " – megy a számláló!";
			} else {
				const kezdes = aktivIntervallum[0].toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" });
				const vege = aktivIntervallum[1].toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" });
				statusSzoveg = muszakNev + " (" + kezdes + "–" + vege + ")";
			}

		} else {

			const maiTipus =
				muszakTipus(most);

			if (maiTipus === "ures") {
				statusSzoveg = "📅 Még nincs beosztás";
			} else if (maiTipus === "nyitas") {
				statusSzoveg = "🌅 Nyitás – az időpont még nincs megadva.";
			} else if (maiTipus === "zaras") {
				statusSzoveg = "🌇 Zárás";
			} else if (maiTipus === "szombat" || /^szombat_/.test(maiTipus)) {
				statusSzoveg = "😖🎭🦺 Szombati műszak";
			} else if (/^vasarnap_/.test(maiTipus)) {
				statusSzoveg = "🌤️ Vasárnapi műszak";
			} else if (maiTipus === "szabad") {

				statusSzoveg = isOwner
					? "😴 Ma szabadnap van, a számláló most nem nő."
					: "😴 Szabadnap";

			} else if (maiTipus === "szabi") {

				statusSzoveg = isOwner
					? "🅂 Szabin vagy, a számláló most nem nő."
					: "🅂 Szabadság";

			} else if (maiTipus === "tsz") {

				statusSzoveg = isOwner
					? "TSZ Többlet szabadság – ma nem dolgozol."
					: "TSZ Többlet szabadság";

			} else {

				statusSzoveg = isOwner
					? "⏸️ Most nincs műszak, a számláló szünetel."
					: "⏸️ Most nincs műszak";
			}
		}


		document.getElementById("fizu-status")
			.textContent = statusSzoveg;


		/* Napok a következő fizetésig */

		const napokAFizuig =
			Math.ceil(
				(kovetkezo - most) / 86400000
			);


		/* Alsó információs sor */

		document.getElementById("fizu-info")
			.textContent =
				"Időszak: " +
				formatDatum(honapKezdete) +
				" – " +
				formatDatum(honapVege) +
				" · Következő fizetés: " +
				formatDatum(kovetkezo) +
				" (" +
				napokAFizuig +
				" nap múlva)";
	}


	/* =========================
	   MŰSZAKNAPTÁR
	   ========================= */

	let naptarHonapEltolas = 0;

	function naptarHonapotValt(irany) {
		naptarHonapEltolas += irany;
		generalMuszakNaptar();
	}

	function naptarMa() {
		naptarHonapEltolas = 0;
		generalMuszakNaptar();
	}

	function generalMuszakNaptar() {

		const most = new Date();

		const megjelenitettHonap =
			new Date(
				most.getFullYear(),
				most.getMonth() + naptarHonapEltolas,
				1
			);

		const ev = megjelenitettHonap.getFullYear();
		const honap = megjelenitettHonap.getMonth();


		const naptarNyelv = window.beoGetLanguage && window.beoGetLanguage() === "en" ? "en-GB" : "hu-HU";
		const honapNeve =
			new Intl.DateTimeFormat(naptarNyelv, {
				month: "long"
			}).format(
				new Date(ev, honap, 1)
			);


		const napokSzama =
			new Date(
				ev,
				honap + 1,
				0
			).getDate();


		const elsoNap =
			new Date(
				ev,
				honap,
				1
			).getDay();


		/* Hétfő legyen az első nap */

		const eltolodas =
			(elsoNap + 6) % 7;


		let html = `

			<div class="naptar-cim-sor">

				<button
					class="naptar-nav"
					onclick="naptarHonapotValt(-1)"
					aria-label="Előző hónap"
					title="Előző hónap"
				>‹</button>

				<div class="naptar-cim">
					<div>${ev}. ${honapNeve}</div>
					<button
						class="naptar-ma-gomb"
						onclick="naptarMa()"
						title="Ugrás a mai hónapra"
						aria-label="Ugrás a mai hónapra"
					>Ma</button>
				</div>

				<button
					class="naptar-nav"
					onclick="naptarHonapotValt(1)"
					aria-label="Következő hónap"
					title="Következő hónap"
				>›</button>

			</div>

			<div class="naptar-fejlec">

				${(naptarNyelv === "en-GB" ? ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] : ["H", "K", "Sze", "Cs", "P", "Szo", "V"]).map(nap => "<div>" + nap + "</div>").join("")}

			</div>

			<div class="naptar-napok">

		`;


		/* Üres mezők a hónap elején */

		for (
			let i = 0;
			i < eltolodas;
			i++
		) {

			html +=
				`<div class="nap nap-ures"></div>`;
		}


		/* Napok */

		for (
			let nap = 1;
			nap <= napokSzama;
			nap++
		) {

			const datum =
				new Date(
					ev,
					honap,
					nap
				);

			const tipus =
				muszakTipus(datum);


			let osztaly = "nap ";
			let jel = "";


			if (tipus === "ures") {
				osztaly += "nap-ures";
				jel = "";
			} else if (selectedProfile === "eni" && eniMuszakReszek(tipus)) {
				const reszek = eniMuszakReszek(tipus);
				osztaly += reszek.helyszin ? "nap-helyszin-" + reszek.helyszin : "nap-nappal";
				jel = eniMuszakCim(tipus);
			} else if (/^(nyitas|zaras)_(kalvin|moricz|blaha|budafok)$/.test(tipus)) {
				const helyszin = tipus.split("_")[1];
				osztaly += "nap-helyszin-" + helyszin;
				jel = tipus.startsWith("nyitas_") ? "🌅 Nyitás" : "🌇 Zárás";
			} else if (tipus === "nyitas") {
				osztaly += "nap-nappal";
				jel = "🌅";
			} else if (tipus === "zaras") {
				osztaly += "nap-ejszaka";
				jel = "🌇";
			} else if (/^(szombat|vasarnap)_(kalvin|moricz|blaha|budafok)$/.test(tipus)) {
				const helyszin = tipus.split("_")[1];
				osztaly += "nap-helyszin-" + helyszin;
				jel = tipus.startsWith("szombat_") ? "Szombat" : "Vasárnap";
			} else if (tipus === "szombat") {
				osztaly += "nap-nappal";
				jel = "😖🎭🦺";
			} else if (tipus === "nappal") {

				osztaly += "nap-nappal";
				jel = "🌞";

			} else if (
				tipus === "nappal_tulora" ||
				tipus === "nappal_tulora_150"
			) {

				osztaly += "nap-nappal nap-tulora";
				jel = "🌞⚡";

			} else if (
				tipus === "ejszaka" ||
				tipus === "ejszaka_tulora" ||
				tipus === "ejszaka_tulora_150"
			) {

				osztaly += "nap-ejszaka";

				if (
					tipus === "ejszaka_tulora" ||
					tipus === "ejszaka_tulora_150"
				) {
					osztaly += " nap-tulora";
					jel = "🌙⚡";
				} else {
					jel = "🌙";
				}

			} else if (tipus === "szabi") {

				osztaly += selectedProfile === "reka" ? "nap-reka-szabi" : "nap-szabi";
				jel = "SZ";

			} else if (tipus === "tsz") {

				osztaly += "nap-tsz";
				jel = "TSZ";

			} else {

				osztaly += "nap-szabad";
				jel = "😴";
			}


			/* Munkaszüneti nap kiemelése */
			if (magyarMunkaszunetiNap(datum)) {
				osztaly += " nap-unnepnap";
			}

			/* Mai nap kiemelése */

			const ma =
				nap === most.getDate() &&
				honap === most.getMonth() &&
				ev === most.getFullYear();


			if (ma) {
				osztaly += " nap-ma";
			}


			const kulcs = datumKulcs(ev, honap, nap);
			const vanBejegyzes = !!naptarBejegyzesek[kulcs];

			const pontHtml =
				szerkeszthetoKivalasztottProfil() && vanBejegyzes
					? `<span class="naptar-pont" title="Van naptárbejegyzés"></span>`
					: "";

			html += `

				<div class="${osztaly}"
					onclick="muszakModalMegnyit(${ev}, ${honap}, ${nap})"
					title="${naptarNyelv === "en-GB" ? "Tap for changing the shift" : "Kattints a nap beállításaihoz"}">

					${pontHtml}

					<div class="nap-jel">
						${jel}
					</div>

					<div class="nap-szam">
						${nap}
					</div>

				</div>

			`;
		}


		html += `</div>`;


		document.getElementById(
			"muszak-naptar"
		).innerHTML = html;
	}




	/* =========================
	   ENTRA EXTERNAL ID AUTH
	   ========================= */

	const TENANT_ID = "86781723-aefe-44af-837b-bc1abdaf1a05";
	const CLIENT_ID = "d36934be-a868-45b7-a097-9c31a2f5505e";
	const API_SCOPE = "api://6b79a267-32cd-42db-a8c9-5971e5afc4a1/access_as_user";
	const AUTHORITY = "https://beofizu.ciamlogin.com/" + TENANT_ID;

	const msalApp = new msal.PublicClientApplication({
		auth: {
			clientId: CLIENT_ID,
			authority: AUTHORITY,
			knownAuthorities: [
				"beofizu.ciamlogin.com",
				TENANT_ID + ".ciamlogin.com"
			],
			redirectUri: window.location.origin + "/",
			postLogoutRedirectUri: window.location.origin + "/"
		},
		cache: { cacheLocation: "localStorage" }
	});

	let isOwner = false; // Csak a belépett felhasználó saját profilja szerkeszthető.
	let bejelentkezve = false;
	let currentProfile = null;
	let selectedProfile = null;
	let currentAccount = null;

	const PREVIEW_TEST_HOST = "jolly-plant-07e0f0310-3.centralus.5.azurestaticapps.net";
	function previewTesztModAktiv() {
		return bejelentkezve && currentProfile === "tamas" &&
			window.location.hostname === PREVIEW_TEST_HOST;
	}
	function szerkeszthetoKivalasztottProfil() {
		return isOwner || (previewTesztModAktiv() && ["reka", "eni"].includes(selectedProfile));
	}

	function apiReadUrl(path) {
		if (!selectedProfile || selectedProfile === currentProfile) return path;
		return path + (path.includes("?") ? "&" : "?") + "profile=" + encodeURIComponent(selectedProfile);
	}

	function profilMegjelenitese(profile) {
		const nevek = {
			tamas: "Filus Tamás",
			reka: "Laudon Réka",
			eni: "Filus Enikő"
		};
		return nevek[profile] || "Bejelentkezett felhasználó";
	}

	async function acquireApiToken() {
		const account = msalApp.getActiveAccount() || currentAccount || msalApp.getAllAccounts()[0];
		if (!account) throw new Error("Nincs bejelentkezett Microsoft-fiók.");
		msalApp.setActiveAccount(account);
		currentAccount = account;
		try {
			const result = await msalApp.acquireTokenSilent({ account, scopes: [API_SCOPE] });
			return result.accessToken;
		} catch (error) {
			const interactionNeeded =
				error instanceof msal.InteractionRequiredAuthError ||
				(error && ["interaction_required", "login_required", "consent_required"].includes(error.errorCode));
			if (interactionNeeded) await msalApp.acquireTokenRedirect({ account, scopes: [API_SCOPE] });
			throw error;
		}
	}

	async function apiFetch(url, options = {}) {
		const headers = new Headers(options.headers || {});
		if (previewTesztModAktiv() && selectedProfile !== currentProfile) {
			headers.set("X-Preview-Profile", selectedProfile);
		}
		const response = await window.fetch(url, { ...options, credentials: "same-origin", headers });
		if (response.status === 401 && bejelentkezve) {
			bejelentkezve = false;
			isOwner = false;
			currentProfile = null;
			selectedProfile = null;
			currentAccount = null;
			frissitAuthFelulet();
		}
		return response;
	}

	function bejelentkezesInditasa() {
		return msalApp.loginRedirect({ scopes: [API_SCOPE], prompt: "login" });
	}

	async function kijelentkezesInditasa() {
		const account = msalApp.getActiveAccount() || currentAccount;
		try {
			await window.fetch("/api/session-logout", { method: "POST", credentials: "same-origin" });
		} catch (error) {
			console.error("A szerveroldali munkamenet lezárása nem sikerült:", error);
		}
		return msalApp.logoutRedirect({ account: account || undefined, postLogoutRedirectUri: window.location.origin + "/" });
	}

	async function authAllapotBetoltese() {
		try {
			const redirectResult = await msalApp.handleRedirectPromise();
			if (redirectResult && redirectResult.account) {
				msalApp.setActiveAccount(redirectResult.account);
				currentAccount = redirectResult.account;
				const accessToken = await acquireApiToken();
				const response = await window.fetch("/api/auth-check", {
					method: "GET",
					credentials: "same-origin",
					headers: { "X-API-Authorization": "Bearer " + accessToken, "Accept": "application/json" }
				});
				const result = await response.json().catch(() => ({}));
				if (!response.ok || result.authenticated !== true || !result.profile) {
					throw new Error(result.hiba || "A szerver nem tudta létrehozni a munkamenetet.");
				}
				currentProfile = result.profile;
			} else {
				currentAccount = msalApp.getActiveAccount() || msalApp.getAllAccounts()[0] || null;
				if (!currentAccount) {
					bejelentkezve = false;
					isOwner = false;
					currentProfile = null;
					selectedProfile = null;
					frissitAuthFelulet();
					return false;
				}
				const response = await window.fetch("/api/session-check", {
					method: "GET",
					credentials: "same-origin",
					headers: { "Accept": "application/json" }
				});
				const result = await response.json().catch(() => ({}));
				if (!response.ok || result.authenticated !== true || !result.profile) {
					await msalApp.clearCache({ account: currentAccount });
					currentAccount = null;
					bejelentkezve = false;
					isOwner = false;
					currentProfile = null;
					selectedProfile = null;
					frissitAuthFelulet();
					return false;
				}
				currentProfile = result.profile;
			}
			msalApp.setActiveAccount(currentAccount);
			selectedProfile = currentProfile;
			bejelentkezve = true;
			isOwner = selectedProfile === currentProfile;
		} catch (error) {
			console.error("Nem sikerült ellenőrizni a munkamenetet:", error);
			bejelentkezve = false;
			isOwner = false;
			currentProfile = null;
			selectedProfile = null;
			currentAccount = null;
			if (error && error.errorCode) {
				const status = document.getElementById("auth-error");
				if (status) status.textContent = "Bejelentkezési hiba: " + error.message;
			}
		}
		frissitAuthFelulet();
		return bejelentkezve;
	}

	function frissitAuthFelulet() {
		const loginBtn = document.getElementById("auth-login-btn");
		const loggedIn = document.getElementById("auth-logged-in");
		const displayName = profilMegjelenitese(currentProfile);
		const viewedName = profilMegjelenitese(selectedProfile || currentProfile);
		const ownProfileSelected = bejelentkezve && selectedProfile === currentProfile;
		const payEnabled = selectedProfile === "tamas";
		const payPanelEnabled = selectedProfile === "tamas" || selectedProfile === "eni";
		const payPanel = document.getElementById("desktop-pay");
		const payHistory = document.querySelector(".dashboard-history");
		const payDebug = document.getElementById("ber-debug");
		if (payPanel) payPanel.style.display = (ownProfileSelected || (previewTesztModAktiv() && selectedProfile === "eni")) && payPanelEnabled ? "" : "none";
		const tamasPayContent = document.getElementById("tamas-pay-content");
		const eniPayContent = document.getElementById("eni-pay-content");
		if (tamasPayContent) tamasPayContent.style.display = selectedProfile === "tamas" && ownProfileSelected ? "" : "none";
		if (eniPayContent) eniPayContent.style.display = selectedProfile === "eni" && (ownProfileSelected || previewTesztModAktiv()) ? "" : "none";
		if (payHistory) payHistory.style.display = ownProfileSelected && selectedProfile === "tamas" ? "" : "none";
		if (payDebug) {
			payDebug.style.display = ownProfileSelected && selectedProfile === "tamas" ? "block" : "none";
			if (!ownProfileSelected) payDebug.removeAttribute("open");
		}
		const payInfo = document.getElementById("fizu-info");
		if (payInfo) payInfo.style.display = ownProfileSelected && selectedProfile === "tamas" ? "" : "none";
		const switcher = document.getElementById("profile-switcher");
		const profileSelect = document.getElementById("profile-select");
		if (switcher) switcher.style.display = bejelentkezve && currentProfile === "tamas" ? "flex" : "none";
		if (profileSelect && selectedProfile) profileSelect.value = selectedProfile;
		if (loginBtn) loginBtn.style.display = bejelentkezve ? "none" : "inline-flex";
		if (loggedIn) loggedIn.style.display = bejelentkezve ? "flex" : "none";
		const mobileStatus = loggedIn && loggedIn.querySelector(".auth-status");
		if (mobileStatus) mobileStatus.textContent = "Belépve: " + displayName;

		const desktopAccount = document.getElementById("desktop-account");
		const desktopLogin = document.getElementById("desktop-login");
		const desktopAccountName = document.getElementById("desktop-account-name");
		const desktopAccountRole = document.getElementById("desktop-account-role");
		if (desktopAccount && desktopLogin) {
			desktopAccount.style.display = bejelentkezve ? "block" : "none";
			desktopLogin.style.display = bejelentkezve ? "none" : "flex";
			if (desktopAccountName) desktopAccountName.textContent = displayName;
			if (desktopAccountRole) desktopAccountRole.textContent =
				selectedProfile && selectedProfile !== currentProfile
					? "Megtekintés: " + viewedName
					: "Saját adatok";
		}

		if (!isOwner) osszegRejtve = true;
		document.querySelectorAll(".owner-beradat").forEach(function (el) {
			if (!isOwner || !payEnabled) el.style.display = "none";
			else el.style.display = el.id === "privacy-btn" ? "flex" : "block";
		});
		const berDebug = document.getElementById("ber-debug");
		if (berDebug) {
			berDebug.style.display = isOwner && payEnabled ? "block" : "none";
			if (!isOwner || !payEnabled) berDebug.removeAttribute("open");
		}
		frissitPrivacyGomb();
		fizetesElozmenyekMegjelenitese();
		const privLegend = document.querySelector(".owner-legend-entry");
		if (privLegend) privLegend.style.display = isOwner && payEnabled ? "flex" : "none";
		if (window.matchMedia("(min-width: 1100px)").matches) {
			const history = document.getElementById("fizetes-elozmenyek");
			if (history) history.open = bejelentkezve && payEnabled;
		}
		const countdown = document.getElementById("felmondas-visszaszamlalo");
		if (countdown) countdown.style.display = selectedProfile === "tamas" ? "" : "none";
		frissitSzerkesztesJog();
		frissitFizu();
	}

	function frissitSzerkesztesJog() {
		const ownerResz = document.getElementById("owner-szerkesztes");
		const nemOwnerUzenet = document.getElementById("nem-owner-uzenet");
		if (!ownerResz || !nemOwnerUzenet) return;
		ownerResz.style.display = szerkeszthetoKivalasztottProfil() ? "block" : "none";
		nemOwnerUzenet.style.display = szerkeszthetoKivalasztottProfil() ? "none" : "block";
		ownerResz.querySelectorAll("[data-profiles]").forEach(function (gomb) {
			gomb.style.display = gomb.dataset.profiles.split(",").includes(selectedProfile) ? "" : "none";
		});
	}

	async function profilValtas(profile) {
		if (currentProfile !== "tamas" || !["tamas", "reka", "eni"].includes(profile)) return;
		if (profile === selectedProfile) return;

		selectedProfile = profile;
		isOwner = selectedProfile === currentProfile;
		muszakModositasok = {};
		naptarBejegyzesek = {};
		fizetesElozmenyek = {};

		frissitAuthFelulet();
		frissitFizu();
		generalMuszakNaptar();

		await Promise.all([
			muszakModositasokBetoltese(),
			naptarBejegyzesekBetoltese(),
			fizetesElozmenyekBetoltese()
		]);
		frissitFizu();
		generalMuszakNaptar();
	}

	document.getElementById("profile-select")?.addEventListener("change", function (event) {
		profilValtas(event.target.value);
	});

	document.getElementById("auth-login-btn")?.addEventListener("click", function (event) {
		event.preventDefault();
		bejelentkezesInditasa();
	});
	document.getElementById("desktop-login")?.addEventListener("click", function (event) {
		event.preventDefault();
		bejelentkezesInditasa();
	});
	document.querySelectorAll(".desktop-logout, #auth-logged-in a.auth-btn").forEach(function (button) {
		button.addEventListener("click", function (event) {
			event.preventDefault();
			kijelentkezesInditasa();
		});
	});

	/* =========================
	   INTERAKTÍV MŰSZAKMENÜ
	   AZURE API SZINKRONNAL
	   ========================= */

	let kivalasztottDatum = null;

	// A szerverről betöltött módosítások ideiglenes memóriája.
	let muszakModositasok = {};

	function datumKulcs(ev, honap, nap) {
		return ev + "-" +
			String(honap + 1).padStart(2, "0") + "-" +
			String(nap).padStart(2, "0");
	}

	async function muszakModositasokBetoltese() {

		const requestedProfile = selectedProfile;

		try {

			const response = await apiFetch(apiReadUrl("/api/muszakok"), {
				method: "GET",
				headers: {
					"Accept": "application/json"
				}
			});

			if (!response.ok) {
				throw new Error("HTTP " + response.status);
			}

			const adatok = await response.json();
			if (selectedProfile !== requestedProfile) return;

			muszakModositasok = adatok;

			frissitFizu();
			generalMuszakNaptar();
			frissitFelmondasiVisszaszamlalo();

		} catch (error) {

			if (selectedProfile !== requestedProfile) return;

			console.error(
				"Nem sikerült betölteni a műszakmódosításokat:",
				error
			);

			muszakModositasok = {};

			frissitFizu();
			generalMuszakNaptar();
			frissitFelmondasiVisszaszamlalo();
		}
	}

	function muszakModalMegnyit(ev, honap, nap) {
		kivalasztottDatum = datumKulcs(ev, honap, nap);

		const datum = new Date(ev, honap, nap);
		const jelenlegiTipus = muszakTipus(datum);
		const jelenlegiEniMuszak = selectedProfile === "eni"
			? eniMuszakReszek(jelenlegiTipus)
			: null;
		eniKivalasztottKezdes = jelenlegiEniMuszak
			? jelenlegiEniMuszak.kezdes.slice(0, 2) + ":" + jelenlegiEniMuszak.kezdes.slice(2)
			: "07:30";
		eniKivalasztottBefejezes = jelenlegiEniMuszak
			? jelenlegiEniMuszak.befejezes.slice(0, 2) + ":" + jelenlegiEniMuszak.befejezes.slice(2)
			: "13:30";
		eniKivalasztottHelyszin = jelenlegiEniMuszak ? jelenlegiEniMuszak.helyszin : null;
		const kezdesMezo = document.getElementById("eni-kezdes-select");
		const befejezesMezo = document.getElementById("eni-befejezes-select");
		if (kezdesMezo) kezdesMezo.value = eniKivalasztottKezdes;
		if (befejezesMezo) befejezesMezo.value = eniKivalasztottBefejezes;
		eniValasztasFrissit();

		const jelenlegiRekaMuszak = /^(nyitas|zaras|szombat|vasarnap)_(kalvin|moricz|blaha|budafok)$/.exec(jelenlegiTipus);
		rekaKivalasztottMuszak = jelenlegiRekaMuszak ? jelenlegiRekaMuszak[1] : "";
		rekaKivalasztottHelyszin = jelenlegiRekaMuszak ? jelenlegiRekaMuszak[2] : "";
		const rekaMuszakMezo = document.getElementById("reka-muszak-select");
		const rekaHelyszinMezo = document.getElementById("reka-helyszin-select");
		if (rekaMuszakMezo) rekaMuszakMezo.value = jelenlegiTipus === "szabi" ? "szabi" : rekaKivalasztottMuszak;
		if (rekaHelyszinMezo) rekaHelyszinMezo.value = rekaKivalasztottHelyszin;
		rekaValasztasFrissit();

		document.getElementById("muszak-modal-cim").textContent =
			"Műszak módosítása";

		document.getElementById("muszak-modal-datum").textContent =
			formatDatum(datum);

		frissitSzerkesztesJog();

		const mentesStatusz = document.getElementById("muszak-mentes-statusz");
		if (mentesStatusz) {
			mentesStatusz.className = "mentes-statusz";
			mentesStatusz.textContent = "";
		}

		document.getElementById("muszak-modal-hatter")
			.classList.add("lathato");
	}

	function muszakModalBezar() {
		kivalasztottDatum = null;

		document.getElementById("muszak-modal-hatter")
			.classList.remove("lathato");
	}

	function modalHatterKattintas(event) {
		if (event.target.id === "muszak-modal-hatter") {
			muszakModalBezar();
		}
	}

	
	let eniKivalasztottKezdes = "";
	let eniKivalasztottBefejezes = "";
	let eniKivalasztottHelyszin = null;
	let rekaKivalasztottMuszak = "";
	let rekaKivalasztottHelyszin = "";

	function rekaValasztasFrissit() {
		const allapot = document.getElementById("reka-valasztas-allapot");
		const muszakMezo = document.getElementById("reka-muszak-select");
		const helyszinMezo = document.getElementById("reka-helyszin-select");
		if (muszakMezo) rekaKivalasztottMuszak = muszakMezo.value;
		if (helyszinMezo) rekaKivalasztottHelyszin = helyszinMezo.value;
		if (!allapot) return;
		const angol = window.beoGetLanguage && window.beoGetLanguage() === "en";
		const muszakNevek = {
			nyitas: angol ? "Opening · 08:00–16:00" : "Nyitás · 08:00–16:00",
			zaras: angol ? "Closing · 11:00–19:00" : "Zárás · 11:00–19:00",
			szombat: angol ? "Saturday · 10:00–18:00" : "Szombat · 10:00–18:00",
			vasarnap: angol ? "Sunday · 10:00–18:00" : "Vasárnap · 10:00–18:00",
			szabi: angol ? "Leave" : "Szabadság"
		};
		const helyszinNevek = {
			kalvin: "Kálvin", moricz: "Móricz", blaha: "Blaha", budafok: "Budafok"
		};
		if (rekaKivalasztottMuszak === "szabi") {
			allapot.textContent = angol ? "Leave selected" : "Szabadság kiválasztva";
		} else {
			allapot.textContent = (rekaKivalasztottMuszak && rekaKivalasztottHelyszin)
				? muszakNevek[rekaKivalasztottMuszak] + " · " + helyszinNevek[rekaKivalasztottHelyszin]
				: (angol ? "Select a shift and location." : "Válassz műszakot és helyszínt.");
		}
	}

	function rekaBeosztasMent() {
		if (rekaKivalasztottMuszak === "szabi") {
			muszakBeallit("szabi");
			return;
		}
		if (!rekaKivalasztottMuszak || !rekaKivalasztottHelyszin) {
			const angol = window.beoGetLanguage && window.beoGetLanguage() === "en";
			alert(angol ? "Select a shift and location." : "Válassz műszakot és helyszínt.");
			return;
		}
		if (rekaKivalasztottMuszak === "szombat" || rekaKivalasztottMuszak === "vasarnap") {
			muszakBeallit(rekaKivalasztottMuszak + "_" + rekaKivalasztottHelyszin);
			return;
		}
		muszakBeallit(rekaKivalasztottMuszak + "_" + rekaKivalasztottHelyszin);
	}

	function eniValasztasFrissit() {
		const allapot = document.getElementById("eni-valasztas-allapot");
		const kezdesMezo = document.getElementById("eni-kezdes-select");
		const befejezesMezo = document.getElementById("eni-befejezes-select");
		if (kezdesMezo) eniKivalasztottKezdes = kezdesMezo.value;
		if (befejezesMezo) eniKivalasztottBefejezes = befejezesMezo.value;
		const ervenyesIdo = eniKivalasztottKezdes && eniKivalasztottBefejezes &&
			 eniKivalasztottBefejezes > eniKivalasztottKezdes;
		if (allapot) {
			const angol = window.beoGetLanguage && window.beoGetLanguage() === "en";
			const idosav = ervenyesIdo
				? eniKivalasztottKezdes + "–" + eniKivalasztottBefejezes
				: (angol ? "Select a valid time range" : "Válassz érvényes időpontot");
			const helyszin = eniKivalasztottHelyszin
				? (eniKivalasztottHelyszin === "itis" ? "Itis" : "Tripla")
				: (angol ? "not selected" : "nincs kiválasztva");
			allapot.textContent = (angol ? "Shift: " : "Műszak: ") + idosav +
				(angol ? " · Location: " : " · Helyszín: ") + helyszin;
		}
		document.querySelectorAll("[data-eni-location]").forEach(function (gomb) {
			gomb.classList.toggle("kivalasztott", gomb.dataset.eniLocation === eniKivalasztottHelyszin);
		});
	}

	function eniIdopontValtozott() {
		eniValasztasFrissit();
	}

	function eniHelyszinValaszt(helyszin) {
		eniKivalasztottHelyszin = helyszin;
		eniValasztasFrissit();
	}

	function eniBeosztasMent() {
		if (!eniKivalasztottKezdes || !eniKivalasztottBefejezes ||
			!eniKivalasztottHelyszin || eniKivalasztottBefejezes <= eniKivalasztottKezdes) {
			const angol = window.beoGetLanguage && window.beoGetLanguage() === "en";
			alert(angol
				? "Select valid start and end times, and a location."
				: "Válassz érvényes kezdési és befejezési időpontot, valamint helyszínt.");
			return;
		}
		const kezdes = eniKivalasztottKezdes.replace(":", "");
		const befejezes = eniKivalasztottBefejezes.replace(":", "");
		muszakBeallit("eni_" + kezdes + "_" + befejezes + "_" + eniKivalasztottHelyszin);
	}

	function eniMuszakReszek(tipus) {
		const match = /^eni_(\d{4})_(\d{4})(?:_(itis|tripla))?$/.exec(tipus || "");
		return match ? {
			muszak: "eni_" + match[1] + "_" + match[2],
			kezdes: match[1],
			befejezes: match[2],
			helyszin: match[3] || null
		} : null;
	}

	function eniMuszakCim(tipus) {
		const reszek = eniMuszakReszek(tipus);
		if (!reszek) return null;
		const ido = value => String(Number(value.slice(0, 2))) + ":" + value.slice(2);
		return ido(reszek.kezdes) + "–" + ido(reszek.befejezes);
	}

	async function muszakBeallit(tipus) {

		if (!szerkeszthetoKivalasztottProfil()) {
			alert("A műszakok szerkesztéséhez be kell jelentkezned.");
			return;
		}

		if (!kivalasztottDatum) {
			return;
		}

		const datum = kivalasztottDatum;

		const statusz = document.getElementById("muszak-mentes-statusz");
		if (statusz) {
			statusz.className = "mentes-statusz mentes";
			statusz.textContent = "◌ Mentés folyamatban...";
		}

		try {

			const response = await apiFetch("/api/muszakok", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Accept": "application/json"
				},
				body: JSON.stringify({
					datum: datum,
					tipus: tipus
				})
			});

			if (!response.ok) {

				let hibaSzoveg = "HTTP " + response.status;

				try {
					const hibaAdat = await response.json();

					if (hibaAdat.hiba) {
						hibaSzoveg = hibaAdat.hiba;
					}
				} catch (_) {}

				throw new Error(hibaSzoveg);
			}

			muszakModositasok[datum] = tipus;
			frissitFelmondasiVisszaszamlalo();

			if (statusz) {
				statusz.className = "mentes-statusz siker";
				statusz.textContent = "✓ Sikeresen mentve";
			}

			setTimeout(function () {
				muszakModalBezar();
				frissitFizu();
				generalMuszakNaptar();
			}, selectedProfile === "reka" ? 3000 : 1500);

		} catch (error) {

			if (statusz) {
				statusz.className = "mentes-statusz hiba";
				statusz.textContent = "⊗ Sikertelen mentés";
			}

			console.error(
				"Nem sikerült elmenteni a műszakot:",
				error
			);

			alert(
				"Nem sikerült elmenteni a módosítást az Azure-ba.\n\n" +
				error.message
			);
		}
	}

	async function muszakTorol() {

		if (!szerkeszthetoKivalasztottProfil()) {
			alert("A műszakok szerkesztéséhez be kell jelentkezned.");
			return;
		}

		if (!kivalasztottDatum) {
			return;
		}

		const datum = kivalasztottDatum;

		const statusz = document.getElementById("muszak-mentes-statusz");
		if (statusz) {
			statusz.className = "mentes-statusz mentes";
			statusz.textContent = "◌ Törlés folyamatban...";
		}

		try {

			const response = await apiFetch(
				"/api/muszakok?datum=" +
					encodeURIComponent(datum),
				{
					method: "DELETE",
					headers: {
						"Accept": "application/json"
					}
				}
			);

			if (!response.ok) {

				let hibaSzoveg = "HTTP " + response.status;

				try {
					const hibaAdat = await response.json();

					if (hibaAdat.hiba) {
						hibaSzoveg = hibaAdat.hiba;
					}
				} catch (_) {}

				throw new Error(hibaSzoveg);
			}

			delete muszakModositasok[datum];
			frissitFelmondasiVisszaszamlalo();

			if (statusz) {
				statusz.className = "mentes-statusz siker";
				statusz.textContent = "✓ Sikeresen törölve";
			}

			setTimeout(function () {
				muszakModalBezar();
				frissitFizu();
				generalMuszakNaptar();
			}, 1500);

		} catch (error) {

			if (statusz) {
				statusz.className = "mentes-statusz hiba";
				statusz.textContent = "⊗ Sikertelen törlés";
			}

			console.error(
				"Nem sikerült törölni a műszakmódosítást:",
				error
			);

			alert(
				"Nem sikerült visszaállítani az alapbeosztást.\n\n" +
				error.message
			);
		}
	}


	/* =========================
	   NAPTÁRBEJEGYZÉSEK – AZURE API
	   ========================= */

	let naptarBejegyzesek = {};
	let kivalasztottNaptarDatum = null;

	async function naptarBejegyzesekBetoltese() {

		const requestedProfile = selectedProfile;

		try {

			const response = await apiFetch(apiReadUrl("/api/naptar"), {
				method: "GET",
				headers: {
					"Accept": "application/json"
				}
			});

			if (!response.ok) {
				throw new Error("HTTP " + response.status);
			}

			const adatok = await response.json();
			if (selectedProfile !== requestedProfile) return;

			naptarBejegyzesek = adatok;

			generalMuszakNaptar();

		} catch (error) {

			if (selectedProfile !== requestedProfile) return;

			console.error(
				"Nem sikerült betölteni a naptárbejegyzéseket:",
				error
			);

			naptarBejegyzesek = {};
			generalMuszakNaptar();
		}
	}

	function naptarModalMegnyitKivalasztottNapra() {

		if (!kivalasztottDatum) {
			return;
		}

		const datum = kivalasztottDatum;

		muszakModalBezar();

		naptarModalMegnyit(datum);
	}

	function naptarModalMegnyit(datum) {

		kivalasztottNaptarDatum = datum;

		const [ev, honap, nap] =
			datum.split("-").map(Number);

		const jsDatum =
			new Date(ev, honap - 1, nap);

		document.getElementById("naptar-modal-datum")
			.textContent = formatDatum(jsDatum);

		const adat =
			naptarBejegyzesek[datum] || {
				cim: "",
				megjegyzes: "",
				ido: ""
			};

		document.getElementById("naptar-cim-input").value =
			adat.cim || "";

		document.getElementById("naptar-ido-input").value =
			adat.ido || "";

		document.getElementById("naptar-megjegyzes-input").value =
			adat.megjegyzes || "";

		document.getElementById("naptar-torles-gomb").hidden =
			!naptarBejegyzesek[datum];

		document.getElementById("naptar-modal-hatter")
			.classList.add("lathato");

		setTimeout(function() {
			document.getElementById("naptar-cim-input").focus();
		}, 50);
	}

	function naptarModalBezar() {

		kivalasztottNaptarDatum = null;

		document.getElementById("naptar-modal-hatter")
			.classList.remove("lathato");
	}

	function naptarModalHatterKattintas(event) {

		if (event.target.id === "naptar-modal-hatter") {
			naptarModalBezar();
		}
	}

	async function naptarBejegyzesMent() {

		if (!szerkeszthetoKivalasztottProfil()) {
			alert("A naptár szerkesztéséhez be kell jelentkezned.");
			return;
		}

		if (!kivalasztottNaptarDatum) {
			return;
		}

		const datum = kivalasztottNaptarDatum;

		const cim =
			document.getElementById("naptar-cim-input")
				.value.trim();

		const ido =
			document.getElementById("naptar-ido-input")
				.value;

		const megjegyzes =
			document.getElementById("naptar-megjegyzes-input")
				.value.trim();

		if (!cim) {
			alert("Adj meg egy címet a bejegyzéshez.");
			return;
		}

		try {

			const response = await apiFetch("/api/naptar", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Accept": "application/json"
				},
				body: JSON.stringify({
					datum: datum,
					cim: cim,
					ido: ido,
					megjegyzes: megjegyzes
				})
			});

			if (!response.ok) {

				let hibaSzoveg = "HTTP " + response.status;

				try {
					const hibaAdat = await response.json();

					if (hibaAdat.hiba) {
						hibaSzoveg = hibaAdat.hiba;
					}
				} catch (_) {}

				throw new Error(hibaSzoveg);
			}

			naptarBejegyzesek[datum] = {
				cim: cim,
				ido: ido,
				megjegyzes: megjegyzes
			};

			naptarModalBezar();
			generalMuszakNaptar();

		} catch (error) {

			console.error(
				"Nem sikerült elmenteni a naptárbejegyzést:",
				error
			);

			alert(
				"Nem sikerült elmenteni a naptárbejegyzést az Azure-ba.\n\n" +
				error.message
			);
		}
	}

	async function naptarBejegyzesTorol() {

		if (!szerkeszthetoKivalasztottProfil()) {
			alert("A naptár szerkesztéséhez be kell jelentkezned.");
			return;
		}

		if (!kivalasztottNaptarDatum) {
			return;
		}

		const datum = kivalasztottNaptarDatum;

		try {

			const response = await apiFetch(
				"/api/naptar?datum=" +
					encodeURIComponent(datum),
				{
					method: "DELETE",
					headers: {
						"Accept": "application/json"
					}
				}
			);

			if (!response.ok) {

				let hibaSzoveg = "HTTP " + response.status;

				try {
					const hibaAdat = await response.json();

					if (hibaAdat.hiba) {
						hibaSzoveg = hibaAdat.hiba;
					}
				} catch (_) {}

				throw new Error(hibaSzoveg);
			}

			delete naptarBejegyzesek[datum];

			naptarModalBezar();
			generalMuszakNaptar();

		} catch (error) {

			console.error(
				"Nem sikerült törölni a naptárbejegyzést:",
				error
			);

			alert(
				"Nem sikerült törölni a naptárbejegyzést.\n\n" +
				error.message
			);
		}
	}





	/* =========================
	   IDEIGLENES BÉR-RÉSZLETEZŐ
	   ========================= */

	function frissitBerDebug() {

		if (selectedProfile !== "tamas") return;
		const debugDoboz =
			document.getElementById("ber-debug-tartalom");

		if (!debugDoboz) {
			return;
		}

		// Most célzottan a 2026. októberi bérpapírt ellenőrizzük.
		const ev = 2026;
		const honap = 9; // 0 = január, 8 = szeptember

		const honapVege =
			new Date(
				ev,
				honap + 1,
				0,
				23, 59, 59, 999
			);

		const havi =
			haviBerOsszesites(
				ev,
				honap,
				honapVege
			);

		const d = havi.debug;

		debugDoboz.innerHTML = `

			<strong>2026. október</strong><br><br>

			🌞 Nappalos műszakok:
			<strong>${d.nappalDb} db</strong><br>

			🌙 Éjszakás műszakok:
			<strong>${d.ejszakaDb} db</strong><br>

			🅂 Fizetett szabadság:
			<strong>${havi.szabiNapok} nap</strong><br>

			TSZ:
			<strong>${havi.tszNapok} nap</strong><br><br>

			⚡ 150%-os túlóra:
			<strong>${d.tulora150Db} db</strong>
			(${formatFt(d.tulora150Brutto)})<br>

			⚡ P-túlóra 200%:
			<strong>${d.tulora200Db} db</strong>
			(${formatFt(d.tulora200Brutto)})<br><br>

			🌇 20%-os pótlék:
			<strong>${Math.round(d.potlek20Ora * 10) / 10} óra</strong>
			=
			<strong>${formatFt(d.potlek20Brutto)}</strong><br>

			🌙 50%-os pótlék:
			<strong>${Math.round(d.potlek50Ora * 10) / 10} óra</strong>
			=
			<strong>${formatFt(d.potlek50Brutto)}</strong><br><br>

			🎉 Munkaszüneti napi pótlék:
			<strong>${Math.round(d.munkaszunetiOra * 10) / 10} óra</strong>
			=
			<strong>${formatFt(d.munkaszunetiBrutto)}</strong><br><br>

			Havi korrigált alap:
			<strong>${formatFt(d.haviAlapKorrigalt)}</strong><br>

			Bankszámla-hozzájárulás:
			<strong>${formatFt(d.bank)}</strong><br><br>

			<strong>Összes bruttó:
			${formatFt(havi.brutto)}</strong><br>

			<strong>Számolt nettó:
			${formatFt(havi.netto)}</strong>
		`;
	}


	/* =========================
	   FIZETÉSELŐZMÉNYEK – AZURE API
	   ========================= */

	let fizetesElozmenyek = {};

	function honapKulcs(ev, honap) {
		return ev + "-" + String(honap + 1).padStart(2, "0");
	}

	function honapMegjelenites(kulcs) {
    const [ev, honap] = kulcs.split("-").map(Number);

    const datum = new Date(ev, honap, 1);

    const honapNyelv = window.beoGetLanguage && window.beoGetLanguage() === "en" ? "en-GB" : "hu-HU";
    const honapNev =
        new Intl.DateTimeFormat(honapNyelv, {
            month: "long"
        }).format(datum);

    return datum.getFullYear() + ". " + honapNev;
}

	function fizetesElozmenyekKattintasTiltas(event) {
		const doboz = document.getElementById("fizetes-elozmenyek");

		if (!bejelentkezve && doboz) {
			event.preventDefault();
			doboz.removeAttribute("open");
		}
	}

	function fizetesElozmenyekMegjelenitese() {

		const doboz =
			document.getElementById("fizetes-elozmenyek");

		const lista =
			document.getElementById("fizetes-elozmenyek-lista");

		if (!doboz || !lista) {
			return;
		}

		const summary =
			document.getElementById("fizetes-elozmenyek-summary");

		if (!bejelentkezve) {
			doboz.style.display = "block";
			doboz.classList.add("zarolt");
			doboz.removeAttribute("open");

			if (summary) {
				summary.textContent = "🔒 Korábbi fizetések";
				summary.title = bejelentkezve
					? "A saját adataid megtekintéséhez jelentkezz be."
					: "A megnyitáshoz jelentkezz be.";
			}

			return;
		}

		doboz.style.display = "block";
		doboz.classList.remove("zarolt");

		if (summary) {
			summary.textContent = "📊 Korábbi fizetések";
			summary.title = "";
		}

		const kulcsok =
			Object.keys(fizetesElozmenyek)
				.sort()
				.reverse();

		if (kulcsok.length === 0) {
			lista.innerHTML =
				'<div class="fizetes-elozmenyek-ures">Még nincs elmentett hónap.</div>';
			return;
		}

		lista.innerHTML =
			kulcsok.map(function (kulcs) {

				const adat = fizetesElozmenyek[kulcs];

				const netto =
					Number(adat.kalkulaltNetto || 0);

				const orak =
					Number(adat.ledolgozottOra || 0);

				return `
					<div class="fizetes-elozmeny-sor">
						<div class="fizetes-elozmeny-honap">
							${honapMegjelenites(kulcs)}
						</div>
						<div class="fizetes-elozmeny-adat">
							Kalkulált nettó: <strong>${formatFt(netto)}</strong>
							· ${Math.round(orak * 10) / 10} ledolgozott óra
						</div>
					</div>
				`;
			}).join("");
	}

	async function fizetesElozmenyekBetoltese() {

		const requestedProfile = selectedProfile;

		if (selectedProfile !== "tamas" || !bejelentkezve || !selectedProfile || selectedProfile !== currentProfile) {
			fizetesElozmenyek = {};
			fizetesElozmenyekMegjelenitese();
			return;
		}

		try {

			const response = await apiFetch(apiReadUrl("/api/fizetesek"), {
				method: "GET",
				headers: {
					"Accept": "application/json"
				}
			});

			if (!response.ok) {
				throw new Error("HTTP " + response.status);
			}

			const adatok = await response.json();
			if (selectedProfile !== requestedProfile) return;

			fizetesElozmenyek = adatok;
			fizetesElozmenyekMegjelenitese();

		} catch (error) {

			if (selectedProfile !== requestedProfile) return;

			console.error(
				"Nem sikerült betölteni a fizetéselőzményeket:",
				error
			);

			fizetesElozmenyek = {};
			fizetesElozmenyekMegjelenitese();
		}
	}

	async function elozoHonapAutomatikusMentese() {

		if (!isOwner || selectedProfile !== "tamas") {
			return;
		}

		const most = new Date();

		const elozoHonap =
			new Date(
				most.getFullYear(),
				most.getMonth() - 1,
				1
			);

		const ev = elozoHonap.getFullYear();
		const honap = elozoHonap.getMonth();
		const kulcs = honapKulcs(ev, honap);

		// Ha már egyszer elmentettük, nem írjuk felül.
		if (fizetesElozmenyek[kulcs]) {
			return;
		}

		const honapVege =
			new Date(
				ev,
				honap + 1,
				0,
				23, 59, 59, 999
			);

		const havi =
			haviBerOsszesites(
				ev,
				honap,
				honapVege
			);

		const mentendo = {
			honap: kulcs,
			kalkulaltNetto: Math.round(havi.netto),
			ledolgozottOra:
				Math.round(havi.orak * 10) / 10
		};

		try {

			const response = await apiFetch("/api/fizetesek", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Accept": "application/json"
				},
				body: JSON.stringify(mentendo)
			});

			if (!response.ok) {

				let hibaSzoveg = "HTTP " + response.status;

				try {
					const hibaAdat = await response.json();

					if (hibaAdat.hiba) {
						hibaSzoveg = hibaAdat.hiba;
					}
				} catch (_) {}

				throw new Error(hibaSzoveg);
			}

			const valasz = await response.json();

			fizetesElozmenyek[kulcs] =
				valasz.adat || {
					kalkulaltNetto: mentendo.kalkulaltNetto,
					ledolgozottOra: mentendo.ledolgozottOra
				};

			fizetesElozmenyekMegjelenitese();

		} catch (error) {

			console.error(
				"Nem sikerült automatikusan elmenteni az előző havi fizetést:",
				error
			);
		}
	}


	/* =========================
	   INDÍTÁS
	   ========================= */

	async function inditas() {

		frissitFizu();
		generalMuszakNaptar();
		frissitPrivacyGomb();

		// Először az Entra redirect és a backend oldali profil-hozzárendelés.
		const authenticated = await authAllapotBetoltese();

		if (authenticated) {
			// Üzleti API-k csak ellenőrzött access tokennel indulhatnak.
			await Promise.all([
				muszakModositasokBetoltese(),
				naptarBejegyzesekBetoltese()
			]);
			frissitBerDebug();
			await fizetesElozmenyekBetoltese();
			await elozoHonapAutomatikusMentese();
		} else {
			muszakModositasok = {};
			naptarBejegyzesek = {};
			fizetesElozmenyek = {};
			fizetesElozmenyekMegjelenitese();
		}

		frissitFizu();
		generalMuszakNaptar();
	}

    // Asztali nézetben a kártyák rögtön mutassák a tartalmukat.
    // Mobilon továbbra is lenyithatók maradnak.
    const desktopMedia = window.matchMedia("(min-width: 1100px)");
    function desktopReszletekFrissitese(e) {
        document.querySelectorAll(".jelmagyarazat, .fizetes-elozmenyek").forEach(function (el) {
            if (e.matches && (isOwner || !el.classList.contains("fizetes-elozmenyek"))) {
                el.open = true;
            } else {
                el.open = false;
            }
        });
    }
    desktopMedia.addEventListener("change", desktopReszletekFrissitese);
    desktopReszletekFrissitese(desktopMedia);

    inditas();

	document.addEventListener("keydown", function(event) {
		if (event.key === "Escape") {
			muszakModalBezar();
			naptarModalBezar();
		}
	});

	setInterval(
		frissitFizu,
		1000
	);

	// Aktív használat közben 5 percenként frissítjük a szerveroldali inaktivitási időt.
	let lastSessionActivity = Date.now();
	["pointerdown", "keydown", "touchstart", "scroll"].forEach(type => {
		document.addEventListener(type, () => { lastSessionActivity = Date.now(); }, { passive: true });
	});
	setInterval(async () => {
		if (!bejelentkezve || document.visibilityState !== "visible" || Date.now() - lastSessionActivity > 10 * 60 * 1000) return;
		try {
			const response = await window.fetch("/api/session-check", { credentials: "same-origin", headers: { "Accept": "application/json" } });
			if (response.status === 401) {
				bejelentkezve = false;
				isOwner = false;
				currentProfile = null;
				selectedProfile = null;
				currentAccount = null;
				frissitAuthFelulet();
			}
		} catch (error) {
			console.warn("A munkamenet aktivitásfrissítése nem sikerült:", error);
		}
	}, 5 * 60 * 1000);

	// Napváltáskor automatikusan frissüljön a visszaszámláló.
	setInterval(frissitFelmondasiVisszaszamlalo, 60000);
