import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Sparkles, ArrowRight, ScissorsLineDashed, ImagePlus, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import Footer from "@/components/Footer";

const FEATURES = [
  { icon: ImagePlus, title: "Upload your fabric", body: "Drop a photo of any material, print, or pattern. We'll build outfits around it." },
  { icon: ScissorsLineDashed, title: "Tailor every detail", body: "Pick gender, style, sleeves & neckline — or hit Surprise Me for a wild card." },
  { icon: Sparkles, title: "Five looks. Instantly.", body: "Editorial-quality renders, generated in seconds. Save your favourites." },
];

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      try { sessionStorage.setItem("ref_code", ref); } catch { /* ignore */ }
    }
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen relative overflow-hidden grain">
      {/* nav */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-pearl/70 border-b border-neutral-200/60">
        <div className="max-w-6xl mx-auto px-6 md:px-12 py-4 flex items-center justify-between">
          <a className="flex items-center gap-2" href="/">
            <span className="font-heading italic text-2xl tracking-tight">StyleCraft</span>
            <span className="text-[10px] tracking-[0.2em] uppercase text-gold-text bg-gold/10 border border-gold/30 px-1.5 py-0.5 rounded">
              AI
            </span>
          </a>
          {user ? (
            <Button
              data-testid="nav-open-dashboard"
              onClick={() => navigate("/dashboard")}
              className="rounded-full bg-ink text-white hover:bg-neutral-800"
            >
              Open Studio <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Button
              data-testid="nav-signin-btn"
              onClick={handleLogin}
              variant="outline"
              className="rounded-full border-ink/20 hover:border-ink"
            >
              Sign in
            </Button>
          )}
        </div>
      </nav>

      {/* hero */}
      <section className="max-w-6xl mx-auto px-6 md:px-12 pt-16 md:pt-28 pb-20 grid md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-7 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-gold-text text-xs tracking-[0.15em] uppercase mb-6">
            <Sparkles className="h-3.5 w-3.5" /> Couture, powered by AI
          </div>
          <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-tight text-balance">
            Your fabric.
            <br />
            <span className="italic text-gold-text">Reimagined</span> as fashion.
          </h1>
          <p className="mt-6 text-lg text-neutral-600 max-w-xl leading-relaxed">
            Upload any material — silk, denim, block print, brocade — and StyleCraft
            tailors four magazine-worthy outfits around it in seconds. Perfect for
            students, fabric shoppers, and tailors who want to see the outfit
            before they make it.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {user ? (
              <Button
                data-testid="hero-open-studio"
                onClick={() => navigate("/dashboard")}
                className="rounded-full bg-ink text-white text-base px-8 py-6 hover:bg-neutral-800 active:scale-[0.98] transition-transform shadow-xl"
              >
                Open Studio <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button
                data-testid="hero-signin-btn"
                onClick={handleLogin}
                className="rounded-full bg-ink text-white text-base px-8 py-6 hover:bg-neutral-800 active:scale-[0.98] transition-transform shadow-xl"
              >
                Continue with Google <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
            <div className="flex items-center gap-2 text-sm text-neutral-500">
              <Coins className="h-4 w-4 text-gold" />
              <span>10 free credits on signup</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 relative animate-fade-in-up [animation-delay:120ms] opacity-0">
          <div className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-neutral-200 shadow-2xl">
            <img
              alt="Editorial fashion"
              src="https://images.unsplash.com/photo-1601597565151-70c4020dc0e1?auto=format&fit=crop&w=1200&q=80"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-md rounded-xl p-3 flex items-center gap-3 border border-white/60">
              <img
                alt="fabric"
                src="https://images.unsplash.com/photo-1582609978967-7857a3fa93d8?auto=format&fit=crop&w=200&q=80"
                className="h-12 w-12 rounded-lg object-cover"
              />
              <div className="text-xs leading-snug">
                <div className="uppercase tracking-[0.15em] text-[10px] text-neutral-500">From your fabric</div>
                <div className="font-medium text-ink">Saree silk, indigo block</div>
              </div>
              <Sparkles className="ml-auto h-5 w-5 text-gold" />
            </div>
          </div>
        </div>
      </section>

      {/* features */}
      <section className="max-w-6xl mx-auto px-6 md:px-12 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="p-7 rounded-2xl border border-neutral-200 bg-white/70 backdrop-blur-sm hover:border-ink transition-colors animate-fade-in-up opacity-0"
              style={{ animationDelay: `${200 + i * 100}ms` }}
              data-testid={`feature-${i}`}
            >
              <div className="h-11 w-11 rounded-full bg-ink text-white flex items-center justify-center mb-5">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-heading text-xl mb-2">{f.title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* pricing teaser */}
      <section className="max-w-6xl mx-auto px-6 md:px-12 pb-24">
        <div className="rounded-3xl border border-neutral-200 bg-gradient-to-br from-white to-neutral-50 p-10 md:p-16 text-center">
          <h2 className="font-heading text-3xl sm:text-4xl mb-3">Pay only for what you create</h2>
          <p className="text-neutral-600 mb-8 max-w-xl mx-auto">
            Each generation costs 3 credits and produces 4 looks. Start free, top up when inspired.
          </p>
          <div className="grid sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {[
              { c: 100, p: 300, label: "Starter" },
              { c: 250, p: 790, label: "Creator", featured: true },
              { c: 500, p: 1200, label: "Studio" },
            ].map((pk) => (
              <div
                key={pk.c}
                className={`p-6 rounded-2xl border text-left ${pk.featured ? "border-ink bg-ink text-white" : "border-neutral-200 bg-white"}`}
              >
                <div className={`text-xs tracking-[0.15em] uppercase mb-1 ${pk.featured ? "text-gold" : "text-neutral-500"}`}>
                  {pk.label}
                </div>
                <div className="font-heading text-3xl">{pk.c} <span className="text-base align-baseline opacity-70">credits</span></div>
                <div className={`mt-1 text-sm ${pk.featured ? "text-neutral-300" : "text-neutral-500"}`}>₹{pk.p}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
