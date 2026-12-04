# FAVELA INDUSTRIES – FILM FINDER

Intelligente Folien- und RAL-Suche sowie herstellerübergreifender Farbvergleich für Fahrzeugfolierer.

## Architektur & Datenschutzprinzip

- **Keine Produktdatenbank & Keine Datenspeicherung:** Alle Suchanfragen, RAL-Abgleiche und Vergleichslisten (bis zu 4 Folien) werden ausschließlich flüchtig im Arbeitsspeicher gehalten. Beim Neuladen der Seite werden sämtliche temporären Daten gelöscht.
- **Keine Uploads & Keine Downloads:** Keine Dateiablage, kein CSV-/Excel-/PDF-Export. Technische Datenblätter werden direkt zur Originalquelle verlinkt.
- **Echte Live-Recherche:** Kombiniert direkte, `robots.txt`-konforme Abfragen auf den 4 Shop-Quellen (`sign-wrap.de`, `folienlager.com`, `groener-schulze.com`, `foliencenter24.com`) sowie dem offiziellen KPMF-Produktkatalog (`https://www.kpmf.com/products/`) mit Google Search Grounding über das serverseitige `@google/genai` SDK (`gemini-4-hydrogen`).

## Berücksichtigte Hersteller & Marken

ORACAL (Produktmarke von ORAFOL), ORAFOL, HEXIS, Avery Dennison, KKvinyl, 3M, Arlon, KPMF, Brawix, STEK, APA JP Wrap, ImagePerfect, TeckWrap, Bruxafol, TwentyWraps, Mactac und PWF.

Neue Hersteller lassen sich zentral in `src/shared/manufacturers.ts` ergänzen.

## Benötigte API-Konfiguration

Die externe Web-Suchschnittstelle (Google Search Grounding) läuft serverseitig in `server/research.ts` und benötigt die Umgebungsvariable:

```env
GEMINI_API_KEY="DEIN_GEMINI_API_SCHLUESSEL"
```

- Der API-Schlüssel wird ausschließlich auf dem Node.js-Server (`process.env.GEMINI_API_KEY`) verwendet und niemals an den Browser ausgeliefert.
- Je nach genutztem Tarif gelten die offiziellen Google-Gemini-API-Kontingente bzw. Abrechnungskonditionen für Grounding with Google Search.

## Installation & Lokaler Start

1. Abhängigkeiten installieren:
   ```bash
   npm install
   ```
2. Umgebungsvariable `GEMINI_API_KEY` setzen (z. B. in `.env` oder über das Secrets-Panel).
3. Entwicklungsserver (Express + Vite Middleware auf Port 3000) starten:
   ```bash
   npm run dev
   ```

## Produktion & Deployment

1. Frontend-Bundle erzeugen:
   ```bash
   npm run build
   ```
2. Produktionsserver starten (`NODE_ENV=production`):
   ```bash
   NODE_ENV=production npm start
   ```
   Der Server lauscht standardmäßig auf `PORT` (Standard: `3000`) und liefert sowohl die API-Endpunkte (`/api/search`, `/api/ral-search`, `/api/film-match`) als auch das gebaute Frontend aus `dist/` aus.
