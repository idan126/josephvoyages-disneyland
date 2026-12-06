# Joseph Voyages · Disneyland Paris

Lead page for Disneyland Paris quote requests.

- Site: https://josephvoy-disneyland.vercel.app
- Admin: https://josephvoy-disneyland.vercel.app/admin

Every push to `main` is published by Vercel automatically.

## Settings (Vercel > Project > Settings > Environment Variables)

| Variable | What it does |
| --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Storage for leads and stats (added by connecting Upstash for Redis under Storage) |
| `ADMIN_PASSWORD` | Password for /admin |
| `DISCORD_WEBHOOK_URL` | Every lead is posted to this Discord channel |
| `CALLMEBOT_APIKEY` | Optional: automatic WhatsApp message to the agency for every lead |
| `META_PIXEL_ID`, `META_CAPI_TOKEN` | Optional: Meta Pixel and Conversions API (only after visitor consent) |

Without Discord, storage or CallMeBot, the visitor sends the request from their own WhatsApp to 050 9292 544.
The first letter of the request number marks lead quality: H hot, W warm, C cold.
