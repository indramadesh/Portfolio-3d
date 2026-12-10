import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import SITE from "../content.js";
import { ProjectObject } from "../shared/objects.jsx";
import CursorTrail from "../shared/CursorTrail.jsx";
import Terminal, { useTerminal } from "../shared/Terminal.jsx";
import Lightbox, { mediaOf, useLightbox } from "../shared/Lightbox.jsx";
import useGitHub, { ago } from "../shared/useGitHub.js";

const P = SITE.profile;
const [FIRST, SECOND = ""] = P.name.split(" ");
const MAX_SCENES = 6;
const FEATURED = SITE.projects.filter((p) => p.featured !== false).slice(0, MAX_SCENES);
const MORE = SITE.projects.filter((p) => !FEATURED.includes(p));
const N = FEATURED.length + 2;           // title + one scene per featured project + end card
const STOPS = ["Intro", ...FEATURED.map((p) => p.title), "Contact"];
const D = 44;                            // distance between scenes
const AMBER = "#eea302";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ext = (url) => (/^https?:/.test(url) ? { target: "_blank", rel: "noopener noreferrer" } : {});
const pad = (n) => String(n).padStart(2, "0");

/* ---------- 3D ---------- */
function Screen({ src }) {
  const tex = useLoader(THREE.TextureLoader, src);
  tex.colorSpace = THREE.SRGBColorSpace;
  const frame = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(6.6, 4.2)), []);
  return (
    <group position={[4.4, 1.3, -12]} rotation-y={-0.42}>
      <mesh><planeGeometry args={[6.4, 4]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <lineSegments geometry={frame}><lineBasicMaterial color={AMBER} /></lineSegments>
    </group>
  );
}

function Station({ index, project }) {
  return (
    <group position-z={-index * D}>
      <spotLight color="#ffc56b" intensity={60} distance={30} angle={0.6} penumbra={0.6} position={[-2, 7, -4]} target-position={[3, 0.5, -10]} />
      {[-7.5, 9].map((x) => (
        <mesh key={x} position={[x, 1.9, -15]}><boxGeometry args={[0.06, 7, 0.06]} /><meshBasicMaterial color={AMBER} /></mesh>
      ))}
      {project && (
        <>
          {project.image && <Suspense fallback={null}><Screen src={project.image} /></Suspense>}
          <group position={[0.9, 0.8, -8.3]} scale={0.85}>
            <ProjectObject name={project.object} accent={AMBER} body="#1a1612" light="#f1e9dc" phase={index} still={reduced()} />
          </group>
        </>
      )}
    </group>
  );
}

function Dust({ count }) {
  const geo = useMemo(() => {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { a[i * 3] = (Math.random() - 0.5) * 26; a[i * 3 + 1] = Math.random() * 9 - 1.5; a[i * 3 + 2] = 10 - Math.random() * (N * D + 20); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, [count]);
  return <points geometry={geo}><pointsMaterial color="#f5d9a0" size={0.035} transparent opacity={0.55} /></points>;
}

/* Scroll position drives the camera; the same progress value drives the text cards. */
function Rig({ scroll, onProgress }) {
  const mouse = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const mv = (e) => { mouse.current.x = e.clientX / innerWidth - 0.5; mouse.current.y = e.clientY / innerHeight - 0.5; };
    addEventListener("pointermove", mv, { passive: true });
    return () => removeEventListener("pointermove", mv);
  }, []);
  useFrame(({ camera, size }, dt) => {
    const st = scroll.current;
    st.p += (st.target - st.p) * (reduced() ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 4.5));
    const s = st.p * (N - 1), z = -s * D, { x: mx, y: my } = mouse.current;
    const narrow = size.width < 820;
    if (camera.fov !== (narrow ? 62 : 42)) { camera.fov = narrow ? 62 : 42; camera.updateProjectionMatrix(); }
    if (narrow) { camera.position.set(2.7 + Math.sin(s * 1.3) * 0.3, 0.6, z + 11); camera.lookAt(2.7, -1.6, z - 10); }
    else { camera.position.set(Math.sin(s * 1.3) * 0.5 + mx * 0.5, 1.15 - my * 0.3 + Math.sin(s * 2.1) * 0.12, z + 2); camera.lookAt(1.4 + mx * 0.4, 0.9, z - 10); }
    camera.rotation.z = Math.sin(s * 1.7) * 0.012;
    onProgress(s, st.p);
  });
  return null;
}

