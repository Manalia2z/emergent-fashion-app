import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Coins, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const loadRazorpay = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

export default function BuyCreditsDialog({ open, onOpenChange }) {
  const { user, refresh } = useAuth();
  const [packs, setPacks] = useState([]);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    if (!open) return;
    api.get("/payments/packs").then(({ data }) => setPacks(data.packs)).catch(() => {});
  }, [open]);

  const purchase = async (pack) => {
    setBusy(pack.id);
    const ok = await loadRazorpay();
    if (!ok) {
      toast.error("Could not load Razorpay");
      setBusy(null);
      return;
    }
    try {
      const { data } = await api.post("/payments/create-order", { pack_id: pack.id });
      const rzp = new window.Razorpay({
        key: data.razorpay_key_id,
        amount: data.amount,
        currency: data.currency,
        name: "StyleCraft AI",
        description: `${pack.credits} credits · ${pack.label}`,
        order_id: data.order_id,
        prefill: { name: data.user.name, email: data.user.email },
        theme: { color: "#0F0F0F" },
        handler: async (resp) => {
          try {
            const { data: v } = await api.post("/payments/verify", {
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            toast.success(`+${v.added} credits added · You now have ${v.credits}`);
            await refresh();
            onOpenChange(false);
          } catch (e) {
            toast.error("Payment verification failed");
          }
        },
        modal: { ondismiss: () => setBusy(null) },
      });
      rzp.open();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not start payment");
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="buy-credits-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-3xl">Top up your credits</DialogTitle>
          <DialogDescription>
            Each generation costs 2 credits and produces 5 looks. You currently have{" "}
            <span className="font-semibold text-ink">{user?.credits ?? 0}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="grid sm:grid-cols-3 gap-4 mt-4">
          {packs.map((p, i) => {
            const featured = i === 1;
            return (
              <button
                key={p.id}
                data-testid={`buy-pack-${p.id}`}
                disabled={!!busy}
                onClick={() => purchase(p)}
                className={`text-left p-5 rounded-2xl border transition relative
                  ${featured ? "border-ink bg-ink text-white" : "border-neutral-200 bg-white hover:border-ink"}
                  ${busy ? "opacity-60 cursor-wait" : ""}`}
              >
                {featured && (
                  <div className="absolute -top-2 right-3 text-[10px] tracking-[0.15em] uppercase bg-gold text-ink px-2 py-0.5 rounded-full">
                    Best value
                  </div>
                )}
                <div className={`text-xs uppercase tracking-[0.15em] mb-2 ${featured ? "text-gold" : "text-neutral-500"}`}>
                  {p.label}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <Coins className={`h-5 w-5 ${featured ? "text-gold" : "text-gold-text"}`} />
                  <span className="font-heading text-3xl">{p.credits}</span>
                  <span className={`text-sm ${featured ? "text-neutral-300" : "text-neutral-500"}`}>credits</span>
                </div>
                <div className={`mt-2 text-base ${featured ? "text-neutral-200" : "text-neutral-700"}`}>
                  ₹{p.price_inr}
                </div>
                <div className={`mt-4 text-xs flex items-center gap-1 ${featured ? "text-gold" : "text-gold-text"}`}>
                  {busy === p.id ? (
                    <><Loader2 className="h-3 w-3 animate-spin" /> Opening…</>
                  ) : (
                    <><Check className="h-3 w-3" /> Instant top-up</>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-neutral-500 mt-2">
          Secure payments via Razorpay · UPI, Cards, Netbanking, Wallets.
        </p>
      </DialogContent>
    </Dialog>
  );
}
