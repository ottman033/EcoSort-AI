import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle, ArrowRight, Bot, Camera, CheckCircle2, Leaf,
  MapPin, Recycle, ShieldCheck, ShoppingBag, Truck, ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { schemaApi } from "../services/api";
import { Reveal } from "../components/common/Motion";

const STEPS = [
  {
    num: "01",
    title: "Scan your waste",
    desc: "Upload a photo or capture from your camera. OpenCV checks clarity while PyTorch CLIP identifies the object and material.",
  },
  {
    num: "02",
    title: "Get intelligent sorting recommendations",
    desc: "Receive confidence-scored guidance, contamination checks, preparation steps, and verified or demo local drop-off rules.",
  },
  {
    num: "03",
    title: "Take action",
    desc: "Turn identification into a tracked pickup request, report neighborhood dumping, or list clean recyclables on the marketplace.",
  },
];

const FEATURES = [
  {
    icon: Camera,
    title: "AI Waste Scanner",
    desc: "Zero-shot computer vision across 12 waste categories with high/medium/low confidence transparency and manual category correction.",
    span: "lg:col-span-2 bg-[#174D38] text-white border-[#174D38]",
    dark: true,
  },
  {
    icon: Truck,
    title: "Waste Pickup Requests",
    desc: "Convert identified recyclables, e-waste, or bulky items into auditable pickup requests managed by authorized administrators.",
    span: "bg-white text-[#202923] border-[#E2E6DC]",
  },
  {
    icon: AlertTriangle,
    title: "Report Environmental Problems",
    desc: "Document illegal dumping or overflowing bins with privacy-obfuscated coordinates, explainable priority, and duplicate detection.",
    span: "bg-white text-[#202923] border-[#E2E6DC]",
  },
  {
    icon: ShoppingBag,
    title: "Recycling Marketplace",
    desc: "Browse and publish clean recyclable material offers manually—no fabricated pricing or automated matching claims.",
    span: "bg-white text-[#202923] border-[#E2E6DC]",
  },
  {
    icon: MapPin,
    title: "Recycling Center Locator",
    desc: "Filter collection hubs by city, proximity, and accepted materials with clear badges separating verified locations from demo data.",
    span: "bg-[#EEF3EA] text-[#202923] border-[#D7E2D0]",
  },
];