function World({ scroll, onProgress }) {
  const small = typeof innerWidth !== "undefined" && innerWidth < 820;
  return (
    <Canvas className="stage" dpr={small ? [1, 1.5] : [1, 2]} camera={{ fov: 42, near: 0.1, far: 200 }} gl={{ antialias: true }}>
      <color attach="background" args={["#0b0907"]} />
      <fogExp2 attach="fog" args={["#0b0907", 0.034]} />
      <ambientLight color="#fff1dd" intensity={0.35} />
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.6, -(N * D) / 2 + 20]}>
        <planeGeometry args={[80, N * D + 80]} />
        <meshStandardMaterial color="#15110c" roughness={0.55} metalness={0.3} />
      </mesh>
      <Dust count={small ? 900 : 2400} />
      <Station index={0} />
      {FEATURED.map((p, i) => <Station key={p.title} index={i + 1} project={p} />)}
      <Station index={N - 1} />
      <Rig scroll={scroll} onProgress={onProgress} />
    </Canvas>
  );
}

/* ---------- page ---------- */
export default function Cinematic() {
  const github = useGitHub();
  const [termOpen, setTermOpen] = useTerminal();
  const [lightbox, setLightbox] = useLightbox();
  const scroll = useRef({ p: 0, target: 0 });
  const track = useRef(null), cards = useRef([]), dots = useRef([]), bar = useRef(null), root = useRef(null);

  useEffect(() => {
    const on = () => {
      const range = track.current.offsetHeight - innerHeight;
      scroll.current.target = Math.min(1, Math.max(0, scrollY / range));
      root.current?.classList.toggle("scrolled", scrollY > 40);   // footer shows only at the very top
    };
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, []);

  const onProgress = (s, p) => {
    const wide = innerWidth >= 820;
    cards.current.forEach((c, i) => {
      if (!c) return;
      const o = Math.max(0, 1 - Math.abs(s - i) * 2.4);
      c.style.opacity = o;
      c.style.visibility = o > 0.02 ? "visible" : "hidden";
      c.style.pointerEvents = o > 0.5 ? "auto" : "none";
      const centred = wide || c.classList.contains("centre");
      c.style.transform = `translateY(calc(${centred ? "-50%" : "0%"} + ${(s - i) * -70}px))`;
    });
    const here = Math.round(s);
    dots.current.forEach((d, i) => {
      if (!d) return;
      const on = i === here;
      if (d.classList.contains("on") !== on) { d.classList.toggle("on", on); on ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"); }
    });
    if (bar.current) bar.current.style.width = p * 100 + "%";
  };

  const goScene = (i) => scrollTo({ top: (i / (N - 1)) * (track.current.offsetHeight - innerHeight), behavior: reduced() ? "auto" : "smooth" });
  const openProject = (i) => {
    setTermOpen(false);
    const f = FEATURED.indexOf(SITE.projects[i]);
    if (f >= 0) goScene(f + 1); else document.getElementById("more")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="cine bars" ref={root}>
      <a className="skip" href="#credits">Skip to details</a>
      <World scroll={scroll} onProgress={onProgress} />
      <div className="vignette" /><div className="grain" />

      <header className="hud top">
        <span><span className="dot" /><b>{P.name}</b> <span className="hide-sm">· {P.role}</span></span>
        <span className="hud-actions">
          <a href="index.html" className="hide-sm">Classic site</a>
          <button type="button" aria-expanded={termOpen} onClick={() => setTermOpen((o) => !o)}>&gt;_ Terminal</button>
        </span>
      </header>
      <div className="hud bottom">
        <nav className="scenes" aria-label="Jump to a project">
          {STOPS.map((label, i) => (
            <button key={i} type="button" title={label} ref={(el) => (dots.current[i] = el)} onClick={() => goScene(i)}>
              <b>{i === 0 ? "Intro" : i === N - 1 ? "Contact" : pad(i)}</b>{i > 0 && i < N - 1 && <span>{label}</span>}
            </button>
          ))}
        </nav>
        <span className="hud-actions">
          {P.resumePdf && <a href={P.resumePdf} download>Résumé <span className="hide-sm">PDF</span></a>}
          <a className="hide-sm" href={`mailto:${P.email}`}>Email me</a>
        </span>
      </div>
      <div className="progress"><i ref={bar} /></div>

      <section className="card centre" ref={(el) => (cards.current[0] = el)}>
        <div className="slate">{P.role} · {P.location}</div>
        <h1>{FIRST}<br />{SECOND}</h1>
        <p>{P.headline}. {SITE.education[0]?.degree}.</p>
        <div className="roll">SCROLL TO ROLL ▼</div>
      </section>

      {FEATURED.map((p, i) => {
        const media = mediaOf(p);
        return (
          <section className="card" key={p.title} ref={(el) => (cards.current[i + 1] = el)}>
            <div className="slate">{p.category || "Project"}</div>
            <h2 className={p.title.length > 16 ? "long" : ""}>{p.title}</h2>
            <p>{p.tagline || p.description[0]}</p>
            <div className="stack">{p.tags.slice(0, 6).join(" · ")}{p.status ? ` · [${p.status}]` : ""}</div>
            <div className="links">
              {media.map((m, k) => m.video && <button key={k} type="button" className="go" onClick={() => setLightbox(media, k)}>▶ {m.label}</button>)}
              {p.demo && <a className={media.some((m) => m.video) ? "" : "go"} href={p.demo} {...ext(p.demo)}>Live demo</a>}
              {media.length > 0 && <button type="button" onClick={() => setLightbox(media, 0)}>Gallery ({media.length})</button>}
              {p.github && <a href={p.github} {...ext(p.github)}>GitHub</a>}
            </div>
          </section>
        );
      })}

      <section className="card centre" ref={(el) => (cards.current[N - 1] = el)}>
        <div className="slate">End credits</div>
        <h2>Let's build</h2>
        <p>{SITE.contact?.intro}</p>
        <div className="links mid"><a className="go" href={`mailto:${P.email}`}>Email me</a><a href="#credits">Full credits ▼</a></div>
      </section>

      <div className="track" ref={track} style={{ height: `${N * 120}vh` }} />

      <section className="credits" id="credits">
        <h2>Credits</h2>
        <div className="cgrid">
          <div>
            <h3>Skills</h3>
            <dl>{SITE.skills.map((g) => (<div key={g.group}><dt>{g.group}</dt><dd>{g.items.join(" · ")}</dd></div>))}</dl>
          </div>
          <div>
            <h3>Education</h3>
            <dl>{SITE.education.map((e) => (<div key={e.institution}><dt>{e.period}</dt><dd><b>{e.institution}</b><br />{e.degree}{e.details ? ` · ${e.details}` : ""}</dd></div>))}</dl>
            {SITE.achievements.length > 0 && <>
              <h3>Internships &amp; certifications</h3>
              <dl>{SITE.achievements.map((a) => (<div key={a.title}><dt>{a.date || "—"}</dt><dd><b>{a.title}</b><br />{a.issuer}{a.description ? ` · ${a.description}` : ""}</dd></div>))}</dl>
            </>}
          </div>
          <div>
            {MORE.length > 0 && <>
              <h3 id="more">More work</h3>
              <dl>{MORE.map((p) => (<div key={p.title}><dt>{p.year}</dt><dd><b>{p.title}</b><br />{p.tagline || p.description[0]}{p.github && <> <a href={p.github} {...ext(p.github)}>GitHub ↗</a></>}</dd></div>))}</dl>
            </>}
            {github && <>
              <h3>Latest on GitHub <span className="live">live</span></h3>
              <dl>{github.repos.slice(0, 4).map((r) => (<div key={r.name}><dt>{ago(r.pushedAt)}</dt><dd><a href={r.url} {...ext(r.url)}>{r.name} ↗</a>{r.language ? ` · ${r.language}` : ""}</dd></div>))}</dl>
            </>}
            <h3>Contact</h3>
            <dl>
              <div><dt>Email</dt><dd><a href={`mailto:${P.email}`}>{P.email}</a></dd></div>
              {P.phone && <div><dt>Phone</dt><dd><a href={`tel:${P.phone.replace(/\s+/g, "")}`}>{P.phone}</a></dd></div>}
              {SITE.social.map((s) => (<div key={s.url}><dt>{s.label}</dt><dd><a href={s.url} {...ext(s.url)}>{s.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></div>))}
              {P.resumePdf && <div><dt>Résumé</dt><dd><a href={P.resumePdf} download>Download PDF</a></dd></div>}
            </dl>
          </div>
        </div>
        <p className="fin">© {new Date().getFullYear()} {P.name} · <a href="index.html">Classic site</a> · <button type="button" onClick={() => scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" })}>Replay ↑</button></p>
      </section>

      <Terminal open={termOpen} onClose={() => setTermOpen(false)} onOpenProject={openProject} github={github} className="term-cine" />
      <Lightbox state={lightbox} onChange={setLightbox} />
      <CursorTrail color="#f1e9dc" zIndex={8} />
    </div>
  );
}
