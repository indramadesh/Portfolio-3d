import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import SITE from "../content.js";
import { ProjectObject } from "../shared/objects.jsx";
import CursorTrail from "../shared/CursorTrail.jsx";
import Terminal, { useTerminal } from "../shared/Terminal.jsx";
import Lightbox, { mediaOf, useLightbox } from "../shared/Lightbox.jsx";
import useGitHub, { ago } from "../shared/useGitHub.js";

const P = SITE.profile;
const [FIRST, ...REST] = P.name.split(" ");
const SECOND = REST[0] || "";
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ext = (url) => (/^https?:/.test(url) ? { target: "_blank", rel: "noopener noreferrer" } : {});
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* Contour-line background, generated from a seed so each section differs. */
function Topo({ seed, light }) {
  const paths = useMemo(() => {
    let s = seed;
    const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const out = [];
    for (let c = 0; c < 6; c++) {
      const cx = r() * 1000, cy = r() * 600, a = r() * 6, f = 2 + Math.floor(r() * 3);
      for (let k = 1; k <= 5; k++) {
        const R = k * (30 + r() * 16);
        let d = "";
        for (let t = 0; t <= 64; t++) {
          const th = (t / 64) * Math.PI * 2, rr = R * (1 + 0.32 * Math.sin(th * f + a) + 0.16 * Math.sin(th * (f + 3) + a * 2));
          d += (t ? "L" : "M") + (cx + Math.cos(th) * rr * 1.5).toFixed(1) + " " + (cy + Math.sin(th) * rr).toFixed(1);
        }
        out.push(d + "Z");
      }
    }
    return out;
  }, [seed]);
  return (
    <svg className="topo" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={light ? { color: "#f4f4ed" } : undefined}>
      {paths.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

function Hero({ github }) {
  const face = useRef(null), scan = useRef(null);
  const move = (e) => {
    const b = face.current.getBoundingClientRect();
    scan.current.style.clipPath = `circle(${Math.min(170, b.width * 0.3)}px at ${e.clientX - b.left}px ${e.clientY - b.top}px)`;
  };
  return (
    <section className="hero" id="top">
      <Topo seed={3} />
      <h1><span className="n1">{FIRST}</span><span className="n2 serif">{SECOND}</span><span className="script">{P.role.toLowerCase()}</span></h1>
      <div className="hero-l">
        <span className="tag">Now building<b>{github ? github.latest : SITE.projects[0].title}</b></span>
      </div>
      <div className="hero-r">{P.headline}.<br />{SITE.education[0]?.degree}.<br /><span className="hint">Move your cursor over the photo.</span></div>
      <div className="face" ref={face} onPointerMove={move} onPointerLeave={() => { scan.current.style.clipPath = "circle(0 at 50% 40%)"; }}>
        <img className="base" src={P.photo} alt={`Portrait of ${P.name}`} />
        <div className="scan" ref={scan}><img src={P.photo} alt="" /></div>
      </div>
    </section>
  );
}

/* Words light up as the block scrolls through the viewport. *word* marks serif-lime words. */
function Statement() {
  const ref = useRef(null);
  const text = "Turning *ideas* into software, shipping *real* products, learning it all *by building,* one *commit* at a time.";
  const words = useMemo(() => {
    const out = [];
    text.split(/(\*[^*]+\*)/).forEach((part) => {
      const em = part.startsWith("*");
      part.replace(/\*/g, "").split(/\s+/).filter(Boolean).forEach((w) => out.push({ w, em }));
    });
    return out;
  }, []);
  useEffect(() => {
    const el = ref.current, spans = [...el.querySelectorAll(".w")];
    if (reduceMotion()) { spans.forEach((s) => s.classList.add("on")); return; }
    const on = () => {
      const b = el.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (innerHeight * 0.85 - b.top) / (b.height + innerHeight * 0.35)));
      spans.forEach((s, i) => s.classList.toggle("on", i / spans.length < prog));
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return (
    <section className="statement">
      <Topo seed={8} light />
      <small>ABOUT</small>
      <p ref={ref}>{words.map((x, i) => <span key={i}><span className={`w ${x.em ? "serif" : ""}`}>{x.w}</span>{" "}</span>)}</p>
      <div className="about">{P.about.map((t, i) => <p key={i}>{t}</p>)}{P.lookingFor && <p className="looking">{P.lookingFor}</p>}</div>
    </section>
  );
}

/* Scattered screenshots that drift at different speeds. Positions repeat every five projects. */
const SPOTS = [
  { left: "3%", top: "8%", width: "25%", s: 0.1 }, { left: "62%", top: "6%", width: "33%", s: 0.22 },
  { left: "24%", top: "38%", width: "40%", s: 0.05 }, { left: "70%", top: "56%", width: "26%", s: 0.28 },
  { left: "5%", top: "66%", width: "22%", s: 0.16 },
];
function Collage() {
  const ref = useRef(null);
  const shots = SITE.projects.filter((p) => p.image).slice(0, 5);
  useEffect(() => {
    if (reduceMotion()) return;
    const figs = [...ref.current.querySelectorAll(".shot")];
    const on = () => {
      if (innerWidth <= 820) { figs.forEach((f) => (f.style.transform = "")); return; }
      const top = ref.current.getBoundingClientRect().top;
      figs.forEach((f) => (f.style.transform = `translateY(${top * +f.dataset.s}px)`));
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return (
    <section className="collage" ref={ref}>
      <div className="quote serif">It doesn't matter what you start with, it's <b>what you ship</b> that counts.<span className="script">{FIRST}</span></div>
      {shots.map((p, i) => (
        <a key={p.title} className="shot" href={`#${slug(p.title)}`} data-s={SPOTS[i].s} style={{ left: SPOTS[i].left, top: SPOTS[i].top, width: SPOTS[i].width }}>
          <img src={p.image} alt={p.imageAlt || p.title} loading="lazy" />
          <span className="cap">{p.title}, {p.year}</span>
        </a>
      ))}
    </section>
  );
}

function Split() {
  return (
    <section className="split">
      <Topo seed={5} />
      <div className="pair">
        <a href="#hall"><span className="script">the</span><div className="big"><span className="serif">The</span><b>Work</b></div><p>{SITE.projects.length} projects, with demos, screenshots and source.</p></a>
        <a href="#skills"><span className="script">the</span><div className="big"><span className="serif">The</span><b>Stack</b></div><p>Languages, frameworks and tools I've built with.</p></a>
      </div>
    </section>
  );
}

/* One small 3D scene per card. It only renders while the card is on screen. */
function HallCard({ project, index }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <a className="cell" ref={ref} href={`#${slug(project.title)}`}>
      <Canvas className="cell-canvas" dpr={[1, 2]} camera={{ position: [0, 0, 7.2], fov: 35 }} frameloop={visible ? "always" : "never"} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[3, 4, 5]} intensity={3.2} color="#e9ffa0" />
        <ProjectObject name={project.object} phase={index} still={reduceMotion()} />
      </Canvas>
      {project.image && <div className="peek"><img src={project.image} alt="" loading="lazy" /></div>}
      <div className="lab">{project.title}<i>{project.year}</i></div>
    </a>
  );
}

function Hall({ github }) {
  return (
    <section className="hall" id="hall">
      <h2 className="serif">Hall of builds</h2>
      <div className="grid">{SITE.projects.map((p, i) => <HallCard key={p.title} project={p} index={i} />)}</div>
      <div className="more serif">See the code behind every build<br />
        <a className="pill small" href={github?.url || SITE.social.find((s) => s.icon === "github")?.url} {...ext("https://")}>View GitHub ↗</a>
      </div>
    </section>
  );
}

function Projects({ openMedia }) {
  return (
    <section className="projects" id="work">
      <Topo seed={21} />
      <h2><b>Selected</b><span className="serif">Work</span></h2>
      {SITE.projects.map((p, n) => {
        const media = mediaOf(p);
        return (
          <article className="proj" key={p.title} id={slug(p.title)}>
            <div className="proj-text">
              <div className="num serif">{String(n + 1).padStart(2, "0")}</div>
              <h3>{p.title}</h3>
              <div className="meta">{p.category}{p.category && " · "}{p.year}{p.status && <span className="status">{p.status}</span>}</div>
              {p.description.map((d, i) => <p key={i}>{d}</p>)}
              <ul className="tags">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>
              <div className="btns">
                {media.map((m, i) => m.video && <button key={i} type="button" className="pill small" onClick={() => openMedia(media, i)}>▶ {m.label}</button>)}
                {p.demo && <a className="pill small" href={p.demo} {...ext(p.demo)}>Live demo ↗</a>}
                {p.github && <a className="pill small line" href={p.github} {...ext(p.github)}>GitHub ↗</a>}
                {(p.links || []).map((l) => <a key={l.url} className="pill small line" href={l.url} {...ext(l.url)}>{l.label} ↗</a>)}
              </div>
            </div>
            <div className="proj-media">
              {media.length ? (
                <>
                  <button type="button" className="main-shot" onClick={() => openMedia(media, 0)} aria-label={`Enlarge: ${media[0].caption}`}>
                    <img src={media[0].src} alt={media[0].caption} loading="lazy" />
                  </button>
                  {media.length > 1 && (
                    <div className="thumbs">
                      {media.slice(1).map((m, i) => (
                        <button type="button" key={i} className={m.video ? "is-video" : ""} onClick={() => openMedia(media, i + 1)} aria-label={(m.video ? "Play: " : "View: ") + m.caption}>
                          {m.src && <img src={m.src} alt="" loading="lazy" />}
                          {m.video && <span className="play" aria-hidden="true">▶</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : <div className="main-shot empty">Screenshot coming soon</div>}
            </div>
          </article>
        );
      })}
    </section>
  );
}

function Skills() {
  const all = SITE.skills.flatMap((g) => g.items);
  return (
    <section className="stack" id="skills">
      <Topo seed={11} />
      <span className="script bg">Stack</span>
      <h2><b>Tools</b><span className="serif">&amp;Stack</span></h2>
      <div className="marq" aria-hidden="true">{[...all, ...all].map((s, i) => <span key={i}>{s}</span>)}</div>
      <div className="skill-grid">
        {SITE.skills.map((g) => (
          <div className="skill" key={g.group}>
            <h3>{g.group}</h3>
            <ul className="tags">{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
            {g.usedIn?.length > 0 && <p className="used">Used in: {g.usedIn.join(", ")}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Journey({ github }) {
  return (
    <section className="journey" id="resume">
      <div className="jgrid">
        {SITE.education.length > 0 && (
          <div>
            <h2 className="serif">Education</h2>
            {SITE.education.map((e) => (
              <div className="row" key={e.institution}>
                <span className="when">{e.period}</span>
                <div><h3>{e.institution}</h3><p>{e.degree}</p><p className="dim">{[e.location, e.details].filter(Boolean).join(" · ")}</p></div>
              </div>
            ))}
          </div>
        )}
        {SITE.achievements.length > 0 && (
          <div>
            <h2 className="serif">Internships &amp; certifications</h2>
            {SITE.achievements.map((a) => (
              <div className="row" key={a.title}>
                <span className="when">{a.date}</span>
                <div><h3>{a.title}</h3><p>{a.issuer}</p>{a.description && <p className="dim">{a.description}</p>}{a.url && <p><a href={a.url} {...ext(a.url)}>View credential ↗</a></p>}</div>
              </div>
            ))}
          </div>
        )}
        {github && (
          <div>
            <h2 className="serif">Latest on GitHub <span className="live">live</span></h2>
            {github.repos.slice(0, 4).map((r) => (
              <div className="row" key={r.name}>
                <span className="when">{ago(r.pushedAt)}</span>
                <div><h3><a href={r.url} {...ext(r.url)}>{r.name} ↗</a></h3>{r.language && <p className="dim">{r.language}</p>}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {P.resumePdf && <a className="pill" href={P.resumePdf} download>Download résumé (PDF)</a>}
    </section>
  );
}

function Footer({ github }) {
  return (
    <footer id="contact">
      <Topo seed={14} light />
      <h2>Let's <span className="serif lower">build</span><br />something</h2>
      <p className="intro">{SITE.contact?.intro}</p>
      <div className="frow">
        <div><a href={`mailto:${P.email}`}>{P.email}</a>{P.phone && <a href={`tel:${P.phone.replace(/\s+/g, "")}`}>{P.phone}</a>}</div>
        <div>{SITE.social.map((s) => <a key={s.url} href={s.url} {...ext(s.url)}>{s.label}</a>)}<a href="cinematic.html">Cinematic version</a></div>
        <div className="dim">{P.location}{github ? ` · ${github.count} public repos` : ""}<br />© {new Date().getFullYear()} {P.name}</div>
      </div>
    </footer>
  );
}

export default function Track() {
  const github = useGitHub();
  const [termOpen, setTermOpen] = useTerminal();
  const [lightbox, setLightbox] = useLightbox();
  const openProject = (i) => { setTermOpen(false); document.getElementById(slug(SITE.projects[i].title))?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth" }); };
  return (
    <>
      <a className="skip" href="#work">Skip to projects</a>
      <a className="mark" href="#top" aria-label={`${P.name}, back to top`}><span className="serif">{FIRST.toUpperCase()}</span><b>{SECOND.toUpperCase()}</b></a>
      <nav className="navlinks" aria-label="Site">
        <a className="navlink" href="#work">Work</a>
        <a className="navlink" href="#skills">Skills</a>
        <a className="navlink" href="#resume">Résumé</a>
      </nav>
      <div className="chrome">
        <a className="pill" href="#contact">Hire me</a>
        <button className="pill box" type="button" aria-label="Open terminal" aria-expanded={termOpen} onClick={() => setTermOpen((o) => !o)}>&gt;_</button>
      </div>
      <main>
        <Hero github={github} />
        <Statement />
        <Collage />
        <Split />
        <Hall github={github} />
        <Projects openMedia={setLightbox} />
        <Skills />
        <Journey github={github} />
      </main>
      <Footer github={github} />
      <Terminal open={termOpen} onClose={() => setTermOpen(false)} onOpenProject={openProject} github={github} className="term-track" />
      <Lightbox state={lightbox} onChange={setLightbox} />
      <CursorTrail color="#ffffff" blend="difference" zIndex={45} />
    </>
  );
}
