# Portfolio (Christopher Ward)

One static Vercel site. Each piece of work lives in its own folder:

- `/` → index.html, the list of everything
- `/classpass/` → ClassPass search study (Tonight, Vibes, Wheel)
- `/ai-purchasing/` → "Does your product survive the conversation?" research (standalone page, from AI-Purchasing-Portfolio.zip)
- `/reddit-discovery/` → Audience Potential: product concept for Reddit community discovery (synthetic data; replaces the earlier Subtxt research page, 16 Dec 2026)
- `/taste/` → The Boundaries of Taste: research page for Sunograph Edge Facets (catalogue findings, research, planned A/B test; Next Song and FirstRank as related explorations). Source copy also in CGW/next-song (branch edge-facets, public/lab.html).
- `/clickhouse/` → ClickHouse agent eval findings page (copy of agent-trust-test.vercel.app, from github.com/CGW/agent-trust-test site/)
- `/patente-decoded/`, `/skoolgrades/`, `/beyond-persuasion/` → case studies (staging branch `case-studies-staging`, 18 Dec 2026; branch previews disabled in vercel.json; noindex until approved). Built by scripts outside the repo; evidence ledger in the shared Drive.
- `/skoolgrades-sync/`, `/chime-in/` → technical case studies of the two Chrome extensions (published 21 Dec 2026). Built by scripts outside the repo.
- `/papers/` → How People Make Meaning: graduate research collection (landing + stock-images, images-and-words, metapictures, commentary). Local branch `papers-staging`, 21 Dec 2026; noindex, NOT pushed (repo is public) until Christopher approves. Built by scripts outside the repo.
- "Products I’ve built" cards link out to the live sites (Skoolgrades, Patente Decoded, Sunograph, Chime In); no copies here.

## Add something new
1. Put the new site in its own folder here, e.g. `skoolgrades/` with its own index.html. Use relative links only (`./`, `../`), never links starting with `/`.
2. In `index.html`, copy one card block (below the "ADD NEW ITEMS HERE" comment) and point it at the folder.
3. Deploy (below).

## Deploy
From this folder in Terminal:

    npx vercel deploy --prod --yes

The first run asks to link a project: pick team cgw-2712's projects and name it `portfolio`. No build step, no env vars. Hosting is free on Vercel Hobby.
