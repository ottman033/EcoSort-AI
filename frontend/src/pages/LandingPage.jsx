import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion, useScroll, useTransform, useSpring, useMotionValue,
  useInView, animate,
} from "framer-motion";
import {
  AlertTriangle, ArrowRight, Bot, Camera, CheckCircle2, Leaf,
  MapPin, Recycle, ShieldCheck, ShoppingBag, Truck, ArrowUpRight,
  Sparkles, ScanLine, Layers, MousePointer2, Quote, Play,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { schemaApi } from "../services/api";

/* ─────────────────────────  IMAGERY  ───────────────────────── */

const IMG = {
  hero: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=1400&q=80",
  heroAlt: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80",
  step1: "https://images.unsplash.com/photo-1604187351574-c75ca79f5807?auto=format&fit=crop&w=900&q=80",
  step2: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
  step3: "https://images.unsplash.com/photo-1526951521990-620dc14c214b?auto=format&fit=crop&w=900&q=80",
  feature: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80",
  cta: "https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?auto=format&fit=crop&w=1600&q=80",
  city: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80",
};

/* ─────────────────────────  DATA  ───────────────────────── */

const STEPS = [
  {
    num: "01",
    title: "Scan your waste",
    desc: "Upload a photo or capture from your camera. OpenCV checks clarity while PyTorch CLIP identifies the object and material.",
    icon: ScanLine,
    img: IMG.step1,
  },
  {
    num: "02",
    title: "Get intelligent sorting recommendations",
    desc: "Receive confidence-scored guidance, contamination checks, preparation steps, and verified or demo local drop-off rules.",
    icon: Sparkles,
    img: IMG.step2,
  },
  {
    num: "03",
    title: "Take action",
    desc: "Turn identification into a tracked pickup request, report neighborhood dumping, or list clean recyclables on the marketplace.",
    icon: Layers,
    img: IMG.step3,
  },
];

const FEATURES = [
  {
    icon: Camera,
    title: "AI Waste Scanner",
    desc: "Zero-shot computer vision across 12 waste categories with high/medium/low confidence transparency and manual category correction.",
    dark: true,
  },
  {
    icon: Truck,
    title: "Waste Pickup Requests",
    desc: "Convert identified recyclables, e-waste, or bulky items into auditable pickup requests managed by authorized administrators.",
  },
  {
    icon: AlertTriangle,
    title: "Report Environmental Problems",
    desc: "Document illegal dumping or overflowing bins with privacy-obfuscated coordinates, explainable priority, and duplicate detection.",
  },
  {
    icon: ShoppingBag,
    title: "Recycling Marketplace",
    desc: "Browse and publish clean recyclable material offers manually—no fabricated pricing or automated matching claims.",
  },
  {
    icon: MapPin,
    title: "Recycling Center Locator",
    desc: "Filter collection hubs by city, proximity, and accepted materials with clear badges separating verified locations from demo data.",
  },
];

const SPECIMENS = [
  { name: "PET Water Bottle", cat: "Plastic (#1)", conf: "91% High", bin: "Yellow Stream", safe: true },
  { name: "Lithium Battery Pack", cat: "Batteries", conf: "86% High", bin: "Special Drop-off", safe: false },
  { name: "Corrugated Box", cat: "Cardboard", conf: "89% High", bin: "Blue Stream", safe: true },
];

const STATS = [
  { label: "Supported Waste Streams", value: 12, sub: "Live from backend taxonomy" },
  { label: "Agent Python Tools", value: 7, sub: "Deterministic LangGraph orchestration" },
  { label: "Confidence Tiers", value: 3, sub: "High, medium, and low uncertainty flow" },
];

const MARQUEE = ["AI SCANNER", "PICKUPS", "REPORTING", "MARKETPLACE", "LOCATOR", "AGENT", "TAXONOMY"];

/* ─────────────────────────  MOTION  ───────────────────────── */

const EASE = [0.22, 1, 0.36, 1];

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const rise = {
  hidden: { opacity: 0, y: 36, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
};

function Reveal({ children, delay = 0, className = "", y = 44 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-90px" }}
      transition={{ duration: 0.75, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Counter({ to, duration = 1.8 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, {
      duration,
      ease: EASE,
      onUpdate: (v) => setVal(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, to, duration]);

  return <span ref={ref}>{val}</span>;
}

function Magnetic({ children, className = "", strength = 0.3 }) {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 18 });
  const sy = useSpring(y, { stiffness: 220, damping: 18 });

  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const onLeave = () => { x.set(0); y.set(0); };

  return (
    <motion.div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} style={{ x: sx, y: sy }} className={className}>
      {children}
    </motion.div>
  );
}

/* Image with subtle parallax + ken-burns on scroll */
function ParallaxImage({ src, alt, className = "", imgClassName = "", speed = 40 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-speed, speed]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.08, 1.18]);

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        style={{ y, scale }}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}

/* ─────────────────────────  HEADER  ───────────────────────── */

function Header({ user }) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const unsub = scrollY.on("change", (v) => setScrolled(v > 24));
    return () => unsub();
  }, [scrollY]);

  return (
    <motion.header
      initial={{ y: -90, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: EASE }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-[#1E2A22]/10 bg-[#F4F1E8]/85 backdrop-blur-xl shadow-[0_8px_30px_-12px_rgba(23,77,56,0.18)]"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className={`mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8 transition-all duration-500 ${scrolled ? "h-14" : "h-20"}`}>
        <Link to="/" className="group flex items-center gap-2.5 font-display text-lg font-bold text-[#143A2B]">
          <motion.span
            whileHover={{ rotate: -12, scale: 1.08 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#143A2B] text-[#D6F27A]"
          >
            <Leaf className="h-4 w-4" />
          </motion.span>
          <span>EcoSort AI</span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-[#1E2A22]/10 bg-white/60 px-1.5 py-1.5 text-sm font-medium text-[#3F4A43] backdrop-blur md:flex">
          {[
            { label: "How it works", href: "#how-it-works" },
            { label: "Features", href: "#features" },
          ].map(({ label, href }) => (
            <a key={label} href={href} className="rounded-full px-4 py-1.5 transition-colors hover:bg-[#143A2B] hover:text-white">
              {label}
            </a>
          ))}
          <Link to="/privacy" className="rounded-full px-4 py-1.5 transition-colors hover:bg-[#143A2B] hover:text-white">
            Privacy
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <Link to="/dashboard" className="group inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0E2A1F] hover:shadow-lg hover:shadow-[#143A2B]/25">
              Open Dashboard <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-[#143A2B] transition hover:bg-[#E6E1D3] sm:block">
                Sign in
              </Link>
              <Link to="/register" className="group inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0E2A1F] hover:shadow-lg hover:shadow-[#143A2B]/25">
                Start sorting <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </motion.header>
  );
}

/* ─────────────────────────  HERO  ───────────────────────── */

function Hero({ user }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);

  return (
    <section ref={ref} className="relative mx-auto max-w-7xl px-5 pt-32 pb-16 sm:px-8 lg:pt-40 lg:pb-24">
      <motion.div style={{ y, opacity, scale }} className="grid items-center gap-12 lg:grid-cols-12">
        {/* LEFT — editorial type */}
        <motion.div variants={stagger} initial="hidden" animate="show" className="lg:col-span-6">
          <motion.div variants={rise} className="inline-flex items-center gap-2 rounded-full border border-[#143A2B]/15 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-[#143A2B] backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#143A2B] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#143A2B]" />
            </span>
            GenHacks 2026 • Autonomous Waste Intelligence
          </motion.div>

          <motion.h1
            variants={rise}
            className="mt-6 font-display text-[2.7rem] font-extrabold leading-[0.98] tracking-[-0.03em] text-[#143A2B] sm:text-6xl lg:text-[4.6rem]"
          >
            A smarter way to care for{" "}
            <span className="relative inline-block italic font-serif text-[#3E8E63]">
              what we leave behind.
              <motion.svg
                viewBox="0 0 300 12"
                className="absolute -bottom-2 left-0 w-full"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 1, duration: 0.9, ease: EASE }}
              >
                <motion.path
                  d="M2 8 Q 80 2 150 7 T 298 6"
                  fill="none"
                  stroke="#D6F27A"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </motion.svg>
            </span>
          </motion.h1>

          <motion.p variants={rise} className="mt-8 max-w-xl text-base leading-relaxed text-[#4E5A51] sm:text-lg">
            Identify household waste with real computer vision, consult transparent local guidance, schedule collections, and report neighborhood dumping—all in one civic platform.
          </motion.p>

          <motion.div variants={rise} className="mt-9 flex flex-wrap items-center gap-3.5">
            <Magnetic>
              <Link
                to={user ? "/scanner" : "/register"}
                className="group inline-flex items-center gap-2 rounded-xl bg-[#143A2B] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl hover:shadow-[#143A2B]/30"
              >
                Start sorting <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Magnetic>
            <a href="#how-it-works" className="group inline-flex items-center gap-2 rounded-xl border border-[#1E2A22]/15 bg-white/70 px-6 py-3.5 text-sm font-semibold text-[#143A2B] backdrop-blur transition hover:border-[#143A2B] hover:bg-white">
              <Play className="h-4 w-4 text-[#3E8E63] transition-transform group-hover:scale-110" />
              Explore how it works
            </a>
          </motion.div>

          <motion.div variants={rise} className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs font-medium text-[#6B776E]">
            {[
              { icon: CheckCircle2, label: "PyTorch CLIP Vision" },
              { icon: Bot, label: "LangGraph 7-Tool Agent" },
              { icon: ShieldCheck, label: "No Fabricated Impact Claims" },
            ].map(({ icon: Icon, label }) => (
              <span key={label} className="flex items-center gap-1.5">
                <Icon className="h-4 w-4 text-[#3E8E63]" /> {label}
              </span>
            ))}
          </motion.div>
        </motion.div>

        {/* RIGHT — image collage */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
          className="relative lg:col-span-6"
        >
          <div className="relative grid grid-cols-5 grid-rows-6 gap-4 h-[520px]">
            {/* main image */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, delay: 0.25, ease: EASE }}
              className="col-span-3 row-span-4 overflow-hidden rounded-[28px] border border-[#1E2A22]/10 shadow-2xl shadow-[#143A2B]/15"
            >
              <ParallaxImage src={IMG.hero} alt="Recycling" className="h-full w-full" speed={30} />
            </motion.div>

            {/* secondary image */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, delay: 0.4, ease: EASE }}
              className="col-span-2 row-span-3 overflow-hidden rounded-[24px] border border-[#1E2A22]/10 shadow-xl shadow-[#143A2B]/10"
            >
              <ParallaxImage src={IMG.heroAlt} alt="Nature" className="h-full w-full" speed={50} />
            </motion.div>

            {/* floating pipeline card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.55, ease: EASE }}
              className="col-span-2 row-span-3 col-start-4 row-start-4 self-end rounded-[24px] border border-[#1E2A22]/10 bg-white/95 p-4 shadow-2xl shadow-[#143A2B]/20 backdrop-blur"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B776E]">Live Preview</p>
              <div className="mt-2.5 space-y-2">
                {SPECIMENS.slice(0, 2).map((item) => (
                  <div key={item.name} className="flex items-center gap-2 rounded-xl bg-[#F4F1E8] p-2">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item.safe ? "bg-[#E3F1E6] text-[#143A2B]" : "bg-[#FEF6E6] text-[#8A5A10]"}`}>
                      <Recycle className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-[#143A2B]">{item.name}</p>
                      <p className="truncate text-[10px] text-[#6B776E]">{item.conf}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* floating badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.7, ease: EASE }}
              className="col-span-3 row-span-2 col-start-1 row-start-5 rounded-[24px] border border-[#143A2B]/15 bg-[#143A2B] p-4 text-white shadow-2xl shadow-[#143A2B]/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D6F27A]">Pipeline</span>
                <ArrowUpRight className="h-4 w-4 text-[#D6F27A]" />
              </div>
              <p className="mt-2 font-display text-sm font-bold leading-snug">
                Identify → Action → Track → Improve
              </p>
              <Link to="/login" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D6F27A] hover:underline">
                Open Demo <ArrowRight className="h-3 w-3" />
              </Link>
            </motion.div>
          </div>

          {/* animated ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full border-2 border-dashed border-[#D6F27A]/60"
          />
        </motion.div>
      </motion.div>
    </section>
  );
}

/* ─────────────────────────  MARQUEE  ───────────────────────── */

function Marquee() {
  return (
    <div className="relative overflow-hidden border-y border-[#1E2A22]/10 bg-[#143A2B] py-4">
      <motion.div
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
        className="flex w-max items-center gap-8 whitespace-nowrap"
      >
        {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((word, i) => (
          <span key={i} className="flex items-center gap-8 text-sm font-bold uppercase tracking-[0.2em] text-[#D6F27A]/90">
            {word}
            <Leaf className="h-3.5 w-3.5 text-[#D6F27A]/40" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ─────────────────────────  STEPS  ───────────────────────── */

function Steps() {
  return (
    <section id="how-it-works" className="bg-[#F4F1E8] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">How it works</p>
          <h2 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-[-0.02em] text-[#143A2B] sm:text-5xl">
            Three clear steps from <span className="italic font-serif text-[#3E8E63]">photo to resolution</span>
          </h2>
        </Reveal>

        <div className="mt-16 space-y-6">
          {STEPS.map(({ num, title, desc, icon: Icon, img }, idx) => (
            <Reveal key={num} delay={idx * 0.1}>
              <motion.div
                whileHover={{ scale: 1.01 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className={`group grid items-center gap-6 overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-3 transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10 md:grid-cols-12 ${
                  idx % 2 === 1 ? "md:[direction:rtl]" : ""
                }`}
              >
                {/* image */}
                <div className="md:col-span-5 md:[direction:ltr]">
                  <ParallaxImage
                    src={img}
                    alt={title}
                    className="h-56 w-full rounded-[22px] sm:h-64"
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                    speed={20}
                  />
                </div>

                {/* text */}
                <div className="p-4 md:col-span-7 md:p-8 md:[direction:ltr]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-sm font-bold text-[#3E8E63]">{num}</span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#143A2B] sm:text-3xl">{title}</h3>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#4E5A51] sm:text-base">{desc}</p>
                </div>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────  FEATURES  ───────────────────────── */

function Features() {
  return (
    <section id="features" className="relative bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">Core Platform Modules</p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-[-0.02em] text-[#143A2B] sm:text-5xl">
              Built for citizens and <span className="italic font-serif text-[#3E8E63]">environmental administrators</span>
            </h2>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-4 py-2 text-xs font-semibold text-[#143A2B]">
            <Sparkles className="h-3.5 w-3.5 text-[#3E8E63]" /> 5 modules
          </div>
        </Reveal>

        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc, dark }, idx) => {
            const big = idx === 0;
            return (
              <Reveal key={title} delay={idx * 0.07} className={big ? "lg:col-span-2 lg:row-span-2" : ""}>
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className={`group relative h-full overflow-hidden rounded-[28px] border p-7 transition-shadow sm:p-8 ${
                    dark
                      ? "border-[#143A2B] bg-[#143A2B] text-white shadow-xl shadow-[#143A2B]/25"
                      : "border-[#1E2A22]/10 bg-[#F4F1E8] text-[#143A2B] hover:shadow-2xl hover:shadow-[#143A2B]/10"
                  } ${big ? "min-h-[420px]" : ""}`}
                >
                  {dark && (
                    <>
                      <div className="absolute inset-0 opacity-40">
                        <img src={IMG.feature} alt="" className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-br from-[#143A2B] via-[#143A2B]/85 to-[#143A2B]/60" />
                      </div>
                      <motion.div
                        animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
                        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
                        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#D6F27A]/20 blur-3xl"
                      />
                    </>
                  )}

                  <div className="relative">
                    <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${
                      dark ? "bg-[#D6F27A] text-[#143A2B]" : "bg-[#143A2B] text-[#D6F27A]"
                    }`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className={`mt-6 font-display font-bold tracking-tight ${big ? "text-3xl sm:text-4xl" : "text-xl"}`}>
                      {title}
                    </h3>
                    <p className={`mt-3 leading-relaxed ${dark ? "text-[#C5D4CA] text-base" : "text-[#4E5A51] text-sm"}`}>
                      {desc}
                    </p>
                    {big && (
                      <div className="mt-8 grid gap-3 sm:grid-cols-3">
                        {SPECIMENS.map((item) => (
                          <div key={item.name} className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
                            <div className="flex items-center gap-2">
                              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.safe ? "bg-[#D6F27A]/20 text-[#D6F27A]" : "bg-[#FEF6E6]/20 text-[#F5C97A]"}`}>
                                <Recycle className="h-3.5 w-3.5" />
                              </span>
                              <span className="text-[11px] font-bold text-[#D6F27A]">{item.conf}</span>
                            </div>
                            <p className="mt-2 text-xs font-semibold text-white">{item.name}</p>
                            <p className="text-[10px] text-[#C5D4CA]">{item.bin}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────  STATS  ───────────────────────── */

function Stats({ categoryCount }) {
  return (
    <section className="relative overflow-hidden bg-[#143A2B] py-20 sm:py-24">
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <img src={IMG.city} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#143A2B] via-[#143A2B]/80 to-[#143A2B]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-6 md:grid-cols-4">
          {STATS.map(({ label, value, sub }, i) => (
            <Reveal key={label} delay={i * 0.08}>
              <div className="border-l-2 border-[#D6F27A]/40 pl-5">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#D6F27A]/70">{label}</p>
                <p className="mt-3 font-display text-5xl font-bold text-white">
                  <Counter to={label.includes("Streams") ? categoryCount : value} />
                </p>
                <p className="mt-2 text-xs text-[#C5D4CA]">{sub}</p>
              </div>
            </Reveal>
          ))}
          <Reveal delay={0.24}>
            <div className="border-l-2 border-[#D6F27A]/40 pl-5">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#D6F27A]/70">Impact Policy</p>
              <p className="mt-3 font-display text-2xl font-bold text-white">Real Records Only</p>
              <p className="mt-2 text-xs text-[#C5D4CA]">Zero fabricated CO2 estimates</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────  CTA  ───────────────────────── */

function CTA() {
  return (
    <section className="bg-[#F4F1E8] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] bg-[#143A2B] p-8 text-white sm:p-14 lg:p-20">
            <div className="pointer-events-none absolute inset-0 opacity-25">
              <img src={IMG.cta} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#143A2B] via-[#143A2B]/90 to-transparent" />
            </div>
            <motion.div
              animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#D6F27A]/25 blur-3xl"
            />

            <div className="relative max-w-2xl">
              <Quote className="h-10 w-10 text-[#D6F27A]/60" />
              <h2 className="mt-4 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
                Ready to turn waste sorting into <span className="italic font-serif text-[#D6F27A]">real civic action?</span>
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#C5D4CA] sm:text-base">
                Create a citizen account or sign in with the labeled demonstration credentials to explore the AI Scanner, LangGraph Agent, Pickups, and Municipal Dashboard.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Magnetic>
                  <Link to="/register" className="group inline-flex items-center gap-2 rounded-xl bg-[#D6F27A] px-6 py-3.5 text-sm font-bold text-[#143A2B] transition hover:bg-[#E4FA92] hover:shadow-xl hover:shadow-[#D6F27A]/30">
                    Join EcoSort AI <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Magnetic>
                <Link to="/login" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-[#D6F27A] hover:text-[#D6F27A]">
                  Open Demo
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ─────────────────────────  FOOTER  ───────────────────────── */

function Footer() {
  return (
    <footer className="border-t border-[#1E2A22]/10 bg-[#143A2B] py-12 text-[#C5D4CA]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5 font-display text-lg font-bold text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D6F27A] text-[#143A2B]">
                <Leaf className="h-4 w-4" />
              </span>
              EcoSort AI
            </div>
            <p className="mt-2 max-w-sm text-xs leading-relaxed">
              GenHacks 2026 • Autonomous waste intelligence for citizens and municipalities.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-medium">
            <a href="#how-it-works" className="transition hover:text-[#D6F27A]">How it works</a>
            <a href="#features" className="transition hover:text-[#D6F27A]">Features</a>
            <Link to="/privacy" className="transition hover:text-[#D6F27A]">Privacy Policy</Link>
            <Link to="/login" className="transition hover:text-[#D6F27A]">Sign in</Link>
          </div>
        </div>
        <div className="mt-10 border-t border-white/10 pt-6 text-[11px] text-[#8FA397]">
          © {new Date().getFullYear()} EcoSort AI. Built with PyTorch CLIP, OpenCV, and LangGraph.
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────  PAGE  ───────────────────────── */

export default function LandingPage() {
  const { user } = useAuth();
  const [categoryCount, setCategoryCount] = useState(12);

  useEffect(() => {
    schemaApi.get().then(({ data }) => {
      if (data?.categories?.length) setCategoryCount(data.categories.length);
    }).catch(() => {});
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F4F1E8] text-[#143A2B] antialiased">
      <Header user={user} />
      <Hero user={user} />
      <Marquee />
      <Steps />
      <Features />
      <Stats categoryCount={categoryCount} />
      <CTA />
      <Footer />
    </div>
  );
}