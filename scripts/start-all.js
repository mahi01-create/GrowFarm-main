const fs = require("fs");
const http = require("http");
const path = require("path");
const { spawn } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const appDir = path.join(rootDir, "GrowFarm-main");
const clientDir = path.join(appDir, "client");
const buildDir = path.join(clientDir, "build");
const serverDir = path.join(appDir, "server");
const mlDir = path.join(appDir, "ML FAST API");
const uvicornExe = path.join(mlDir, ".venv", "Scripts", "uvicorn.exe");

const useLiveStatic = process.argv.includes("--live") || process.argv.includes("--only-static");
const onlyStatic = process.argv.includes("--only-static");
const children = [];
let staticServer = null;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

function prefixOutput(name, stream, target) {
  stream.on("data", (chunk) => {
    const lines = chunk.toString().split(/\r?\n/);
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`[${name}] ${line}\n`);
      }
    }
  });
}

function launch(name, command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: options.cwd || rootDir,
    env: { ...process.env, ...(options.env || {}) },
    shell: Boolean(options.shell),
  });
  prefixOutput(name, child.stdout, process.stdout);
  prefixOutput(name, child.stderr, process.stderr);
  child.on("exit", (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  children.push(child);
  return child;
}

function startStaticLiveServer(port = 5500) {
  const indexHtml = path.join(buildDir, "index.html");
  if (!fs.existsSync(indexHtml)) {
    console.error(
      `[live] Build folder not found at ${buildDir}. Run "npm run build" first.`
    );
    return;
  }

  staticServer = http.createServer((req, res) => {
    const reqUrl = (req.url || "/").split("?")[0];
    let filePath = path.normalize(path.join(buildDir, reqUrl));

    if (!filePath.startsWith(buildDir)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    if (!fs.existsSync(filePath)) {
      // SPA fallback so React Router routes work on refresh
      filePath = indexHtml;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    fs.createReadStream(filePath).pipe(res);
  });

  staticServer.listen(port, "127.0.0.1", () => {
    console.log(`[live] Static Live Server running at http://127.0.0.1:${port}`);
  });
}

function shutdown() {
  if (staticServer) {
    staticServer.close();
  }
  for (const child of children) {
    if (!child.killed) {
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"]);
      } else {
        child.kill("SIGTERM");
      }
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

if (!onlyStatic) {
  // 1. Express + Socket.IO Backend (8000 / 7000)
  launch("server", "npm", ["--prefix", serverDir, "start"], { shell: true });

  // 2. ML FastAPI Service (8001)
  if (fs.existsSync(uvicornExe)) {
    launch(
      "ml",
      uvicornExe,
      ["main:app", "--app-dir", mlDir, "--host", "0.0.0.0", "--port", "8001"],
      { cwd: mlDir, env: { PYTHONPATH: mlDir } }
    );
  } else {
    console.warn(
      `[ml] Python venv uvicorn not found at ${uvicornExe}. Skipping ML API.`
    );
  }
}

// 3. Frontend: either Live Server static build (5500) or React dev server (3000)
if (useLiveStatic) {
  startStaticLiveServer(5500);
} else {
  launch("client", "npm", ["--prefix", clientDir, "start"], {
    shell: true,
    env: { BROWSER: "none" },
  });
}
