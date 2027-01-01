// Runs the scraper scripts against a fake page. Run with: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const AsyncFunction = (async () => {}).constructor;

// The scripts are bodies that webcmd runs with `page` in scope, so wrap them the same way.
async function scrape(file, cardText) {
  const card = { innerText: cardText };
  const button = { textContent: 'ADD', children: [], closest: () => card };
  const document = { querySelectorAll: () => [button] };
  const page = { goto: async () => {}, waitForTimeout: async () => {}, evaluate: async fn => fn() };
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  return JSON.parse(await new AsyncFunction('page', 'document', source)(page, document))[0];
}

const SCRIPTS = [
  'search.js',
  'zepto_search.js',
  'benchmark_scripts/blinkit_template.js',
  'benchmark_scripts/zepto_template.js',
];

for (const file of SCRIPTS) {
  test(`${file} reads prices of 1,000 and up in full`, async () => {
    const item = await scrape(file, 'Fast Charger\n1 pack\n₹1,299\n₹1,24,999\nADD');
    assert.deepStrictEqual([item.price, item.mrp], ['1299', '124999']);
  });

  test(`${file} keeps paise and plain prices`, async () => {
    const item = await scrape(file, 'Toned Milk\n500 ml\n₹93.15\n₹100\nADD');
    assert.deepStrictEqual([item.price, item.mrp], ['93.15', '100']);
  });

  test(`${file} gives a null mrp when only one price is shown`, async () => {
    const item = await scrape(file, 'Toned Milk\n500 ml\n₹30\nADD');
    assert.deepStrictEqual([item.price, item.mrp], ['30', null]);
  });
}
