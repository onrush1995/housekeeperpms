// Checks the reader against a Clock PMS+ housekeeping report PDF.
// Usage: npm install && npm run test-parser -- path/to/report.pdf
// The report contains guest names: keep it outside the repository (*.pdf is ignored).
const fs = require('fs');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
const { parseClockHK } = require('../src/clock-pms-parser.js');

(async () => {
  const file = process.argv[2];
  if (!file) { console.error('Give the path of a Clock PMS+ housekeeping report PDF.'); process.exit(2); }
  const res = await parseClockHK(pdfjsLib, new Uint8Array(fs.readFileSync(file)));
  const t = res.mine;
  console.log(`Report date: ${res.date}`);
  console.log(`Rooms: ${res.rooms.length}`);
  console.log(`Departures ${t.rooms[0]} (${t.guests[0].join('+')} guests), in hotel ${t.rooms[1]} (${t.guests[1].join('+')}), expected ${t.rooms[2]} (${t.guests[2].join('+')})`);
  if (!res.check.hasFooter) { console.log('No footer totals found to check against.'); process.exit(1); }
  const ok = res.check.rooms && res.check.guests;
  console.log(ok ? 'OK: totals match the report footer.' : `MISMATCH: footer says rooms ${res.totals.rooms}, guests ${JSON.stringify(res.totals.guests)}`);
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
