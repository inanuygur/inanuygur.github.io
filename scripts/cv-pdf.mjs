import { preview } from 'astro';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { copyFile } from 'node:fs/promises';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = 4329;
const targets = [
  { path: '/cv/print/', out: 'public/bahrem-inan-uygur-cv-en.pdf' },
  { path: '/tr/cv/print/', out: 'public/bahrem-inan-uygur-cv-tr.pdf' },
];

const server = await preview({ root, server: { port }, logLevel: 'error' });
const browser = await chromium.launch({ channel: process.env.CV_PDF_CHANNEL ?? 'chrome' });

try {
  const page = await browser.newPage();
  for (const { path, out } of targets) {
    await page.goto(`http://localhost:${port}${path}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: `${root}${out}`, format: 'A4', preferCSSPageSize: true, printBackground: true });
    console.log(`wrote ${out}`);
  }
} finally {
  await browser.close();
  await server.stop();
}

await copyFile(`${root}${targets[0].out}`, `${root}files/uygur-resume.pdf`);
console.log('synced files/uygur-resume.pdf');
