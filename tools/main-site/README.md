# Joseph Voyages, the main site

Static Hebrew site (RTL) in the design language of the Disneyland Paris page: home, 13 destinations, 67 hotels, guides, about, contact, privacy and accessibility. Every destination and hotel page has the two step quote form.

## Editing content
All text lives in `build/data.js` (destinations, hotels, guides, FAQ, seasons). After a change run:

    node build/build.js

It rewrites the pages, `sitemap.xml`, `robots.txt` and `api/_lib/catalog.js`. Set `SITE=https://your-domain` to change the address used in links for search engines and sharing.

House style: no hyphens or dashes in visible text.

## Leads
`api/lead.js` posts each request to Discord. In Vercel, set the environment variable `DISCORD_WEBHOOK_URL` (never put it in the code). Without it, the form opens a ready WhatsApp message to 050 9292 544 instead.

## Photos
Destination photos are free licence photos from Unsplash, not photos of the hotels themselves. The Disneyland photos are the agency's own.
