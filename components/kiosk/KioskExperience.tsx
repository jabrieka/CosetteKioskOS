"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Expand, HelpCircle, Loader2, Mail, Mic, Minus, Plus, RotateCcw, Search, Send, ShoppingBag, Smartphone, Sparkles, Volume2, X } from "lucide-react";

type Product = {
  id: string; title: string; category: string; description: string; priceCents: number;
  imageUrl: string | null; inventoryAvailable: number;
  networkInventory?: number; centralInventory?: number; availability?: "IN_STORE" | "ORDERABLE";
};
type Recommendation = {
  productId: string; explanation: string; benefits: string[]; usage: string | null; bundleNote: string | null; product?: Product;
};
type Cart = Record<string, { product: Product; quantity: number }>;

export function KioskExperience({
  locationName,
  logoUrl,
  kioskCode,
  welcomeTitle,
  welcomePrompt,
  disclaimer,
  voiceEnabled,
  goals,
  apiBasePath,
  tutorialEnabled,
  tutorialStorageKey
}: {
  locationName: string;
  logoUrl: string;
  kioskCode?: string;
  welcomeTitle: string;
  welcomePrompt: string;
  disclaimer: string;
  voiceEnabled: boolean;
  goals: string[];
  apiBasePath: string;
  tutorialEnabled: boolean;
  tutorialStorageKey: string;
}) {
  const [step, setStep] = useState<"welcome" | "goals" | "consult" | "results" | "catalog" | "share" | "cart">("welcome");
  const [sessionId, setSessionId] = useState("");
  const [goal, setGoal] = useState("");
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const [safetyNotice, setSafetyNotice] = useState("");
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("All");
  const [cart, setCart] = useState<Cart>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [listening, setListening] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => undefined);
    const frame = window.requestAnimationFrame(() => {
      if (tutorialEnabled && !window.localStorage.getItem(tutorialStorageKey)) setTutorialOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [tutorialEnabled, tutorialStorageKey]);

  const cartCount = useMemo(() => Object.values(cart).reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartTotal = useMemo(() => Object.values(cart).reduce((sum, item) => sum + item.product.priceCents * item.quantity, 0), [cart]);
  const catalogCategories = useMemo(
    () => ["All", ...Array.from(new Set(catalog.map((product) => product.category))).sort()],
    [catalog]
  );
  const filteredCatalog = useMemo(() => {
    const query = catalogQuery.trim().toLowerCase();
    return catalog.filter((product) =>
      (catalogCategory === "All" || product.category === catalogCategory) &&
      (!query || `${product.title} ${product.category} ${product.description}`.toLowerCase().includes(query))
    );
  }, [catalog, catalogCategory, catalogQuery]);

  async function begin() {
    setStep("goals");
  }

  async function createSession(primaryGoal: string) {
    const response = await fetch(`${apiBasePath}/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: true, goal: primaryGoal, kioskCode })
    });
    const payload = (await response.json()) as { sessionId?: string; error?: string };
    if (!response.ok || !payload.sessionId) throw new Error(payload.error || "Unable to begin.");
    setSessionId(payload.sessionId);
    return payload.sessionId;
  }

  async function openCatalog() {
    setBusy(true);
    setMessage("");
    try {
      if (!sessionId) await createSession("Store checkout");
      if (!catalog.length) {
        const response = await fetch(`${apiBasePath}/products`);
        const payload = (await response.json()) as { products?: Product[]; error?: string };
        if (!response.ok) throw new Error(payload.error || "Unable to load products.");
        setCatalog(payload.products || []);
      }
      setStep("catalog");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load products.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseGoal(value: string) {
    setGoal(value);
    setBusy(true);
    try {
      await createSession(value);
      setStep("consult");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to begin consultation.");
    } finally {
      setBusy(false);
    }
  }

  async function consult() {
    if (!question.trim() || !sessionId) return;
    setBusy(true);
    setMessage("");
    const response = await fetch(`${apiBasePath}/consult`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, goal, message: question })
    });
    const payload = (await response.json()) as {
      error?: string; reply?: string; safetyNotice?: string; recommendations?: Recommendation[];
    };
    setBusy(false);
    if (!response.ok) {
      setMessage(payload.error || "Unable to complete consultation.");
      return;
    }
    setReply(payload.reply || "");
    setSafetyNotice(payload.safetyNotice || "");
    setRecommendations(payload.recommendations || []);
    setStep("results");
  }

  function add(product: Product) {
    setCart((current) => ({
      ...current,
      [product.id]: { product, quantity: (current[product.id]?.quantity || 0) + 1 }
    }));
  }

  function adjust(productId: string, delta: number) {
    setCart((current) => {
      const item = current[productId];
      if (!item) return current;
      const quantity = item.quantity + delta;
      if (quantity <= 0) {
        const next = { ...current };
        delete next[productId];
        return next;
      }
      return { ...current, [productId]: { ...item, quantity } };
    });
  }

  async function checkout() {
    setBusy(true);
    const response = await fetch(`${apiBasePath}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        items: Object.values(cart).map((item) => ({ productId: item.product.id, quantity: item.quantity }))
      })
    });
    const payload = (await response.json()) as { url?: string; error?: string };
    setBusy(false);
    if (payload.url) window.location.assign(payload.url);
    else setMessage(payload.error || "Checkout is unavailable.");
  }

  function startVoice() {
    const Recognition = (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!Recognition) {
      setMessage("Voice input is not supported in this browser. You can type your answer.");
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => setQuestion(event.results[0][0].transcript);
    recognition.start();
  }

  async function speak() {
    if (!reply) return;
    if (voiceEnabled && sessionId) {
      const response = await fetch(`${apiBasePath}/voice`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, text: reply })
      });
      if (response.ok) {
        const audio = new Audio(URL.createObjectURL(await response.blob()));
        await audio.play();
        return;
      }
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(reply));
    }
  }

  function reset() {
    setStep("welcome"); setSessionId(""); setGoal(""); setQuestion(""); setReply("");
    setRecommendations([]); setCatalog([]); setCatalogQuery(""); setCatalogCategory("All");
    setCart({}); setMessage(""); setSafetyNotice("");
  }

  function speakTutorial() {
    const text = tutorialSteps[tutorialStep].body;
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  }

  function closeTutorial(completed = false) {
    if (completed) window.localStorage.setItem(tutorialStorageKey, "true");
    window.speechSynthesis?.cancel();
    setTutorialOpen(false);
    setTutorialStep(0);
  }

  return (
    <main className="fixed inset-0 z-[100] overflow-y-auto bg-brand-surface text-brand-dark">
      <header className="sticky top-0 z-20 border-b border-brand-dark/10 bg-white/95">
        <div className="flex min-h-20 items-center justify-between gap-4 px-5 py-3 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Image src={logoUrl} alt="" width={56} height={56} unoptimized className="h-12 w-12 object-contain" />
            <div className="min-w-0"><p className="truncate font-display text-xl font-black">{locationName}</p><p className="text-xs font-bold uppercase text-brand-primary">AI Wellness Kiosk</p></div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={openCatalog} className="focus-ring inline-flex items-center gap-2 rounded-md px-3 py-2 font-bold text-brand-primary" title="Browse store"><ShoppingBag className="h-5 w-5" /><span className="hidden sm:inline">Shop</span></button>
            {tutorialEnabled ? <button onClick={() => setTutorialOpen(true)} className="focus-ring rounded-md p-3" title="How to use kiosk"><HelpCircle className="h-6 w-6" /></button> : null}
            {cartCount ? <button onClick={() => setStep("cart")} className="focus-ring relative rounded-md p-3" title="Cart"><ShoppingBag className="h-6 w-6" /><span className="absolute right-1 top-1 rounded-full bg-brand-primary px-1.5 text-xs text-white">{cartCount}</span></button> : null}
            <button onClick={() => document.documentElement.requestFullscreen?.()} className="focus-ring rounded-md p-3" title="Full screen"><Expand className="h-6 w-6" /></button>
            <button onClick={reset} className="focus-ring rounded-md p-3" title="Start over"><RotateCcw className="h-6 w-6" /></button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-[calc(100svh-80px)] max-w-6xl flex-col justify-center px-5 py-8 lg:px-10">
        {step === "welcome" ? (
          <section className="mx-auto max-w-3xl text-center">
            <Sparkles className="mx-auto h-14 w-14 text-brand-secondary" />
            <h1 className="mt-6 font-display text-5xl font-black sm:text-7xl">{welcomeTitle}</h1>
            <p className="mt-5 text-2xl font-bold text-brand-primary">{welcomePrompt}</p>
            <div className="mt-8 border border-brand-dark/15 bg-white p-5 text-left text-sm leading-6">
              <p className="font-bold">Before we begin</p>
              <p className="mt-2 text-brand-dark/70">{disclaimer} For emergencies, call 911.</p>
            </div>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button onClick={begin} className="focus-ring rounded-md bg-brand-primary px-8 py-5 text-xl font-black text-white">AI consultation</button>
              <button onClick={openCatalog} disabled={busy} className="focus-ring inline-flex items-center justify-center gap-2 rounded-md border-2 border-brand-primary px-8 py-5 text-xl font-black text-brand-primary disabled:opacity-50">
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShoppingBag className="h-5 w-5" />} Browse store
              </button>
            </div>
          </section>
        ) : null}

        {step === "goals" ? (
          <section>
            <h1 className="text-center font-display text-4xl font-black sm:text-6xl">What are we working on?</h1>
            <div className="mx-auto mt-9 grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {goals.map((item) => <button key={item} disabled={busy} onClick={() => chooseGoal(item)} className="focus-ring min-h-28 border-2 border-brand-primary bg-white p-5 text-xl font-black hover:bg-brand-primary hover:text-white">{item}</button>)}
            </div>
          </section>
        ) : null}

        {step === "consult" ? (
          <section className="mx-auto w-full max-w-3xl">
            <button onClick={() => setStep("goals")} className="focus-ring inline-flex items-center gap-2 font-bold text-brand-primary"><ArrowLeft className="h-5 w-5" /> Change goal</button>
            <p className="mt-8 text-sm font-black uppercase text-brand-accent">{goal}</p>
            <h1 className="mt-3 font-display text-4xl font-black sm:text-6xl">Tell me what’s going on.</h1>
            <p className="mt-4 text-lg text-brand-dark/65">Share your goal, how long it has been on your mind, and what you have already tried. Do not enter highly sensitive medical information.</p>
            <textarea autoFocus value={question} onChange={(event) => setQuestion(event.target.value)} rows={6} className="mt-7 w-full border-2 border-brand-dark/20 bg-white p-5 text-xl outline-none focus:border-brand-primary" placeholder="Type your question or use the microphone..." />
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={startVoice} className="focus-ring inline-flex items-center gap-2 rounded-md border-2 border-brand-primary px-5 py-4 font-bold text-brand-primary"><Mic className="h-5 w-5" /> {listening ? "Listening..." : "Speak"}</button>
              <button disabled={busy || !question.trim()} onClick={consult} className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-brand-primary px-6 py-4 text-lg font-black text-white disabled:opacity-50">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />} Get recommendations</button>
            </div>
          </section>
        ) : null}

        {step === "results" ? (
          <section>
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
              <div className="max-w-3xl"><p className="text-sm font-black uppercase text-brand-accent">Your educational recommendation</p><h1 className="mt-2 font-display text-4xl font-black sm:text-5xl">Let’s make it make sense.</h1><p className="mt-5 text-lg leading-8">{reply}</p></div>
              <button onClick={speak} className="focus-ring inline-flex w-fit items-center gap-2 rounded-md border border-brand-dark/15 bg-white px-4 py-3 font-bold"><Volume2 className="h-5 w-5" /> Read aloud</button>
            </div>
            {safetyNotice ? <p className="mt-5 border-l-4 border-brand-secondary bg-white p-4 text-sm font-bold">{safetyNotice}</p> : null}
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {recommendations.map((item) => item.product ? (
                <article key={item.productId} className="grid gap-5 bg-white p-5 shadow-sm sm:grid-cols-[130px_1fr]">
                  <div className="flex h-32 items-center justify-center overflow-hidden bg-brand-surface">{item.product.imageUrl ? <img src={item.product.imageUrl} alt="" className="h-full w-full object-contain" /> : <ShoppingBag className="h-10 w-10 text-brand-primary" />}</div>
                  <div><p className="text-xs font-black uppercase text-brand-primary">{item.product.category}</p><h2 className="mt-1 font-display text-2xl font-bold">{item.product.title}</h2><p className="mt-2 text-sm leading-6 text-brand-dark/70">{item.explanation}</p><div className="mt-4 flex items-center justify-between gap-3"><span className="text-xl font-black">${(item.product.priceCents / 100).toFixed(2)}</span><button onClick={() => add(item.product!)} className="focus-ring inline-flex items-center gap-2 rounded-md bg-brand-primary px-4 py-3 font-bold text-white"><Plus className="h-4 w-4" /> Add</button></div></div>
                </article>
              ) : null)}
            </div>
            <div className="mt-8 flex flex-wrap gap-3"><button onClick={() => setStep("share")} className="focus-ring inline-flex items-center gap-2 rounded-md border-2 border-brand-primary px-5 py-4 font-bold text-brand-primary"><Mail className="h-5 w-5" /> Save or send</button><button onClick={openCatalog} className="focus-ring inline-flex items-center gap-2 rounded-md border-2 border-brand-dark px-5 py-4 font-bold"><ShoppingBag className="h-5 w-5" /> Browse all products</button>{cartCount ? <button onClick={() => setStep("cart")} className="focus-ring inline-flex items-center gap-2 rounded-md bg-brand-dark px-6 py-4 font-bold text-white"><ShoppingBag className="h-5 w-5" /> View cart ({cartCount})</button> : null}</div>
          </section>
        ) : null}

        {step === "catalog" ? (
          <section>
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-black uppercase text-brand-accent">{locationName}</p>
                <h1 className="mt-2 font-display text-4xl font-black sm:text-5xl">Shop all products</h1>
                <p className="mt-3 text-brand-dark/65">In-store items are available now. Out-of-stock items can still be ordered for fulfillment.</p>
              </div>
              <label className="flex items-center gap-3 border border-brand-dark/20 bg-white px-4 py-3 sm:w-80">
                <Search className="h-5 w-5 text-brand-dark/45" />
                <input value={catalogQuery} onChange={(event) => setCatalogQuery(event.target.value)} placeholder="Search products" className="min-w-0 flex-1 bg-transparent outline-none" />
              </label>
            </div>
            <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
              {catalogCategories.map((category) => (
                <button key={category} onClick={() => setCatalogCategory(category)} className={`focus-ring shrink-0 rounded-md px-4 py-2 text-sm font-bold ${catalogCategory === category ? "bg-brand-primary text-white" : "border border-brand-dark/15 bg-white"}`}>{category}</button>
              ))}
            </div>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {filteredCatalog.map((product) => (
                <article key={product.id} className="flex min-w-0 flex-col bg-white p-3 shadow-sm sm:p-4">
                  <div className="flex aspect-square items-center justify-center overflow-hidden bg-brand-surface">
                    {product.imageUrl ? <img src={product.imageUrl} alt="" className="h-full w-full object-contain" /> : <ShoppingBag className="h-9 w-9 text-brand-primary" />}
                  </div>
                  <p className="mt-3 truncate text-xs font-black uppercase text-brand-primary">{product.category}</p>
                  <h2 className="mt-1 line-clamp-2 min-h-10 font-display text-base font-bold leading-5 sm:text-xl sm:leading-6">{product.title}</h2>
                  <p className={`mt-2 text-xs font-bold ${product.inventoryAvailable > 0 ? "text-green-700" : "text-brand-accent"}`}>
                    {product.inventoryAvailable > 0 ? `${product.inventoryAvailable} available in store` : "Available to order"}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <span className="font-black sm:text-lg">${(product.priceCents / 100).toFixed(2)}</span>
                    <button onClick={() => add(product)} className="focus-ring inline-flex items-center gap-1 rounded-md bg-brand-primary px-3 py-2 text-xs font-bold text-white sm:text-sm"><Plus className="h-4 w-4" /> Add</button>
                  </div>
                </article>
              ))}
            </div>
            {!filteredCatalog.length ? <p className="mt-8 bg-white p-6 text-center text-brand-dark/60">No products match that search.</p> : null}
          </section>
        ) : null}

        {step === "share" ? <SharePanel sessionId={sessionId} apiBasePath={apiBasePath} onBack={() => setStep("results")} /> : null}

        {step === "cart" ? (
          <section className="mx-auto w-full max-w-3xl">
            <button onClick={openCatalog} className="focus-ring inline-flex items-center gap-2 font-bold text-brand-primary"><ArrowLeft className="h-5 w-5" /> Continue shopping</button>
            <h1 className="mt-6 font-display text-5xl font-black">Your cart</h1>
            <div className="mt-7 divide-y divide-brand-dark/10 bg-white px-5">
              {Object.values(cart).map((item) => <div key={item.product.id} className="flex items-center justify-between gap-4 py-5"><div><p className="font-bold">{item.product.title}</p><p className="text-sm text-brand-dark/60">${(item.product.priceCents / 100).toFixed(2)} each · {item.product.inventoryAvailable > 0 ? "In store" : "Order fulfillment"}</p></div><div className="flex items-center gap-3"><button onClick={() => adjust(item.product.id, -1)} className="focus-ring rounded p-2"><Minus /></button><span className="min-w-8 text-center text-xl font-black">{item.quantity}</span><button onClick={() => adjust(item.product.id, 1)} className="focus-ring rounded p-2"><Plus /></button></div></div>)}
            </div>
            <div className="mt-6 flex items-center justify-between text-2xl font-black"><span>Total</span><span>${(cartTotal / 100).toFixed(2)}</span></div>
            <button disabled={busy || !cartCount} onClick={checkout} className="focus-ring mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-primary px-6 py-5 text-xl font-black text-white disabled:opacity-50">{busy ? <Loader2 className="animate-spin" /> : <ShoppingBag />} Continue to secure checkout</button>
          </section>
        ) : null}

        {message ? <p className="mx-auto mt-6 max-w-3xl text-center font-bold text-red-700">{message}</p> : null}
      </div>
      {tutorialOpen ? (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 p-5">
          <section className="w-full max-w-xl bg-white p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-black uppercase text-brand-primary">Kiosk tutorial · {tutorialStep + 1} of {tutorialSteps.length}</p><h2 className="mt-2 font-display text-4xl font-black">{tutorialSteps[tutorialStep].title}</h2></div>
              <button onClick={() => closeTutorial()} title="Close tutorial" className="focus-ring p-2"><X className="h-6 w-6" /></button>
            </div>
            <div className="mt-7 flex h-32 items-center justify-center bg-brand-surface">{tutorialSteps[tutorialStep].icon}</div>
            <p className="mt-6 text-lg leading-8 text-brand-dark/75">{tutorialSteps[tutorialStep].body}</p>
            <button onClick={speakTutorial} className="focus-ring mt-5 inline-flex items-center gap-2 rounded-md border border-brand-dark/15 px-4 py-3 font-bold"><Volume2 className="h-5 w-5" />Have AI read this</button>
            <div className="mt-7 flex justify-between gap-3">
              <button disabled={tutorialStep === 0} onClick={() => setTutorialStep((step) => step - 1)} className="focus-ring inline-flex items-center gap-2 rounded-md px-4 py-3 font-bold disabled:opacity-30"><ChevronLeft className="h-5 w-5" />Back</button>
              {tutorialStep < tutorialSteps.length - 1 ? <button onClick={() => setTutorialStep((step) => step + 1)} className="focus-ring inline-flex items-center gap-2 rounded-md bg-brand-primary px-5 py-3 font-bold text-white">Next<ChevronRight className="h-5 w-5" /></button> : <button onClick={() => closeTutorial(true)} className="focus-ring rounded-md bg-brand-primary px-5 py-3 font-bold text-white">Start using kiosk</button>}
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}

function SharePanel({ sessionId, apiBasePath, onBack }: { sessionId: string; apiBasePath: string; onBack: () => void }) {
  const [channel, setChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [destination, setDestination] = useState("");
  const [name, setName] = useState("");
  const [createProfile, setCreateProfile] = useState(true);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true); setStatus("");
    const response = await fetch(`${apiBasePath}/share`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, channel, destination, name, createProfile }) });
    const payload = (await response.json()) as { message?: string; error?: string };
    setBusy(false); setStatus(response.ok ? payload.message || "Saved." : payload.error || "Unable to save.");
  }
  return <section className="mx-auto w-full max-w-2xl"><button onClick={onBack} className="focus-ring inline-flex items-center gap-2 font-bold text-brand-primary"><ArrowLeft className="h-5 w-5" /> Back</button><h1 className="mt-6 font-display text-5xl font-black">Keep your recommendations</h1><div className="mt-7 bg-white p-6"><div className="grid grid-cols-2 gap-2"><button onClick={() => setChannel("EMAIL")} className={`focus-ring p-4 font-bold ${channel === "EMAIL" ? "bg-brand-primary text-white" : "bg-brand-surface"}`}><Mail className="mx-auto mb-2" /> Email</button><button onClick={() => setChannel("SMS")} className={`focus-ring p-4 font-bold ${channel === "SMS" ? "bg-brand-primary text-white" : "bg-brand-surface"}`}><Smartphone className="mx-auto mb-2" /> Text</button></div><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name (optional)" className="mt-5 w-full border border-brand-dark/20 p-4" /><input value={destination} onChange={(event) => setDestination(event.target.value)} type={channel === "EMAIL" ? "email" : "tel"} placeholder={channel === "EMAIL" ? "Email address" : "Mobile number"} className="mt-3 w-full border border-brand-dark/20 p-4" />{channel === "EMAIL" ? <label className="mt-4 flex items-center gap-3"><input type="checkbox" checked={createProfile} onChange={(event) => setCreateProfile(event.target.checked)} /><span>Create a customer profile for future visits</span></label> : null}<button onClick={send} disabled={busy || !destination} className="focus-ring mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-primary p-4 font-black text-white disabled:opacity-50">{busy ? <Loader2 className="animate-spin" /> : <Check />} Save and send</button>{status ? <p className="mt-4 font-bold">{status}</p> : null}</div></section>;
}

