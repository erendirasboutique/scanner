# Label Scanner

Scan a barcode, search a product, or photograph an ingredient list. The app flags endocrine disruptors and other ingredients of concern.

## Put it online (Vercel)
1. Create an empty GitHub repository and push this folder to it.
2. In Vercel, choose Add New > Project and import the repository. Keep the default settings.
3. Add the environment variable `CONTACT_EMAIL` with an email you check. Open Food Facts asks apps to identify themselves.
4. Deploy, then open the link on your phone.
   - iPhone: Safari > Share > Add to Home Screen
   - Android: Chrome > menu > Add to Home screen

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
