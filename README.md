# Label Scanner

Scan a barcode, search a product, or photograph an ingredient list. The app flags endocrine disruptors and other ingredients of concern.

## Put it online (Vercel)
1. Create an empty GitHub repository and push this folder to it.
2. In Vercel, choose Add New > Project and import the repository. Keep the default settings.
3. Add the environment variable `CONTACT_EMAIL` with an email you check. Open Food Facts asks apps to identify themselves.
4. Deploy, then open the link on your phone.
   - iPhone: Safari > Share > Add to Home Screen
   - Android: Chrome > menu > Add to Home screen

## Turn on web search
When the product databases have no ingredients, Claude searches the web for them. It stays off until both of these are set in Vercel (Settings > Environment Variables), followed by a redeploy:
- `ANTHROPIC_API_KEY`: create one at https://platform.claude.com. API usage is billed separately from a Claude subscription. Set a monthly spend limit there.
- `ACCESS_CODE`: a long phrase you make up. The app asks for it once per device, so strangers can't spend your credit.

Optional: `ANTHROPIC_MODEL` (default `claude-sonnet-5-6`).
The agent is in `lib/agent.ts`. It drops any list it can't link to a page it actually opened or found.

## Run it on your computer
    npm install
    npm run dev

Open http://localhost:3000. Phone cameras need HTTPS, so test scanning on a phone with the Vercel link.

## Where things are
- `lib/rules.ts`: the watch list and verdict logic. Edit this to add or change ingredients.
- `lib/facts.ts`: reads the product databases
- `components/App.tsx`, `components/Camera.tsx`: screens and scanner
- `npm test`: checks the watch list logic

History is stored in the browser on each device. Photos are read on the device and never uploaded.
Limits set by Open Food Facts: about 15 product lookups and 10 searches a minute.
Product data: Open Food Facts, Open Beauty Facts and Open Products Facts, under the Open Database License.
