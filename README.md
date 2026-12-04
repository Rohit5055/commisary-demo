# Commissary counter · fictional training demo
A staff-operated RFID counter for one browser. Use synthetic cards, references and money. No accounts, credentials, payment services, build tools or external assets are required. Entries are local to one browser profile and project path. Clearing site storage removes them. Use a dedicated training origin if other projects share the same Pages domain.

## Publish on GitHub Pages
1. Extract this ZIP. Create a repository for the demonstration. Upload the **docs folder itself** and README.md to the root of the main branch. Confirm that the repository contains docs/index.html, docs/styles.css, docs/counter.js, docs/ledger.js and docs/sw.js. Commit them. Keep docs/.nojekyll when uploading with Git.
2. In Settings → Pages → Build and deployment, choose **Deploy from a branch**, **main**, **/docs**, then Save. The person enabling Pages needs repository permissions.
3. After deployment finishes, use the Visit site link. Open the project URL ending in a slash. Wait for **Ready for offline use**. Disconnect Wi-Fi, close the tab and reopen the same URL in the same regular browser profile.
4. To publish changes, increment the cache version in docs/sw.js when changing a cached asset and commit the updated files together. Reopen online to receive the update.

## Test locally
With Python 3 installed, run this from the extracted directory:

    python -m http.server 8000 --bind 127.0.0.1 --directory docs

Open http://localhost:8000/ on that computer. Double-clicking the HTML file does not install the offline cache. For a phone, use the HTTPS Pages address on the phone itself for the initial download.

## Five-minute counter test
- Choose **Use sample card**. The first visit shows a zero balance.
- Choose **Deposit**. Credit 1200.00 using receipt TEST-001. Balance becomes ₱1,200; weekly allowance remains ₱1,000.
- Choose **Purchase**, Soap bar, quantity 40. Confirm ₱1,000. The balance becomes ₱200 and weekly allowance becomes ₱0. A further bar must be declined with no new receipt.
- Try a second deposit with TEST-001. It must be declined and leave the balance unchanged.
- Close the account. Assign a second unused test card and try a purchase with its zero balance. It must be declined. Reopen the original card to verify isolation.
- Reopen the original page while offline. Read the balance, add another fictional deposit with a fresh reference, refresh, and verify that it remains in the history.
- With a supported USB keyboard-emulating reader, focus “Unused test card ID”, scan a blank test card and assign it. Then close the account, focus “RFID card ID” and tap the same card. Configure the reader to emit a consistent UID and Enter suffix. A scan only opens an account; staff must confirm a purchase.

## Operating assumptions
Monday 00:00 Asia/Manila starts a new spending week. Balance carries forward. The limit applies per account to gross purchases only. The demo trusts the device clock. Record values in integer centavos. Each confirmed operation reads and writes within a serialized IndexedDB transaction. A separate device/browser has a separate ledger. No synchronization, staff authentication, production backup or protected audit trail is included. See the system design for the managed local SQLite deployment before handling real funds.

To start over, use a fresh regular browser profile dedicated to testing. To repeat the test with existing data, assign a fresh test card and choose new deposit references.
