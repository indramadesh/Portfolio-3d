// Full-screen viewer for a project's screenshots and demo videos.
import { useEffect, useRef, useState } from "react";

/** All media of a project, in order: main image, videos, extra screenshots. */
export function mediaOf(p) {
  const items = [];
  if (p.image) items.push({ src: p.image, caption: p.imageAlt || p.title });
  const videos = Array.isArray(p.videos) ? p.videos : p.video ? [p.video] : [];
  videos.filter((v) => v && v.src).forEach((v) => items.push({ video: v.src, src: v.poster || p.image || "", caption: v.caption || `${p.title} demo`, label: v.label || "Watch demo" }));
  (p.screenshots || []).filter((s) => s && s.src).forEach((s) => items.push({ src: s.src, caption: s.caption || p.title }));
  return items;
}

export function useLightbox() {
  const [state, setState] = useState(null); // { items, index }
  return [state, (items, index = 0) => setState(items && items.length ? { items, index } : null)];
}

export default function Lightbox({ state, onChange }) {
  const closeBtn = useRef(null);
  const open = !!state;
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement;
    closeBtn.current?.focus();
    const key = (e) => {
      if (e.key === "Escape") onChange(null);
      if (e.target.tagName === "VIDEO") return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", key); document.body.style.overflow = ""; prevFocus?.focus?.(); };
  });
  if (!open) return null;
  const { items, index } = state, item = items[index];
  function step(d) { onChange(items, (index + d + items.length) % items.length); }
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label="Media viewer" onClick={(e) => { if (e.target === e.currentTarget) onChange(null); }}>
      <button ref={closeBtn} type="button" className="lb-btn lb-close" aria-label="Close" onClick={() => onChange(null)}>×</button>
      {items.length > 1 && <button type="button" className="lb-btn lb-prev" aria-label="Previous" onClick={() => step(-1)}>‹</button>}
      <figure>
        {item.video
          ? <video key={item.video} src={item.video} poster={item.src || undefined} controls autoPlay playsInline />
          : <img src={item.src} alt={item.caption} />}
        <figcaption>{item.caption}{items.length > 1 ? `  (${index + 1} / ${items.length})` : ""}</figcaption>
      </figure>
      {items.length > 1 && <button type="button" className="lb-btn lb-next" aria-label="Next" onClick={() => step(1)}>›</button>}
    </div>
  );
}
