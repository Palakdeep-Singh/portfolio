// Local preview: node dev.js  ->  http://localhost:3000  (no Vercel login needed)
const http = require("http"), fs = require("fs"), path = require("path");
// load .env.local (kept out of git / deploys) for local testing
try {
  fs.readFileSync(path.join(__dirname, ".env.local"), "utf8").split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  });
} catch {}
const chat = require("./api/chat.js");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".pdf": "application/pdf", ".png": "image/png", ".svg": "image/svg+xml" };

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url === "/api/chat") {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      res.status = (n) => ((res.statusCode = n), res);
      res.json = (o) => (res.setHeader("Content-Type", "application/json"), res.end(JSON.stringify(o)));
      req.body = raw;
      chat(req, res);
    });
    return;
  }
  let rel = url === "/" ? "index.html" : decodeURIComponent(url);
  if (!path.extname(rel) && fs.existsSync(path.join(__dirname, rel + ".html"))) rel += ".html"; // mimic Vercel cleanUrls
  const file = path.join(__dirname, rel);
  if (!file.startsWith(__dirname) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end("Not found"); }
  res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log("Preview running"));
