# Screenshot OS

Turn a screenshot into a reminder, expense, wishlist item, place, task or job application. A local browser app for the Rethink the Everyday buildathon.

On GitHub, choose **Code → Download ZIP** and extract the archive. Open **[ScreenshotOS.html](ScreenshotOS.html)** from the extracted folder in a current version of Chrome or Edge. You can copy this single file to another device. It includes the app, generated example artwork, typeface, icons, notices and the English and Hindi OCR models. It works offline without signing in.

![Screenshot OS library](preview.png)

## Try a one-minute walkthrough

1. Open **Echoes Music Festival** and compare its image with the extracted date, venue and time. Use **Download calendar** to generate an ICS file. Opening the file in your calendar imports the reminder.
2. Use **Log expense** on the payment receipt and verify the amount. Open **Saved actions → Expenses** to see the total. **Export CSV** creates a spreadsheet-compatible file.
3. Search for `headphones` and add the product to the wishlist. Star the café and save it. **Open Maps** sends the place to Google Maps only when chosen.
4. For a live test, click **Add screenshots** and select your own images, drag them anywhere into the library, or paste a screenshot with Ctrl + V. Try a clear event poster or an assignment deadline. Open **Extracted text** to check what the local model actually read. Edit the text and choose **Reanalyze text** to refresh the suggested fields.
5. Use **Manage samples** to remove or restore the fictional examples. This leaves personal uploads alone.

## What is automatic

The sample inbox starts with ten pre-filled fictional examples. You can run OCR again on their images from the text tab. Imported PNG, JPG and WebP images up to 12 MB each are processed on this device. A bundled Tesseract neural text recognizer reads English and Hindi. Local rules classify the text and extract likely dates, amounts, names, locations and explicit links. The app detects exact duplicate image files, even after renaming. Re-encoded or cropped copies count as different files.

Search checks the current view. Multiple words can occur separately. Use double quotes around an exact phrase. Select multiple items to archive them or export a CSV. When the selection includes dated events, trips, tasks or job deadlines you can export those dates together as a calendar file.

## Review and storage

- Check dates, OCR text, amounts, currencies and locations before acting. Ambiguous numeric dates are interpreted day first. Times are local. Small fonts, decorative layouts and multilingual images can lead to mistakes. If OCR fails you can enter details manually.
- Calendar reminders start working after importing the downloaded ICS into a calendar that supports alarms. The offline app does not send its own notifications. Saved actions are local lists. Saving a product, place or application never purchases, books or applies for anything.
- Originals, text and edits stay in this browser profile using IndexedDB where available. A shared profile can expose those records. Clearing browser data, using private mode or moving the HTML file may make them unavailable. CSV exports include metadata, not image backups. Use the item's menu to download an original. **Archive** is reversible. **Delete** removes the item and its actions from the app.
- Nothing automatically scans your photo library or other applications. Opening web links and Maps requires connectivity.

## Development

Edit `index.html`, `src/` and `assets/` here. Run `node build.cjs` in this folder to regenerate the inline sample texture and portable HTML. The build uses Node built-ins. A copy of the app's OCR worker and models is bundled under `ocr/`.

Run `node --test --test-concurrency=1 tests/*.test.cjs` with recent Node.js, Playwright and Chrome available. Set `PORTABLE=1` to exercise the single-file build instead of the source page. The browser tests use temporary profiles with offline mode and need browser download support for the calendar test.

The sample photos were created for this app with image generation. See [OCR credits](ocr/NOTICE.md), [Lucide license](assets/lucide-LICENSE.txt) and [DM Sans license](assets/dm-sans-LICENSE.txt).
