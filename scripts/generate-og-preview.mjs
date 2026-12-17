import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const TEMPLATE_PATH = path.join(__dirname, "og-collage.html");
const OUTPUT_PATH = path.join(ROOT_DIR, "public", "assets", "og-preview.png");

function loadPuppeteer() {
  const req = createRequire(import.meta.url);
  const candidates = [
    "puppeteer",
    "/Users/boyka777/.npm/_npx/d8f5150eb0bc611a/node_modules/puppeteer",
  ];
  for (const id of candidates) {
    try {
      return req(id);
    } catch {
      // try next candidate
    }
  }
  throw new Error("Puppeteer module not found. Install puppeteer or set NODE_PATH.");
}

async function generateOgPreview() {
  const puppeteer = loadPuppeteer();
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  const browser = await puppeteer.launch({
    headless: "shell",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--allow-file-access-from-files",
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({
      width: 1200,
      height: 630,
      deviceScaleFactor: 1,
    });

    const templateUrl = pathToFileURL(TEMPLATE_PATH).href;
    await page.goto(templateUrl, { waitUntil: "networkidle0", timeout: 30000 });

    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll("img"));
      if (imgs.length !== 5) {
        throw new Error(`Expected 5 collage images, found ${imgs.length}`);
      }
      await Promise.all(
        imgs.map(async (img, idx) => {
          if (!img.complete) {
            await new Promise((resolve, reject) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener(
                "error",
                () => reject(new Error(`Failed to load image #${idx + 1}: ${img.src}`)),
                { once: true }
              );
            });
          }
          if (img.naturalWidth === 0) {
            throw new Error(`Image #${idx + 1} decoded with naturalWidth 0: ${img.src}`);
          }
          if (typeof img.decode === "function") {
            await img.decode();
          }
        })
      );
    });

    await page.screenshot({
      path: OUTPUT_PATH,
      type: "png",
      clip: { x: 0, y: 0, width: 1200, height: 630 },
    });

    const stat = fs.statSync(OUTPUT_PATH);
    console.log(`Generated ${OUTPUT_PATH} (${stat.size} bytes)`);
  } finally {
    await browser.close();
  }
}

generateOgPreview().catch((err) => {
  console.error(err);
  process.exit(1);
});

