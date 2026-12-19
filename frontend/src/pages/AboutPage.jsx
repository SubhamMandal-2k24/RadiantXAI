import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { Reveal } from "../components/Reveal";
import { SpotlightCard } from "../components/SpotlightCard";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { PRIMARY_BTN } from "../components/buttonStyles";

// One of the real NIH X-rays already in frontend/public/xray/.
// Change this to any file name that exists in that folder.
const XRAY_SRC = "/xray/cardiomegaly.webp";

function SectionTitle({ eyebrow, title, accent }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
      <h2 className="font-display mt-3 text-2xl tracking-tight text-text sm:text-3xl">
        {title} {accent && <span className="text-gradient">{accent}</span>}
      </h2>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero scan card: real NIH X-ray, scan line, pulsing heat, 3D tilt     */
/* ------------------------------------------------------------------ */

function Bracket({ className }) {
  return <span className={`absolute h-5 w-5 border-accent ${className}`} />;
}

function FloatingChip({ className, delay = 0, children }) {
  return (
    <motion.div
      className={`glass absolute hidden rounded-lg px-3 py-2 font-mono text-xs text-text sm:block ${className}`}
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 5, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}

function ScanCard() {
  const [imgOk, setImgOk] = useState(true);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), {
    stiffness: 140,
    damping: 16,
  });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), {
    stiffness: 140,
    damping: 16,
  });

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }

  function onLeave() {
    px.set(0);
    py.set(0);
  }

  return (
    <div className="relative mx-auto mt-14 w-full max-w-md" style={{ perspective: 1000 }}>
      <div className="pointer-events-none absolute inset-0 -z-10 scale-110 rounded-full bg-accent/15 blur-3xl" />

      <motion.div
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="glass glow-accent relative aspect-square overflow-hidden rounded-2xl border border-border-strong bg-black/40"
      >
        {imgOk && (
          <img
            src={XRAY_SRC}
            alt="Frontal chest X-ray from the NIH ChestX-ray14 dataset"
            onError={() => setImgOk(false)}
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover opacity-90"
          />
        )}

        {/* faint measurement grid */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(56,225,245,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(56,225,245,.35) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* illustrative heat over the cardiac region */}
        <motion.div
          className="absolute h-[46%] w-[46%] rounded-full"
          style={{
            left: "27%",
            top: "38%",
            background:
              "radial-gradient(circle, rgba(255,120,60,.75) 0%, rgba(255,190,60,.45) 35%, rgba(56,225,245,0) 70%)",
            mixBlendMode: "screen",
            filter: "blur(6px)",
          }}
          animate={{ opacity: [0.15, 0.85, 0.15], scale: [0.9, 1.05, 0.9] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* scan line */}
        <motion.div
          className="absolute inset-x-0 h-0.5 bg-accent shadow-[0_0_18px_4px_rgba(56,225,245,0.55)]"
          animate={{ top: ["4%", "96%"] }}
          transition={{ duration: 3.4, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
        />

        <Bracket className="left-3 top-3 border-l-2 border-t-2" />
        <Bracket className="right-3 top-3 border-r-2 border-t-2" />
        <Bracket className="bottom-3 left-3 border-b-2 border-l-2" />
        <Bracket className="bottom-3 right-3 border-b-2 border-r-2" />
      </motion.div>

      <FloatingChip className="-left-10 top-10" delay={0}>
        14 pathologies
      </FloatingChip>
      <FloatingChip className="-right-10 top-1/3" delay={1.2}>
        Grad-CAM overlay
      </FloatingChip>
      <FloatingChip className="-left-6 bottom-12" delay={2.2}>
        macro AUC 0.776
      </FloatingChip>

      <p className="mt-5 text-center text-xs text-text-dim">
        Illustrative overlay on an NIH ChestX-ray14 sample
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                         */
/* ------------------------------------------------------------------ */

function Icon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6 text-accent"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const STEPS = [
  {
    title: "Upload",
    body: "You upload a frontal chest X-ray (PNG or JPEG). It is resized and normalized exactly the way the model was trained.",
    icon: (
      <Icon>
        <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
      </Icon>
    ),
  },
  {
    title: "Screen",
    body: "A ResNet-50 network scores the image against 14 thoracic pathologies at once, since one X-ray can show several findings.",
    icon: (
      <Icon>
        <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
      </Icon>
    ),
  },
  {
    title: "Explain",
    body: "Grad-CAM draws a heatmap of the regions that drove the top prediction, so the result can be inspected instead of trusted blindly.",
    icon: (
      <Icon>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </Icon>
    ),
  },
];

function Steps() {
  return (
    <div className="relative grid gap-4 md:grid-cols-3">
      <motion.div
        className="pointer-events-none absolute top-[52px] hidden h-px origin-left bg-gradient-to-r from-accent via-violet-400 to-accent md:left-[16.6%] md:right-[16.6%] md:block"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 1.1, ease: "easeOut" }}
      />
      {STEPS.map((s, i) => (
        <Reveal key={s.title} delay={i * 0.1}>
          <SpotlightCard className="relative z-10 h-full p-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border-strong bg-[#0a0e24]">
              {s.icon}
            </div>
            <h3 className="font-display mt-4 text-lg tracking-tight text-text">{s.title}</h3>
            <p className="mx-auto mt-2 max-w-xs text-[15px] leading-relaxed text-text-dim">
              {s.body}
            </p>
          </SpotlightCard>
        </Reveal>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Metrics                                                              */
/* ------------------------------------------------------------------ */

const METRICS = [
  { to: 0.776, decimals: 3, suffix: "", label: "Macro AUC-ROC", note: "14 classes, 11,679 validation images" },
  { to: 0.068, decimals: 3, suffix: "", label: "Mean ECE", note: "calibration error, lower is better" },
  { to: 0.184, decimals: 3, suffix: "", label: "Mean IoU", note: "heatmap vs. radiologist boxes" },
  { to: 39.6, decimals: 1, suffix: "%", label: "Pointing game", note: "heatmap peak lands inside the box" },
];

function Metrics() {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {METRICS.map((m, i) => (
          <Reveal key={m.label} delay={i * 0.06}>
            <SpotlightCard className="h-full p-6 text-center">
              <p className="font-display text-gradient text-3xl tabular-nums sm:text-4xl">
                <AnimatedCounter to={m.to} decimals={m.decimals} suffix={m.suffix} />
              </p>
              <p className="mt-2 text-[15px] font-medium text-text">{m.label}</p>
              <p className="mt-1 text-sm leading-snug text-text-dim">{m.note}</p>
            </SpotlightCard>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.1}>
        <p className="mx-auto mt-6 max-w-2xl text-center text-[15px] leading-relaxed text-text-dim">
          Evaluated on held-out patients from the NIH ChestX-ray14 dataset.
        </p>
      </Reveal>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Two views, with small previews of what each user sees                */
/* ------------------------------------------------------------------ */

const SAMPLE = [
  { label: "Cardiomegaly", p: 0.9976, flagged: true },
  { label: "Effusion", p: 0.418, flagged: false },
  { label: "Infiltration", p: 0.358, flagged: false },
];

function TechnicianPreview() {
  return (
    <div className="mt-5 space-y-3 rounded-lg border border-border bg-black/30 p-4 text-left">
      {SAMPLE.map((r, i) => (
        <div key={r.label}>
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-text">{r.label}</span>
            <span className="flex items-center gap-2 text-text-dim">
              {(r.p * 100).toFixed(1)}%
              <span
                className={
                  r.flagged
                    ? "rounded border border-accent px-1.5 py-0.5 text-accent"
                    : "px-1.5 py-0.5 text-text-dim"
                }
              >
                {r.flagged ? "Flagged" : "-"}
              </span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-accent to-violet-400"
              initial={{ width: 0 }}
              whileInView={{ width: `${r.p * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.2 + i * 0.15, ease: "easeOut" }}
            />
          </div>
        </div>
      ))}
      <p className="pt-1 text-[11px] text-text-dim">Sample result from a real test scan</p>
    </div>
  );
}

function GeneralPreview() {
  return (
    <div className="mt-5 rounded-lg border border-border bg-black/30 p-4 text-left">
      <motion.p
        className="text-sm leading-relaxed text-text"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, delay: 0.2 }}
      >
        The scan most likely shows an <span className="text-gradient">enlarged heart</span>{" "}
        (cardiomegaly). This is a screening result, not a diagnosis, so please talk to a
        doctor about it.
      </motion.p>
      <p className="mt-3 text-[11px] text-text-dim">Sample plain-language summary</p>
    </div>
  );
}

const ROLES = [
  {
    title: "Medical technician",
    body: "Sees the technical view: probabilities for all 14 pathologies, per-class AUC reliability tiers, per-class flag thresholds, the Grad-CAM overlay with blend and side-by-side modes, and a methodology note with the localization numbers.",
    preview: <TechnicianPreview />,
  },
  {
    title: "General user",
    body: "Sees a plain-language summary of the most likely findings in simple wording, with the same heatmap. The explanations are rule-based templates, not generated text, so they stay predictable.",
    preview: <GeneralPreview />,
  },
];

/* ------------------------------------------------------------------ */
/* Build timeline: the line fills as you scroll                         */
/* ------------------------------------------------------------------ */

const BUILD = [
  {
    title: "Data and splitting",
    body: "NIH ChestX-ray14 (112,120 images). Patients are split 80/10/10 so no patient appears in more than one split, which prevents the leakage that inflates many public results.",
  },
  {
    title: "Model and loss",
    body: "ImageNet-pretrained ResNet-50 with a 14-way multi-label head. Weighted binary cross-entropy compensates for rare pathologies.",
  },
  {
    title: "Explainability, measured",
    body: "Grad-CAM is validated against NIH's ground-truth bounding boxes (984 annotations) with IoU and a pointing-game test, rather than judged by eye.",
  },
  {
    title: "Calibration and thresholds",
    body: "Calibration is measured with ECE and reliability diagrams. Per-class decision thresholds are tuned on the validation set, so a flag does not rely on a flat 50% cutoff.",
  },
  {
    title: "Serving",
    body: "A FastAPI backend with JWT authentication loads the trained checkpoint and returns predictions plus the heatmap. It is containerized with Docker and covered by automated tests running in CI.",
  },
];

function Timeline() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 75%", "end 60%"],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 20 });

  return (
    <div ref={ref} className="relative mx-auto max-w-3xl">
      <div className="absolute bottom-4 left-[15px] top-4 w-px bg-border" />
      <motion.div
        className="absolute bottom-4 left-[15px] top-4 w-px origin-top bg-gradient-to-b from-accent to-violet-400"
        style={{ scaleY }}
      />
      <div className="space-y-6">
        {BUILD.map((b, i) => (
          <motion.div
            key={b.title}
            className="relative pl-14"
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
          >
            <span className="glass absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-border-strong font-mono text-xs text-accent">
              {i + 1}
            </span>
            <div className="glass rounded-xl p-6">
              <h3 className="font-display text-base tracking-tight text-text">{b.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-text-dim">{b.body}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stack                                                                */
/* ------------------------------------------------------------------ */

const STACK = [
  "PyTorch",
  "ResNet-50",
  "Grad-CAM",
  "FastAPI",
  "SQLite + SQLAlchemy",
  "JWT auth",
  "React + JavaScript",
  "Tailwind CSS",
  "TanStack Query",
  "Docker",
  "GitHub Actions",
  "pytest",
];

function Stack() {
  return (
    <div className="mt-12 flex flex-wrap justify-center gap-2">
      {STACK.map((t, i) => (
        <motion.span
          key={t}
          className="rounded-full border border-border-strong px-3 py-1 font-mono text-xs text-text-dim"
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.3, delay: i * 0.03 }}
          whileHover={{ y: -2 }}
        >
          {t}
        </motion.span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-28 px-6 py-16">
      {/* Hero */}
      <section>
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-accent">
              About the project
            </p>
            <h1 className="font-display mt-4 text-3xl tracking-tight text-text sm:text-4xl">
              About <span className="text-gradient">RadiantXAI</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-text-dim">
              Most medical-imaging models give an answer and nothing else. RadiantXAI is a
              full-stack system that screens a chest X-ray for 14 pathologies, highlights the
              regions behind its top finding, and reports how reliable each prediction is:
              measured accuracy, calibration and localization quality, not just a confidence
              number.
            </p>
          </div>
        </Reveal>
        <ScanCard />
      </section>

      {/* How it works */}
      <section>
        <Reveal>
          <SectionTitle eyebrow="How it works" title="From upload to" accent="explanation" />
        </Reveal>
        <Steps />
      </section>

      {/* Metrics */}
      <section>
        <Reveal>
          <SectionTitle eyebrow="Measured results" title="Honest numbers, not just" accent="accuracy" />
        </Reveal>
        <Metrics />
      </section>

      {/* Roles */}
      <section>
        <Reveal>
          <SectionTitle eyebrow="Two views" title="Built for two kinds of" accent="users" />
        </Reveal>
        <div className="grid gap-4 md:grid-cols-2">
          {ROLES.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.08}>
              <SpotlightCard className="h-full p-7 text-center">
                <h3 className="font-display text-lg tracking-tight text-text">{r.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-text-dim">{r.body}</p>
                {r.preview}
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Build */}
      <section>
        <Reveal>
          <SectionTitle eyebrow="Under the hood" title="How it was" accent="built" />
        </Reveal>
        <Timeline />
        <Stack />
      </section>

      {/* CTA */}
      <Reveal>
        <div className="glass glow-accent rounded-2xl px-8 py-14 text-center">
          <h2 className="font-display text-2xl tracking-tight text-text sm:text-3xl">
            Try it on a <span className="text-shimmer">chest X-ray</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-text-dim">
            Upload a scan and see the heatmap behind the result.
          </p>
          <div className="mt-8 flex justify-center">
            <Link to="/dashboard" className={PRIMARY_BTN}>
              Go to dashboard
            </Link>
          </div>
        </div>
      </Reveal>
    </div>
  );
}