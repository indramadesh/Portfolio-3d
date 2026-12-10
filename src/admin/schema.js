/* Describes every editable field. The editor form is generated from this. */

export const OBJECTS = ["shield", "qr", "idcard", "camera", "grid", "laptop", "phone", "chip", "cube"];
export const slug = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "project";

const text = (key, label, more = {}) => ({ key, label, type: "text", ...more });
const long = (key, label, more = {}) => ({ key, label, type: "long", ...more });
const linkFields = [text("label", "Label"), text("url", "Address (https://...)")];

export const SECTIONS = [
  {
    id: "profile", label: "Profile", kind: "group", dir: () => "assets",
    fields: [
      text("name", "Full name"), text("role", "Role (small text by your name)"), text("headline", "Headline"),
      text("location", "Location"), text("email", "Email"),
      text("phone", "Phone", { hint: "Shown publicly on the site. Leave empty to hide it." }),
      { key: "photo", label: "Photo", type: "file", accept: "image/*" },
      { key: "resumePdf", label: "Résumé PDF", type: "file", accept: "application/pdf" },
      { key: "about", label: "About", type: "lines", hint: "One paragraph per line." },
      long("lookingFor", "What you are looking for"),
    ],
  },
  {
    id: "projects", label: "Projects", kind: "list", noun: "project", big: true,
    title: (p) => p.title || "Untitled project", sub: (p) => [p.year, p.category, p.featured === false ? "not featured" : ""].filter(Boolean).join(" · "),
    dir: (p) => `assets/projects/${slug(p.title)}`,
    blank: () => ({ title: "", object: "cube", category: "", tagline: "", featured: true, year: String(new Date().getFullYear()), status: "", description: [], resumeSummary: "", tags: [], image: "", imageAlt: "", screenshots: [], videos: [], github: "", demo: "", links: [] }),
    fields: [
      text("title", "Title"), text("year", "Year"), text("category", "Category (one word, e.g. Security)"),
      long("tagline", "One-line summary"),
      { key: "object", label: "3D object", type: "select", options: OBJECTS },
      { key: "featured", label: "Featured (gets its own scene in the Cinematic site; first six only)", type: "bool" },
      text("status", "Status label (optional, e.g. Private source)"),
      { key: "description", label: "Description", type: "lines", hint: "One paragraph per line." },
      long("resumeSummary", "Short summary for the résumé"),
      { key: "tags", label: "Technologies", type: "csv", hint: "Separate with commas." },
      { key: "image", label: "Main image", type: "file", accept: "image/*" },
      text("imageAlt", "Main image description (for screen readers)"),
      { key: "screenshots", label: "Screenshots", type: "list", noun: "screenshot", blank: () => ({ src: "", caption: "" }),
        fields: [{ key: "src", label: "Image", type: "file", accept: "image/*" }, text("caption", "Caption")] },
      { key: "videos", label: "Demo videos", type: "list", noun: "video", blank: () => ({ src: "", poster: "", label: "Watch demo", caption: "" }),
        fields: [{ key: "src", label: "Video file", type: "file", accept: "video/*" }, { key: "poster", label: "Cover image", type: "file", accept: "image/*" }, text("label", "Button text"), text("caption", "Caption")] },
      text("github", "GitHub address (optional)"), text("demo", "Live demo address (optional)"),
      { key: "links", label: "Other links", type: "list", noun: "link", blank: () => ({ label: "", url: "" }), fields: linkFields },
    ],
  },
  {
    id: "skills", label: "Skills", kind: "list", noun: "skill group", title: (s) => s.group || "Untitled group",
    blank: () => ({ group: "", items: [], usedIn: [] }),
    fields: [text("group", "Group name"), { key: "items", label: "Skills", type: "csv", hint: "Separate with commas." }, { key: "usedIn", label: "Used in (project names)", type: "csv", hint: "Separate with commas." }],
  },
  {
    id: "education", label: "Education", kind: "list", noun: "entry", title: (e) => e.institution || "Untitled entry",
    blank: () => ({ period: "", institution: "", degree: "", location: "", details: "" }),
    fields: [text("period", "Period"), text("institution", "Institution"), text("degree", "Degree"), text("location", "Location"), text("details", "Details")],
  },
  {
    id: "achievements", label: "Experience & certificates", kind: "list", noun: "entry", title: (a) => a.title || "Untitled entry",
    blank: () => ({ title: "", issuer: "", date: "", url: "", description: "" }),
    fields: [text("title", "Title"), text("issuer", "Issuer / organisation"), text("date", "Date"), text("url", "Certificate address (optional)"), long("description", "Description")],
  },
  {
    id: "social", label: "Social links", kind: "list", noun: "link", title: (l) => l.label || "Untitled link",
    blank: () => ({ label: "", url: "", icon: "" }),
    fields: [...linkFields, text("icon", "Icon name (github, linkedin, ...)")],
  },
  {
    id: "links", label: "Reference links", kind: "list", noun: "link", title: (l) => l.label || "Untitled link",
    blank: () => ({ label: "", url: "" }), fields: linkFields,
  },
  { id: "contact", label: "Contact", kind: "group", fields: [long("intro", "Contact intro line")] },
];

/* Trim text and drop empty rows from text lists before saving. */
export function clean(v) {
  if (Array.isArray(v)) {
    const out = v.map(clean);
    return out.every((x) => typeof x === "string") ? out.filter((x) => x !== "") : out;
  }
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  return typeof v === "string" ? v.trim() : v;
}

/* Problems that should stop a save. */
export function problems(data) {
  const out = [];
  if (!data.profile?.name) out.push("Profile: name is empty.");
  (data.projects || []).forEach((p, i) => { if (!p.title) out.push(`Projects: project ${i + 1} has no title.`); });
  const titles = (data.projects || []).map((p) => p.title).filter(Boolean);
  titles.forEach((t, i) => { if (titles.indexOf(t) !== i) out.push(`Projects: two projects are both called "${t}".`); });
  (data.skills || []).forEach((s, i) => { if (!s.group) out.push(`Skills: group ${i + 1} has no name.`); });
  return [...new Set(out)];
}
