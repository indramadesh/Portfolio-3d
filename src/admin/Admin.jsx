import { useEffect, useRef, useState } from "react";
import { SECTIONS, clean, problems } from "./schema.js";
import { localAvailable, localLoad, localSave, githubLoad, githubSave, guessRepo, toJson } from "./store.js";

const MAX_FILE = 25 * 1024 * 1024;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isImage = (path) => /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(path || "");
const safeName = (name) => name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "") || "file";
const readB64 = (file) => new Promise((ok, bad) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1] || "");
  r.onerror = () => bad(new Error("Could not read that file."));
  r.readAsDataURL(file);
});

/* ---------- fields ---------- */

/* Text box that edits a list of strings (one per line, or comma separated). */
function ListText({ id, value, onChange, sep, rows }) {
  const join = (v) => (v || []).join(sep === "," ? ", " : "\n");
  const split = (t) => t.split(sep === "," ? "," : "\n").map((x) => x.trim());
  const [textValue, setTextValue] = useState(join(value));
  useEffect(() => {
    const mine = split(textValue).filter(Boolean), theirs = (value || []).filter(Boolean);
    if (!same(mine, theirs)) setTextValue(join(value));
  }, [value]);                                           // eslint-disable-line react-hooks/exhaustive-deps
  return <textarea id={id} rows={rows} value={textValue} onChange={(e) => { setTextValue(e.target.value); onChange(split(e.target.value)); }} />;
}

function FileField({ id, f, value, onChange, dir, ctx }) {
  const input = useRef(null);
  const [err, setErr] = useState("");
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    if (file.size > MAX_FILE) { setErr(`That file is ${(file.size / 1048576).toFixed(0)} MB. The limit is 25 MB; compress it first.`); return; }
    try { onChange(await ctx.addFile(file, dir)); } catch (x) { setErr(x.message); }
  };
  const preview = ctx.previewOf(value);
  return (
    <div className="file">
      {isImage(value) && preview && <img src={preview} alt="" />}
      <div className="file-row">
        <input id={id} type="text" value={value || ""} placeholder="assets/..." onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => input.current.click()}>Upload</button>
        <input ref={input} type="file" accept={f.accept} hidden onChange={pick} />
      </div>
      {ctx.isPending(value) && <small className="note">New file, saved when you press Save.</small>}
      {err && <small className="err" role="alert">{err}</small>}
    </div>
  );
}

function Field({ f, value, onChange, dir, ctx, path }) {
  const id = `${path}-${f.key}`;
  if (f.type === "list") return <ListEditor f={f} value={value} onChange={onChange} dir={dir} ctx={ctx} path={id} nested />;
  if (f.type === "bool") return (
    <label className="check"><input type="checkbox" checked={value !== false} onChange={(e) => onChange(e.target.checked)} /> {f.label}</label>
  );
  return (
    <div className="field">
      <label htmlFor={id}>{f.label}</label>
      {f.type === "long" ? <textarea id={id} rows={3} value={value || ""} onChange={(e) => onChange(e.target.value)} />
        : f.type === "lines" ? <ListText id={id} value={value} onChange={onChange} sep={"\n"} rows={5} />
        : f.type === "csv" ? <ListText id={id} value={value} onChange={onChange} sep="," rows={2} />
        : f.type === "select" ? <select id={id} value={value || f.options[0]} onChange={(e) => onChange(e.target.value)}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
        : f.type === "file" ? <FileField id={id} f={f} value={value} onChange={onChange} dir={dir} ctx={ctx} />
        : <input id={id} type="text" value={value || ""} onChange={(e) => onChange(e.target.value)} />}
      {f.hint && <small>{f.hint}</small>}
    </div>
  );
}

