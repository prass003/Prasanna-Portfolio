import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion, animate, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { JOB, PROJECTS, SKILLS, STATS } from "./data";

const API = import.meta.env.VITE_API_URL ?? "";
const BUILDINGS = Array.from({ length: 48 }, (_, i) => ({ x: i * 25, h: 70 + ((i * 37) % 11) * 16 }));

const Palm = () => (
  <svg viewBox="-160 -340 320 340" aria-hidden="true">
    <path d="M0 0Q30-160-8-300" stroke="#0b0415" strokeWidth="14" fill="none" />
    {[-170, -135, -100, -65, -30, 5, 40].map((a) => (
      <path key={a} transform={`translate(-8 -300) rotate(${a})`} d="M0 0Q50-70 130-10Q70-35 0 0Z" fill="#0b0415" />
    ))}
  </svg>
);

// Custom cursor: instant dot plus a springy ring that grows over clickable things
function Cursor() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 320, damping: 28, mass: 0.5 });
  const ry = useSpring(y, { stiffness: 320, damping: 28, mass: 0.5 });
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  useEffect(() => {
    // Mouse-type pointers only; touch devices keep their normal behavior
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const root = document.documentElement;
    root.classList.add("custom-cursor");
    const move = (e) => { x.set(e.clientX); y.set(e.clientY); setHover(!!e.target.closest?.("a, button, input, textarea, .card")); };
    const press = () => setDown(true), release = () => setDown(false);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", press); addEventListener("pointerup", release);
    return () => {
      root.classList.remove("custom-cursor");
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", press); removeEventListener("pointerup", release);
    };
  }, [x, y]);
  return (
    <>
      <motion.div className="cur-dot" style={{ x, y }} aria-hidden="true" />
      <motion.div className="cur-ring" style={{ x: rx, y: ry }} animate={{ scale: down ? 0.7 : hover ? 1.8 : 1 }} aria-hidden="true" />
    </>
  );
}

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // Each layer moves at a different rate to fake depth
  const sunY = useTransform(p, [0, 1], ["0%", "70%"]);
  const cityY = useTransform(p, [0, 1], ["0%", "30%"]);
  const palmY = useTransform(p, [0, 1], ["0%", "-8%"]);
  const palmS = useTransform(p, [0, 1], [1, 1.6]);
  const titleY = useTransform(p, [0, 1], ["0%", "-90%"]);
  const titleO = useTransform(p, [0, 0.65], [1, 0]);
  return (
    <header className="hero" ref={ref} id="top">
      <div className="stick">
        <motion.div className="sun" style={{ y: sunY, x: "-50%" }} />
        <motion.svg className="city" viewBox="0 0 1200 300" preserveAspectRatio="none" style={{ y: cityY }} aria-hidden="true">
          {BUILDINGS.map((b) => <rect key={b.x} x={b.x} y={300 - b.h} width="22" height={b.h} fill="#2b0a47" />)}
        </motion.svg>
        <motion.div className="palm l" style={{ y: palmY, scale: palmS }}><Palm /></motion.div>
        <motion.div className="palm r" style={{ y: palmY, scale: palmS }}><Palm /></motion.div>
        <motion.div className="title" style={{ y: titleY, opacity: titleO }}>
          <h1 aria-label="Prasanna">
            {[..."PRASANNA"].map((c, i) => (
              <motion.span key={i} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 120, damping: 16 }}>{c}</motion.span>
            ))}
          </h1>
          <p>Full Stack Developer</p>
          <div className="cta"><a className="btn" href="#projects">See the work</a><a className="btn ghost" href="/Prasanna_M_Resume.pdf" download="Prasanna_M_Resume.pdf">Resume</a></div>
        </motion.div>
      </div>
    </header>
  );
}

// Giant outlined text that slides sideways as you scroll past it
function SlideText({ children, dir = 1 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], [`${15 * dir}%`, `${-15 * dir}%`]);
  return <div ref={ref} className="slide" aria-hidden="true"><motion.span style={{ x }}>{children}</motion.span></div>;
}

