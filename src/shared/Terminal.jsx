// Terminal mode. Toggle with the backtick key or the header button. Answers come from content.js.
import { useEffect, useRef, useState } from "react";
import SITE from "../content.js";

const P = SITE.profile;

function run(cmd, { onOpenProject, github }) {
  const [name, ...rest] = cmd.split(/\s+/);
  const arg = rest.join(" ");
  switch (name) {
    case "help":
      return "commands:\n  projects        list projects\n  open <number>   jump to a project\n  skills          technical skills\n  resume          education and experience\n  github          live GitHub stats\n  contact         how to reach me\n  clear · exit";
    case "projects":
      return SITE.projects.map((p, i) => `${i + 1}  ${p.title}${p.status ? `  [${p.status}]` : ""}`).join("\n") + "\ntype: open 2";
    case "open": {
      const i = parseInt(arg, 10) - 1;
      if (!SITE.projects[i]) return `no project ${arg}. Type projects.`;
      onOpenProject?.(i);
      return `opening ${SITE.projects[i].title}…`;
    }
    case "skills":
      return SITE.skills.map((g) => `${g.group}: ${g.items.join(", ")}`).join("\n");
    case "resume":
      return [
        ...SITE.education.map((e) => `${e.degree}, ${e.institution} (${e.period})${e.details ? " · " + e.details : ""}`),
        ...SITE.achievements.map((a) => `${a.title}, ${a.issuer}${a.date ? " (" + a.date + ")" : ""}`),
      ].join("\n");
    case "github":
      return github ? `${github.count} public repos\nlatest push: ${github.latest}\n${github.url}` : "GitHub stats are still loading, or unavailable.";
    case "contact":
      return [P.email, P.phone, ...SITE.social.map((s) => s.url)].filter(Boolean).join("\n");
    case "whoami":
      return `${P.name} · ${P.headline}`;
    default:
      return `unknown command: ${name}. Type help.`;
  }
}

export default function Terminal({ open, onClose, onOpenProject, github, className = "" }) {
  const [lines, setLines] = useState([{ text: `Welcome. I'm ${P.name}'s portfolio. Type help.` }]);
  const [value, setValue] = useState("");
  const input = useRef(null), out = useRef(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { if (out.current) out.current.scrollTop = out.current.scrollHeight; }, [lines]);

  const submit = (e) => {
    e.preventDefault();
    const cmd = value.trim().toLowerCase();
    setValue("");
    if (!cmd) return;
    if (cmd === "clear") return setLines([]);
    if (cmd === "exit") return onClose();
    setLines((l) => [...l, { text: "> " + cmd, me: true }, { text: run(cmd, { onOpenProject, github }) }]);
  };

  return (
    <div className={`term ${open ? "open" : ""} ${className}`} role="dialog" aria-label="Terminal" aria-hidden={!open}>
      <header><span>{P.name.split(" ")[0].toUpperCase()}@PORTFOLIO</span><button type="button" onClick={onClose}>[esc]</button></header>
      <div className="term-out" ref={out}>
        {lines.map((l, i) => <div key={i} className={l.me ? "me" : ""}>{l.text}</div>)}
      </div>
      <form onSubmit={submit}>
        <span>&gt;</span>
        <input ref={input} value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" spellCheck="false" aria-label="Command" tabIndex={open ? 0 : -1} />
      </form>
    </div>
  );
}

/** Backtick toggles, Escape closes. */
export function useTerminal() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "`") { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return [open, setOpen];
}
