# Portfolio (Christopher Ward)

One static Vercel site. Each piece of work lives in its own folder:

- `/` → index.html, the list of everything
- `/classpass/` → ClassPass search study (Tonight, Vibes, Wheel)
- `/ai-purchasing/` → "Does your product survive the conversation?" research (standalone page, from AI-Purchasing-Portfolio.zip)
- `/reddit-discovery/` → Audience Potential: product concept for Reddit community discovery (synthetic data; replaces the earlier Subtxt research page, 16 Dec 2026)
- `/taste-001/` → When Personalization Makes Predictions Worse: The Taste Project study 001 on PAMELA ratings (statistics only, no images; CC BY 4.0 attribution in footer), 17 Dec 2026
- `/clickhouse/` → ClickHouse agent eval findings page (copy of agent-trust-test.vercel.app, from github.com/CGW/agent-trust-test site/)
- "Products I’ve built" cards link out to the live sites (Skoolgrades, Patente Decoded, Sunograph, Chime In); no copies here.

## Add something new
1. Put the new site in its own folder here, e.g. `skoolgrades/` with its own index.html. Use relative links only (`./`, `../`), never links starting with `/`.
2. In `index.html`, copy one card block (below the "ADD NEW ITEMS HERE" comment) and point it at the folder.
3. Deploy (below).

## Deploy
From this folder in Terminal:

    npx vercel deploy --prod --yes

The first run asks to link a project: pick team cgw-2712's projects and name it `portfolio`. No build step, no env vars. Hosting is free on Vercel Hobby.