const SPECIMENS = [
  { name: "PET Water Bottle", cat: "Plastic (#1)", conf: "91% High", bin: "Yellow Stream", safe: true },
  { name: "Lithium Battery Pack", cat: "Batteries", conf: "86% High", bin: "Special Drop-off", safe: false },
  { name: "Corrugated Box", cat: "Cardboard", conf: "89% High", bin: "Blue Stream", safe: true },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [categoryCount, setCategoryCount] = useState(12);

  useEffect(() => {
    schemaApi.get().then(({ data }) => {
      if (data?.categories?.length) setCategoryCount(data.categories.length);
    }).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F8F3] text-[#202923]">
      <header className="sticky top-0 z-30 border-b border-[#E2E6DC] bg-[#F7F8F3]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-bold text-[#174D38]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#174D38] text-[#C7E88B]">
              <Leaf className="h-4 w-4" />
            </span>
            <span>EcoSort AI</span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#4E5A51] md:flex">
            <a href="#how-it-works" className="transition hover:text-[#174D38]">How it works</a>
            <a href="#features" className="transition hover:text-[#174D38]">Features</a>
            <Link to="/privacy" className="transition hover:text-[#174D38]">Privacy</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to="/dashboard" className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D38] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#103828]">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="rounded-xl px-3.5 py-2 text-sm font-semibold text-[#174D38] transition hover:bg-[#E8EDE3]">
                  Sign in
                </Link>
                <Link to="/register" className="rounded-xl bg-[#174D38] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#103828]">
                  Start sorting
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D4DFCD] bg-white px-3.5 py-1 text-xs font-semibold text-[#174D38]">
              <span className="h-2 w-2 rounded-full bg-[#174D38]" />
              GenHacks 2026 • Autonomous Waste Intelligence
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] text-[#202923] sm:text-5xl lg:text-6xl">
              A smarter way to care for what we leave behind.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5D6A61] sm:text-lg">
              Identify household waste with real computer vision, consult transparent local guidance, schedule collections, and report neighborhood dumping—all in one civic platform.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={user ? "/scanner" : "/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-[#174D38] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#103828]"
              >
                Start sorting <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-[#CED6C8] bg-white px-6 py-3.5 text-sm font-semibold text-[#202923] transition hover:border-[#174D38]"
              >
                Explore how it works
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-[#78857C]">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#174D38]" /> PyTorch CLIP Vision</span>
              <span className="flex items-center gap-1.5"><Bot className="h-4 w-4 text-[#174D38]" /> LangGraph 7-Tool Agent</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#174D38]" /> No Fabricated Impact Claims</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-[#D8E0D2] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#EEF1EA] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78857C]">Triage Pipeline Preview</p>
                  <p className="mt-0.5 font-display text-sm font-bold text-[#202923]">Identify → Action → Track → Improve</p>
                </div>
                <span className="rounded-full bg-[#C7E88B] px-2.5 py-1 text-[11px] font-bold text-[#174D38]">
                  Demo Workflow
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {SPECIMENS.map((item) => (
                  <div key={item.name} className="flex items-center justify-between rounded-2xl border border-[#EAEEE5] bg-[#FAFBF8] p-3.5">
                    <div className="flex items-center gap-3">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.safe ? "bg-[#E7F3E9] text-[#174D38]" : "bg-[#FEF6E6] text-[#8A5A10]"}`}>
                        <Recycle className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#202923]">{item.name}</p>
                        <p className="text-xs text-[#78857C]">{item.cat} • {item.bin}</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-[#D4DFCD] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#174D38]">
                      {item.conf}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#174D38] px-4 py-3 text-xs text-white">
                <span>Try live classification with demo credentials</span>
                <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-[#C7E88B] hover:underline">
                  Open Demo <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-[#E2E6DC] bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#174D38]">How it works</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#202923]">Three clear steps from photo to resolution</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, idx) => (
              <Reveal key={s.num} delay={idx * 0.08}>
                <div className="h-full rounded-2xl border border-[#E2E6DC] bg-[#F7F8F3] p-6">
                  <span className="font-display text-sm font-bold text-[#174D38]">{s.num}</span>
                  <h3 className="mt-3 font-display text-lg font-bold text-[#202923]">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5D6A61]">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#174D38]">Core Platform Modules</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#202923]">Built for citizens and environmental administrators</h2>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc, span, dark }, idx) => (
            <Reveal key={title} delay={idx * 0.05} className={span}>
              <div className={`h-full rounded-2xl border p-6 transition hover:-translate-y-0.5 ${span}`}>
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${dark ? "bg-[#C7E88B] text-[#174D38]" : "bg-[#E7F3E9] text-[#174D38]"}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
                <p className={`mt-2 text-sm leading-relaxed ${dark ? "text-[#D9E6DD]" : "text-[#5D6A61]"}`}>{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-[#E2E6DC] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="grid gap-6 md:grid-cols-4">
              <div className="rounded-2xl border border-[#E2E6DC] bg-[#F7F8F3] p-5">
                <p className="text-xs font-medium text-[#78857C]">Supported Waste Streams</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#174D38]">{categoryCount}</p>
                <p className="mt-1 text-xs text-[#78857C]">Live from backend taxonomy</p>
              </div>
              <div className="rounded-2xl border border-[#E2E6DC] bg-[#F7F8F3] p-5">
                <p className="text-xs font-medium text-[#78857C]">Agent Python Tools</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#174D38]">7</p>
                <p className="mt-1 text-xs text-[#78857C]">Deterministic LangGraph orchestration</p>
              </div>
              <div className="rounded-2xl border border-[#E2E6DC] bg-[#F7F8F3] p-5">
                <p className="text-xs font-medium text-[#78857C]">Confidence Tiers</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#174D38]">3</p>
                <p className="mt-1 text-xs text-[#78857C]">High, medium, and low uncertainty flow</p>
              </div>
              <div className="rounded-2xl border border-[#E2E6DC] bg-[#F7F8F3] p-5">
                <p className="text-xs font-medium text-[#78857C]">Impact Policy</p>
                <p className="mt-2 font-display text-xl font-bold text-[#174D38]">Real Records Only</p>
                <p className="mt-1 text-xs text-[#78857C]">Zero fabricated CO2 estimates</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#174D38] p-8 text-white sm:flex-row sm:items-center sm:p-12">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">Ready to turn waste sorting into real civic action?</h2>
              <p className="mt-2 max-w-xl text-sm text-[#CBE0D2]">
                Create a citizen account or sign in with the labeled demonstration credentials to explore the AI Scanner, LangGraph Agent, Pickups, and Municipal Dashboard.
              </p>
            </div>
            <Link
              to="/register"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#C7E88B] px-6 py-3.5 text-sm font-bold text-[#174D38] transition hover:bg-[#d6f0a5]"
            >
              Join EcoSort AI <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-[#E2E6DC] bg-[#F7F8F3] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#78857C] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-[#202923]">
            <Leaf className="h-4 w-4 text-[#174D38]" /> EcoSort AI • GenHacks 2026
          </div>
          <div className="flex flex-wrap gap-6">
            <a href="#how-it-works" className="hover:text-[#174D38]">How it works</a>
            <a href="#features" className="hover:text-[#174D38]">Features</a>
            <Link to="/privacy" className="hover:text-[#174D38]">Privacy Policy</Link>
            <Link to="/login" className="hover:text-[#174D38]">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
