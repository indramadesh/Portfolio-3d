import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));
const page = (name) => fileURLToPath(new URL(`./${name}`, import.meta.url));

/* Lets admin.html save straight to this folder while you run `npm run dev`.
   Only exists in the dev server on your own computer; it is not part of the published site. */
function localAdmin() {
  const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
  const ASSET = /^assets\/[a-z0-9][a-z0-9._/-]*$/i;
  return {
    name: "local-admin",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__admin", (req, res) => {
        const send = (code, body, type = "text/plain") => { res.statusCode = code; res.setHeader("content-type", type); res.end(body); };
        const origin = req.headers.origin;
        if ((origin && !LOCAL.test(origin)) || req.headers["x-admin"] !== "1") return send(403, "Not allowed");
        const contentFile = path.join(root, "src", "content.json");
        if (req.method === "GET" && req.url === "/ping") return send(200, '{"ok":true}', "application/json");
        if (req.method === "GET" && req.url === "/content") return send(200, fs.readFileSync(contentFile, "utf8"), "application/json");
        if (req.method === "POST" && req.url === "/save") {
          const chunks = [];
          req.on("data", (c) => chunks.push(c));
          req.on("end", () => {
            try {
              const { content, files = [] } = JSON.parse(Buffer.concat(chunks).toString("utf8"));
              JSON.parse(content);                                   // refuse anything that is not valid JSON
              for (const f of files) {
                if (!ASSET.test(f.path) || f.path.includes("..")) throw new Error(`File path not allowed: ${f.path}`);
              }
              for (const f of files) {
                const target = path.join(root, "public", f.path);
                fs.mkdirSync(path.dirname(target), { recursive: true });
                fs.writeFileSync(target, Buffer.from(f.b64, "base64"));
              }
              fs.writeFileSync(contentFile, content);
              send(200, '{"ok":true}', "application/json");
            } catch (e) { send(400, String(e.message || e)); }
          });
          return;
        }
        send(404, "Not found");
      });
    },
  };
}

// Three pages: index.html (Track), cinematic.html (Cinematic) and admin.html (content editor).
// base "./" keeps every path relative, so the site works at any URL (e.g. GitHub Pages).
export default defineConfig({
  base: "./",
  plugins: [react(), localAdmin()],
  build: {
    rollupOptions: {
      input: { main: page("index.html"), cinematic: page("cinematic.html"), admin: page("admin.html") },
    },
  },
});
