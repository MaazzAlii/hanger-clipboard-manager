import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.SETUP_UI_PORT || 4319);
const DETECT_SCRIPT = path.join(__dirname, "detect-env.ps1");
const INSTALL_SCRIPT = path.join(__dirname, "install-deps.ps1");
const LOGS_DIR = path.join(__dirname, "logs");
const HTML_FILE = path.join(__dirname, "setup-ui.html");

function runPowershell(scriptPath, args = []) {
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scriptPath, ...args],
      { windowsHide: true, maxBuffer: 1024 * 1024 * 4 },
      (error, stdout, stderr) => {
        resolve({
          ok: !error,
          code: error ? error.code ?? 1 : 0,
          stdout: (stdout || "").trim(),
          stderr: (stderr || "").trim(),
        });
      }
    );
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 64 * 1024) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (req.method === "GET" && url.pathname === "/") {
    const html = fs.readFileSync(HTML_FILE, "utf8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/env") {
    const result = await runPowershell(DETECT_SCRIPT);
    if (!result.ok && !result.stdout) {
      sendJson(res, 500, { error: result.stderr || "Environment detection failed" });
      return;
    }
    try {
      const parsed = JSON.parse(result.stdout);
      sendJson(res, 200, parsed);
    } catch {
      sendJson(res, 500, { error: "Failed to parse detect-env.ps1 output", raw: result.stdout });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/install") {
    try {
      const body = await readBody(req);
      if (body.approved !== true) {
        sendJson(res, 400, { error: "Explicit user approval is required before installing dependencies." });
        return;
      }
      const allowed = new Set(["rust", "msvc", "webview2", "all"]);
      const requested = Array.isArray(body.components) ? body.components : ["all"];
      const valid = requested.filter((c) => allowed.has(c));
      if (valid.length === 0) {
        sendJson(res, 400, { error: "No valid components specified." });
        return;
      }

      const results = [];
      for (const comp of valid) {
        const r = await runPowershell(INSTALL_SCRIPT, ["-Component", comp, "-Approve"]);
        results.push({ component: comp, ...r });
      }
      sendJson(res, 200, { results });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/logs") {
    if (!fs.existsSync(LOGS_DIR)) {
      sendJson(res, 200, { files: [] });
      return;
    }
    const files = fs
      .readdirSync(LOGS_DIR)
      .filter((f) => f.endsWith(".log"))
      .sort()
      .reverse()
      .slice(0, 10)
      .map((name) => ({
        name,
        content: fs.readFileSync(path.join(LOGS_DIR, name), "utf8"),
      }));
    sendJson(res, 200, { files });
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`HangerClipboard Dev Setup UI running at http://127.0.0.1:${PORT}`);
});