type SpeechRecognitionLike = {
  lang: string; interimResults: boolean;
  onstart: () => void; onend: () => void; onerror: () => void;
  onresult: (event: { results: ArrayLike<{ [index: number]: { transcript: string } }> }) => void;
  start: () => void;
};

const tutorialSteps = [
  { title: "Choose how to begin", body: "Start with the AI consultation when you want help choosing products, or tap Shop to browse every product in the store.", icon: <Sparkles className="h-14 w-14 text-brand-primary" /> },
  { title: "Talk or type", body: "Select a wellness goal, then speak or type what you want support with. The AI provides educational guidance and does not diagnose medical conditions.", icon: <Mic className="h-14 w-14 text-brand-primary" /> },
  { title: "Build your cart", body: "Add recommended products or browse the full store. Products not currently on the shelf remain available to order.", icon: <ShoppingBag className="h-14 w-14 text-brand-primary" /> },
  { title: "Review and checkout", body: "Open the cart to change quantities and review whether each item is in store or requires fulfillment. Then continue to secure payment.", icon: <Check className="h-14 w-14 text-brand-primary" /> },
  { title: "Save your plan", body: "You can email or text your recommendations and optionally create a customer profile for future visits. Avoid entering highly sensitive medical information.", icon: <Smartphone className="h-14 w-14 text-brand-primary" /> }
];