function Fields({ fields, value, onChange, dir, ctx, path }) {
  return fields.map((f) => (
    <Field key={f.key} f={f} value={value?.[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} dir={dir} ctx={ctx} path={path} />
  ));
}

function ListEditor({ f, value, onChange, dir, ctx, path, nested }) {
  const items = Array.isArray(value) ? value : [];
  const [open, setOpen] = useState(-1);
  const set = (i, v) => onChange(items.map((x, k) => (k === i ? v : x)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    if (open === i) setOpen(j); else if (open === j) setOpen(i);
  };
  const remove = (i) => {
    const name = f.title ? f.title(items[i]) : `this ${f.noun}`;
    if (!confirm(`Remove ${f.title ? `"${name}"` : name}?`)) return;
    onChange(items.filter((_, k) => k !== i));
    setOpen(-1);
  };
  const add = () => { onChange([...items, f.blank()]); setOpen(items.length); };
  const tools = (i) => (
    <span className="tools">
      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" title="Move up">↑</button>
      <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down" title="Move down">↓</button>
      <button type="button" className="danger" onClick={() => remove(i)}>Remove</button>
    </span>
  );
  return (
    <div className={nested ? "list nested" : "list"}>
      {nested && <div className="list-title">{f.label} <span>({items.length})</span></div>}
      {items.map((item, i) => {
        const itemDir = f.dir ? f.dir(item) : dir;
        return nested ? (
          <div className="row" key={i}>
            <div className="row-fields"><Fields fields={f.fields} value={item} onChange={(v) => set(i, v)} dir={itemDir} ctx={ctx} path={`${path}-${i}`} /></div>
            {tools(i)}
          </div>
        ) : (
          <div className={open === i ? "item open" : "item"} key={i}>
            <div className="item-head">
              <button type="button" className="item-toggle" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                <span className="num">{String(i + 1).padStart(2, "0")}</span>
                <span className="name">{f.title(item)}</span>
                {f.sub && <span className="sub">{f.sub(item)}</span>}
              </button>
              {tools(i)}
            </div>
            {open === i && <div className="item-body"><Fields fields={f.fields} value={item} onChange={(v) => set(i, v)} dir={itemDir} ctx={ctx} path={`${path}-${i}`} /></div>}
          </div>
        );
      })}
      <button type="button" className="add" onClick={add}>+ Add {f.noun}</button>
    </div>
  );
}

/* ---------- login ---------- */

function Login({ onLogin }) {
  const [repo, setRepo] = useState(localStorage.getItem("admin.repo") || guessRepo());
  const [branch, setBranch] = useState(localStorage.getItem("admin.branch") || "main");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    const cfg = { repo: repo.trim().replace(/^https:\/\/github\.com\//, "").replace(/\/$/, ""), branch: branch.trim() || "main", key: key.trim() };
    if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) { setErr("Write the repository as owner/name, for example indramadesh/portfolio."); return; }
    if (!cfg.key) { setErr("Enter your access key."); return; }
    setBusy(true);
    try {
      const loaded = await githubLoad(cfg);
      localStorage.setItem("admin.repo", cfg.repo);
      localStorage.setItem("admin.branch", cfg.branch);
      onLogin(cfg, loaded);
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>Portfolio admin</h1>
        <p>Sign in with your access key to edit the site.</p>
        <div className="field"><label htmlFor="repo">GitHub repository</label><input id="repo" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="owner/name" autoComplete="off" /></div>
        <div className="field"><label htmlFor="branch">Branch</label><input id="branch" value={branch} onChange={(e) => setBranch(e.target.value)} autoComplete="off" /></div>
        <div className="field"><label htmlFor="key">Access key</label><input id="key" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="primary" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
        <details>
          <summary>Where do I get the key?</summary>
          <p>The key is a GitHub token that only you hold. On GitHub open Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Under Repository access choose “Only select repositories” and pick this site's repository. Under Permissions set Contents to “Read and write”. Copy the token and keep it private.</p>
          <p>The key is not stored in the site. It is held in memory only while this page is open, so you enter it again each time.</p>
        </details>
      </form>
    </main>
  );
}

/* ---------- editor ---------- */

export default function Admin() {
  const [mode, setMode] = useState("checking");          // checking | login | local | github
  const [cfg, setCfg] = useState(null);
  const [saved, setSaved] = useState(null);              // content as last loaded or saved
  const [data, setData] = useState(null);
  const [head, setHead] = useState(null);
  const [tab, setTab] = useState(SECTIONS[0].id);
  const [status, setStatus] = useState(null);            // { kind: ok | err | busy, text }
  const pending = useRef(new Map());                     // path -> { b64, url }
  const [, bump] = useState(0);
  const saving = useRef(false);                          // no "unsaved changes" prompt while a save reloads the page

  const start = (m, c, loaded) => { setCfg(c); setSaved(loaded.data); setData(loaded.data); setHead(loaded.head); setMode(m); };

  useEffect(() => {
    let off = false;
    (async () => {
      if (await localAvailable()) {
        try {
          const loaded = await localLoad();
          if (off) return;
          start("local", null, loaded);
          if (sessionStorage.getItem("admin.saved")) { sessionStorage.removeItem("admin.saved"); setStatus({ kind: "ok", text: "Saved to this computer." }); }
        } catch (x) { if (!off) { setMode("login"); setStatus({ kind: "err", text: x.message }); } }
        return;
      }
      if (!off) setMode("login");
    })();
    return () => { off = true; };
  }, []);

  const dirty = data && !same(clean(data), clean(saved));
  useEffect(() => {
    const warn = (e) => { if (dirty && !saving.current) { e.preventDefault(); e.returnValue = ""; } };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const ctx = {
    async addFile(file, dir) {
      const path = `${dir || "assets"}/${safeName(file.name)}`;
      const old = pending.current.get(path);
      if (old) URL.revokeObjectURL(old.url);
      pending.current.set(path, { b64: await readB64(file), url: URL.createObjectURL(file) });
      bump((n) => n + 1);
      return path;
    },
    isPending: (path) => pending.current.has(path),
    previewOf: (path) => (path ? pending.current.get(path)?.url || `./${path}` : ""),
  };

  const save = async () => {
    const out = clean(data);
    const bad = problems(out);
    if (bad.length) { setStatus({ kind: "err", text: bad.join(" ") }); return; }
    const json = toJson(out);
    const files = [...pending.current].filter(([path]) => json.includes(JSON.stringify(path))).map(([path, f]) => ({ path, b64: f.b64 }));
    setStatus({ kind: "busy", text: files.length ? `Saving, with ${files.length} new file${files.length > 1 ? "s" : ""}…` : "Saving…" });
    saving.current = true;
    try {
      if (mode === "local") {
        sessionStorage.setItem("admin.saved", "1");      // the dev server reloads the page after writing files
        await localSave(out, files);
        setStatus({ kind: "ok", text: "Saved to this computer." });
        setTimeout(() => sessionStorage.removeItem("admin.saved"), 3000);
      } else {
        const sha = await githubSave(cfg, out, files, head, "Update site content from admin page");
        setHead(sha);
        setStatus({ kind: "ok", text: "Saved. The live site updates in about two minutes." });
      }
      pending.current.clear();
      setSaved(out); setData(out);
      setTimeout(() => { saving.current = false; }, 3000);
    } catch (x) {
      saving.current = false;
      sessionStorage.removeItem("admin.saved");
      setStatus({ kind: "err", text: x.message });
    }
  };

  const exportJson = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toJson(clean(data))], { type: "application/json" }));
    a.download = "content.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const signOut = () => {
    if (dirty && !confirm("You have changes that are not saved. Sign out anyway?")) return;
    pending.current.clear();
    setCfg(null); setData(null); setSaved(null); setStatus(null); setMode("login");
  };

  if (mode === "checking") return <main className="login"><p>Loading…</p></main>;
  if (mode === "login") return <Login onLogin={(c, loaded) => { setStatus(null); start("github", c, loaded); }} />;

  const section = SECTIONS.find((s) => s.id === tab);
  const setSection = (v) => { setData({ ...data, [section.id]: v }); if (status?.kind !== "busy") setStatus(null); };
  const count = (s) => (s.kind === "list" ? (data[s.id] || []).length : null);

  return (
    <div className="admin">
      <header className="bar">
        <div>
          <b>Portfolio admin</b>
          <span className="where">{mode === "local" ? "Editing the files on this computer" : `${cfg.repo} · ${cfg.branch}`}</span>
        </div>
        <div className="bar-actions">
          <a href="index.html" target="_blank" rel="noreferrer">View site</a>
          <button type="button" onClick={exportJson}>Export</button>
          {mode === "github" && <button type="button" onClick={signOut}>Sign out</button>}
          <button type="button" className="primary" onClick={save} disabled={!dirty || status?.kind === "busy"}>{mode === "local" ? "Save" : "Save and publish"}</button>
        </div>
        <div className={`status ${status?.kind || (dirty ? "dirty" : "")}`} role="status">
          {status ? status.text : dirty ? "You have changes that are not saved." : "Everything is saved."}
        </div>
      </header>
      <div className="body">
        <nav aria-label="Sections">
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" className={s.id === tab ? "on" : ""} aria-current={s.id === tab ? "page" : undefined} onClick={() => setTab(s.id)}>
              {s.label}{count(s) !== null && <span>{count(s)}</span>}
            </button>
          ))}
        </nav>
        <main>
          <h1>{section.label}</h1>
          {section.kind === "group"
            ? <div className="group"><Fields fields={section.fields} value={data[section.id] || {}} onChange={setSection} dir={section.dir?.()} ctx={ctx} path={section.id} /></div>
            : <ListEditor key={section.id} f={section} value={data[section.id]} onChange={setSection} ctx={ctx} path={section.id} />}
        </main>
      </div>
    </div>
  );
}
