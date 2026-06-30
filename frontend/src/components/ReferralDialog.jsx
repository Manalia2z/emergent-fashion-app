import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Copy, Gift, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

export default function ReferralDialog({ open, onOpenChange }) {
  const [info, setInfo] = useState(null);
  const link = info?.ref_code ? `${window.location.origin}/?ref=${info.ref_code}` : "";

  useEffect(() => {
    if (!open) return;
    api.get("/referral/me").then(({ data }) => setInfo(data)).catch(() => {});
  }, [open]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Copy failed"); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="referral-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-3xl flex items-center gap-2"><Gift className="h-6 w-6 text-gold" /> Refer &amp; earn</DialogTitle>
          <DialogDescription>
            Share your link. When a friend signs in with Google, you both win — they get 20 starter credits and you get <strong>{info?.bonus_per_referral ?? 10}</strong>.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-1">Your referral link</div>
              <div className="font-mono text-xs break-all" data-testid="referral-link">{link || "—"}</div>
            </div>
            <button
              data-testid="copy-referral-btn"
              onClick={copy}
              className="shrink-0 h-10 w-10 rounded-full bg-ink text-white flex items-center justify-center hover:bg-neutral-800"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center gap-3 text-sm text-neutral-600">
            <Users className="h-4 w-4 text-gold" />
            <span><strong>{info?.referrals ?? 0}</strong> friends joined via your link</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
