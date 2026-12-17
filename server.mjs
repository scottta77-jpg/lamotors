import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".framercms": "application/octet-stream",
};

const IMMUTABLE_PREFIXES = [
  "/images/",
  "/assets/",
  "/fonts/",
  "/third-party-assets/",
];

const LEGACY_REDIRECTS = {
  "/about-us": "/about",
  "/about-us/": "/about",
  "/what-we-do": "/services",
  "/what-we-do/": "/services",
  "/testimonials": "/#reviews",
  "/testimonials/": "/#reviews",
  "/contact-us": "/contact",
  "/contact-us/": "/contact",
};

function resolveFile(urlPathname) {
  const decoded = decodeURIComponent(urlPathname);
  const safeRel = path.posix.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, "");

  if (safeRel === "/" || safeRel === "") {
    return { filePath: path.join(PUBLIC_DIR, "index.html"), status: 200 };
  }

  // Exact file match
  const exactPath = path.join(PUBLIC_DIR, safeRel);
  if (
    exactPath.startsWith(PUBLIC_DIR) &&
    fs.existsSync(exactPath) &&
    fs.statSync(exactPath).isFile()
  ) {
    return {
      filePath: exactPath,
      status: safeRel === "/404" || safeRel === "/404.html" ? 404 : 200,
    };
  }

  // Clean URL match: /route -> public/route.html
  const cleanRel = safeRel.endsWith("/") ? safeRel.slice(0, -1) : safeRel;
  const htmlCandidate = path.join(PUBLIC_DIR, `${cleanRel}.html`);
  if (
    htmlCandidate.startsWith(PUBLIC_DIR) &&
    fs.existsSync(htmlCandidate) &&
    fs.statSync(htmlCandidate).isFile()
  ) {
    return {
      filePath: htmlCandidate,
      status: cleanRel === "/404" ? 404 : 200,
    };
  }

  return { filePath: path.join(PUBLIC_DIR, "404.html"), status: 404 };
}

const server = http.createServer((req, res) => {
  const method = req.method || "GET";
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const redirectTarget = LEGACY_REDIRECTS[parsedUrl.pathname];
  if (redirectTarget) {
    res.writeHead(301, {
      Location: redirectTarget,
      "Cache-Control": "public, max-age=3600",
    });
    res.end();
    return;
  }

  const { filePath, status } = resolveFile(parsedUrl.pathname);

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const isImmutable = IMMUTABLE_PREFIXES.some((p) => parsedUrl.pathname.startsWith(p));

  const headers = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": isImmutable
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  };

  const rangeHeader = req.headers.range;
  if (status === 200 && rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = Number(startStr);
    const end = endStr ? Number(endStr) : stat.size - 1;
    if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end && end < stat.size) {
      headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
      headers["Content-Length"] = end - start + 1;
      res.writeHead(206, headers);
      if (method === "HEAD") {
        res.end();
      } else {
        fs.createReadStream(filePath, { start, end }).pipe(res);
      }
      return;
    }
  }

  if (ext === ".html") {
    const proto = String(req.headers["x-forwarded-proto"] || "http")
      .split(",")[0]
      .trim();
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || `localhost:${PORT}`)
      .split(",")[0]
      .trim();
    const origin = `${proto}://${host}`;
    const html = fs
      .readFileSync(filePath, "utf8")
      .replaceAll('content="/assets/og-preview.png"', `content="${origin}/assets/og-preview.png"`)
      .replace(
        /<meta property="og:url" content="https:\/\/www\.la-motors\.co\.uk([^"]*)">/g,
        `<meta property="og:url" content="${origin}$1">`
      );
    const buf = Buffer.from(html, "utf8");
    headers["Content-Length"] = buf.length;
    res.writeHead(status, headers);
    if (method === "HEAD") {
      res.end();
    } else {
      res.end(buf);
    }
    return;
  }

  headers["Content-Length"] = stat.size;
  res.writeHead(status, headers);
  if (method === "HEAD") {
    res.end();
  } else {
    fs.createReadStream(filePath).pipe(res);
  }
});

server.listen(PORT, () => {
  console.log(`L A Motors Ltd running at http://localhost:${PORT}`);
});

