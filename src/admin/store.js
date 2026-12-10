/* Where the admin page reads and writes content.

   local   - `npm run dev` on your own computer: files are written straight to this folder.
   github  - the published site: changes are committed to the GitHub repository with your
             access key, and the deploy workflow rebuilds the site.

   The key is never part of the site's code. It is typed in at login and held in memory
   only while the admin page is open. */

export const CONTENT_PATH = "src/content.json";
export const toJson = (data) => JSON.stringify(data, null, 2) + "\n";

/* ---------- local (dev server) ---------- */
export async function localAvailable() {
  try {
    const r = await fetch("/__admin/ping", { headers: { "x-admin": "1" } });
    return r.ok && (await r.json()).ok === true;
  } catch { return false; }
}
export async function localLoad() {
  const r = await fetch("/__admin/content", { headers: { "x-admin": "1" } });
  if (!r.ok) throw new Error("Could not read src/content.json");
  return { data: await r.json(), head: null };
}
export async function localSave(data, files) {
  const r = await fetch("/__admin/save", {
    method: "POST",
    headers: { "content-type": "application/json", "x-admin": "1" },
    body: JSON.stringify({ content: toJson(data), files }),
  });
  if (!r.ok) throw new Error((await r.text()) || "Saving failed");
}

/* ---------- GitHub ---------- */
async function gh(cfg, path, { method = "GET", body, raw } = {}) {
  let r;
  try {
    r = await fetch(`https://api.github.com/repos/${cfg.repo}${path}`, {
      method,
      headers: {
        Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
        Authorization: `Bearer ${cfg.key}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new Error("Could not reach GitHub. Check your internet connection."); }
  if (!r.ok) {
    const write = method !== "GET";
    const msg =
      r.status === 401 ? "That key was not accepted. It may be mistyped, expired or revoked." :
      r.status === 403 ? (write ? "This key can read the repository but is not allowed to change it. It needs the Contents: Read and write permission." : "GitHub refused the request (the key may lack access, or too many requests were made).") :
      r.status === 404 ? (write ? "This key is not allowed to change the repository. It needs the Contents: Read and write permission." : `Not found: check the repository name and branch, and that the key has access to it.`) :
      r.status === 422 || r.status === 409 ? "The repository changed while you were editing. Reload the page and apply your changes again." :
      `GitHub returned an error (${r.status}).`;
    const e = new Error(msg); e.status = r.status; throw e;
  }
  return raw ? r.text() : r.json();
}

export async function githubLoad(cfg) {
  const ref = await gh(cfg, `/git/ref/heads/${encodeURIComponent(cfg.branch)}`);
  const text = await gh(cfg, `/contents/${CONTENT_PATH}?ref=${ref.object.sha}`, { raw: true });
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(`${CONTENT_PATH} in the repository is not valid JSON.`); }
  return { data, head: ref.object.sha };
}

/* One commit containing content.json and every new file, so the site rebuilds once. */
export async function githubSave(cfg, data, files, loadedHead, message) {
  const ref = await gh(cfg, `/git/ref/heads/${encodeURIComponent(cfg.branch)}`);
  const head = ref.object.sha;
  if (loadedHead && head !== loadedHead) {
    const e = new Error("The repository changed since you opened this page (another edit or commit). Reload to get the latest version, then apply your changes again.");
    e.stale = true; throw e;
  }
  const commit = await gh(cfg, `/git/commits/${head}`);
  const tree = [{ path: CONTENT_PATH, mode: "100644", type: "blob", content: toJson(data) }];
  for (const f of files) {
    const blob = await gh(cfg, "/git/blobs", { method: "POST", body: { content: f.b64, encoding: "base64" } });
    tree.push({ path: `public/${f.path}`, mode: "100644", type: "blob", sha: blob.sha });
  }
  const newTree = await gh(cfg, "/git/trees", { method: "POST", body: { base_tree: commit.tree.sha, tree } });
  const newCommit = await gh(cfg, "/git/commits", { method: "POST", body: { message, tree: newTree.sha, parents: [head] } });
  await gh(cfg, `/git/refs/heads/${encodeURIComponent(cfg.branch)}`, { method: "PATCH", body: { sha: newCommit.sha } });
  return newCommit.sha;
}

/* On <owner>.github.io/<repo>/ the repository can be read from the address. */
export function guessRepo() {
  const m = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  if (!m) return "";
  const first = location.pathname.split("/").filter(Boolean)[0];
  return first && !first.endsWith(".html") ? `${m[1]}/${first}` : `${m[1]}/${m[1]}.github.io`;
}
