import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { UploadCard } from "../components/UploadCard";
import { AnalyzingStage } from "../components/AnalyzingStage";
import { PathologyCoverage } from "../components/PathologyCoverage";
import { Reveal } from "../components/Reveal";
import { SpotlightCard } from "../components/SpotlightCard";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { usePrediction } from "../hooks/usePrediction";
import { useAuth } from "../context/auth-context";
import { ApiError } from "../api/client";

function errorMessage(error) {
  if (error instanceof ApiError) {
    if (error.status === 503) {
      return "The analysis model isn't ready yet on the server. Try again in a moment.";
    }
    if (error.status === 413) {
      return "That file is too large for the server to accept.";
    }
    if (error.status === 415) {
      return "The server couldn't process that file type. Try a PNG or JPEG.";
    }
    if (error.status === 0) {
      return error.message;
    }
  }
  return error.message;
}

function SectionTitle({ eyebrow, title, accent }) {
  return (
    <div className="mx-auto mb-8 max-w-xl text-center">
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
      <h2 className="font-display mt-3 text-xl tracking-tight text-text sm:text-2xl">
        {title} {accent && <span className="text-gradient">{accent}</span>}
      </h2>
    </div>
  );
}

function Icon({ children, className = "h-6 w-6" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} text-accent`}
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

function IconBadge({ children }) {
  return (
    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border-strong bg-[#0a0e24]">
      {children}
    </div>
  );
}

const STATS = [
  { to: 14, decimals: 0, label: "pathologies" },
  { to: 0.776, decimals: 3, label: "macro AUC" },
  { to: 0.068, decimals: 3, label: "mean ECE" },
  { to: 0.184, decimals: 3, label: "mean IoU" },
];

const STEPS = [
  {
    title: "Upload",
    body: "Choose a frontal chest X-ray. It is resized and normalized exactly as during training.",
    icon: <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />,
  },
  {
    title: "Screen",
    body: "ResNet-50 scores the image against 14 thoracic pathologies at once.",
    icon: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
  },
  {
    title: "Explain",
    body: "Grad-CAM highlights the regions that drove the top prediction.",
    icon: (
      <>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  {
    title: "Review",
    body: "Read the results in the view that matches your role.",
    icon: <path d="M8 4h8v3H8zM6 6h12v15H6zM9 12h6M9 16h4" />,
  },
];

const OUTPUTS = {
  technician: [
    {
      title: "Probabilities for all 14 classes",
      body: "Sorted from most to least likely, each with its own flag threshold and an AUC reliability color.",
      icon: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
    },
    {
      title: "Grad-CAM localization",
      body: "Blend or side-by-side overlay of the heatmap on your X-ray for the top predicted finding.",
      icon: (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ),
    },
    {
      title: "Methodology note",
      body: "Localization IoU and pointing-game results, so you can judge how far to trust the heatmap.",
      icon: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
    },
  ],
  general: [
    {
      title: "Plain-language summary",
      body: "The most likely findings explained in simple wording instead of raw numbers.",
      icon: <path d="M4 5h16v11H9l-5 4z" />,
    },
    {
      title: "Visual heatmap",
      body: "The regions of the X-ray the model paid most attention to.",
      icon: (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ),
    },
    {
      title: "Clear next-step wording",
      body: "A reminder that results are informational and should be reviewed by a doctor.",
      icon: (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </>
      ),
    },
  ],
};

const TIPS = [
  "Use a frontal (PA or AP) chest X-ray.",
  "PNG or JPEG, up to 10 MB.",
  "Upload the image file itself, not a photo of a screen or printed film.",
  "One image per analysis; upload another after viewing the result.",
];

export function UploadPage({ onResult }) {
  const { mutate, isPending, error } = usePrediction();
  const { logout, role } = useAuth();
  const [previewUrl, setPreviewUrl] = useState(null);
  const isTechnician = role === "technician";

  useEffect(() => {
    if (error?.status === 401) logout();
  }, [error, logout]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFile(file) {
    setPreviewUrl(URL.createObjectURL(file));
    mutate(file, { onSuccess: onResult });
  }

  const analyzing = isPending && previewUrl;
  const outputs = isTechnician ? OUTPUTS.technician : OUTPUTS.general;

  return (
    <div className="mx-auto max-w-3xl space-y-24 px-6 py-14">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative text-center"
      >
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-56 w-80 -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <span className="inline-flex items-center gap-2 rounded-full border border-border-strong px-3 py-1 text-xs font-medium tracking-wide text-accent">
          <motion.span
            className="h-1.5 w-1.5 rounded-full bg-accent"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          />
          {isTechnician ? "Technician view" : "General view"}
        </span>
        <h1 className="font-display mt-5 text-3xl tracking-tight text-text sm:text-4xl">
          Analysis <span className="text-gradient">workspace</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-text-dim">
          Upload a frontal chest X-ray. The model screens for 14 pathologies and highlights the
          regions it based its findings on.
        </p>
      </motion.div>

      {/* Upload / analyzing */}
      <section>
        <AnimatePresence mode="wait">
          <motion.div
            key={analyzing ? "analyzing" : "upload"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            {analyzing ? (
              <AnalyzingStage previewUrl={previewUrl} />
            ) : (
              <UploadCard onFileSelected={handleFile} disabled={isPending} />
            )}
          </motion.div>
        </AnimatePresence>
        {error && (
          <p role="alert" className="mt-4 text-center text-sm text-finding">
            {errorMessage(error)}
          </p>
        )}
      </section>

      {/* Stats */}
      <Reveal>
        <div className="glass grid grid-cols-2 gap-6 rounded-2xl px-6 py-8 sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-display text-gradient text-2xl tabular-nums sm:text-3xl">
                <AnimatedCounter to={s.to} decimals={s.decimals} suffix="" />
              </p>
              <p className="mt-1 text-sm text-text-dim">{s.label}</p>
            </div>
          ))}
        </div>
      </Reveal>

      {/* Process */}
      <section>
        <Reveal>
          <SectionTitle eyebrow="Process" title="How an analysis" accent="works" />
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.07}>
              <SpotlightCard className="h-full p-6 text-center">
                <IconBadge>
                  <Icon>{s.icon}</Icon>
                </IconBadge>
                <p className="mt-3 font-mono text-xs text-accent">Step {i + 1}</p>
                <h3 className="font-display mt-1 text-lg tracking-tight text-text">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-[15px] leading-relaxed text-text-dim">
                  {s.body}
                </p>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Output */}
      <section>
        <Reveal>
          <SectionTitle eyebrow="Output" title="What you'll" accent="get" />
        </Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          {outputs.map((o, i) => (
            <Reveal key={o.title} delay={i * 0.07}>
              <SpotlightCard className="h-full p-6 text-center">
                <IconBadge>
                  <Icon>{o.icon}</Icon>
                </IconBadge>
                <h3 className="font-display mt-4 text-base tracking-tight text-text">
                  {o.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-text-dim">{o.body}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal>
        <PathologyCoverage />
      </Reveal>

      {/* Guidance */}
      <section>
        <Reveal>
          <SectionTitle eyebrow="Guidance" title="For best" accent="results" />
        </Reveal>
        <div className="glass space-y-1 rounded-2xl p-3">
          {TIPS.map((t, i) => (
            <motion.div
              key={t}
              className="flex items-start gap-3 rounded-xl px-4 py-3 text-[15px] leading-relaxed text-text-dim transition-colors hover:bg-white/5"
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-accent/60">
                <Icon className="h-3 w-3">
                  <path d="M5 12l4 4 10-10" />
                </Icon>
              </span>
              {t}
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}