function Projects() {
  const track = useRef(null);
  const x = useMotionValue(0);
  const [limit, setLimit] = useState(0);
  useEffect(() => {
    const measure = () => setLimit(Math.max(0, track.current.scrollWidth - track.current.parentElement.clientWidth));
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, []);
  const go = (d) => animate(x, Math.min(0, Math.max(-limit, x.get() - d * 420)), { type: "spring", stiffness: 180, damping: 28 });
  return (
    <section className="sec" id="projects">
      <div className="wrap head"><h2>Projects</h2>
        <div className="arrows"><button onClick={() => go(-1)} aria-label="Previous project">&lt;</button><button onClick={() => go(1)} aria-label="Next project">&gt;</button></div>
      </div>
      <div className="viewport">
        <motion.div className="track" ref={track} drag="x" dragConstraints={{ left: -limit, right: 0 }} style={{ x }}>
          {PROJECTS.map((p, i) => (
            <article className="card" key={p.title} style={{ "--h": i * 28 }}>
              <small>{p.period}</small><h3>{p.title}</h3><p>{p.text}</p><em>{p.stack}</em>
            </article>
          ))}
        </motion.div>
      </div>
      <p className="wrap hint">Drag or use the arrows to slide through.</p>
    </section>
  );
}

function Contact() {
  const [s, setS] = useState({ status: "idle", error: "" });
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget; // captured before the await; currentTarget is null afterwards
    setS({ status: "sending", error: "" });
    try {
      const r = await fetch(`${API}/api/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Message failed to send.");
      form.reset();
      setS({ status: "sent", error: "" });
    } catch (err) { setS({ status: "error", error: err.message }); }
  }
  return (
    <section className="sec" id="contact">
      <div className="wrap contact">
        <h2>Let's build something</h2>
        <form onSubmit={submit}>
          <label>Name<input name="name" required maxLength={80} autoComplete="name" /></label>
          <label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
          <label>Message<textarea name="message" required maxLength={2000} rows={5} /></label>
          <button className="btn" disabled={s.status === "sending"}>{s.status === "sending" ? "Sending" : "Send message"}</button>
          <p role="status">{s.status === "sent" && "Message sent. I'll reply soon."}{s.status === "error" && s.error}</p>
        </form>
        <p className="direct">Or write to <a href="mailto:selvaprasanna0@gmail.com">selvaprasanna0@gmail.com</a> or call <a href="tel:+919363261343">+91 93632 61343</a>.</p>
      </div>
    </section>
  );
}

export default function App() {
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  useEffect(() => {
    // Cursor-follow glow; one rAF-free style write is cheap enough
    const move = (e) => { document.documentElement.style.setProperty("--mx", `${e.clientX}px`); document.documentElement.style.setProperty("--my", `${e.clientY}px`); };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="bar" style={{ scaleX: bar }} />
      <Cursor />
      <nav><a href="#top" className="logo">Portfolio</a><div><a href="#about">About</a><a href="#projects">Projects</a><a href="#contact">Contact</a></div></nav>
      <Hero />
      <main>
        <section className="sec" id="about">
          <SlideText>FULL STACK</SlideText>
          <div className="wrap about">
            <h2>I build the whole thing, from query to pixel.</h2>
            <div className="stats">{STATS.map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}</div>
            <div className="job"><small>{JOB.period}</small><h3>{JOB.role}, {JOB.company}</h3><ul>{JOB.points.map((t) => <li key={t}>{t}</li>)}</ul></div>
          </div>
        </section>
        <Projects />
        <section className="sec skills" aria-label="Skills">
          <SlideText dir={-1}>JAVA REACT MYSQL</SlideText>
          <div className="marq" aria-hidden="true">{[...SKILLS, ...SKILLS].map((s, i) => <span key={i}>{s}</span>)}</div>
          <ul className="sr">{SKILLS.map((s) => <li key={s}>{s}</li>)}</ul>
        </section>
        <Contact />
      </main>
      <footer>Prasanna M. Chennai, India.</footer>
    </MotionConfig>
  );
}
