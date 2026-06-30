import React, { useState } from "react";
import { toast } from "sonner";
import { User2, Phone, Mail, Save, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BuyCreditsDialog from "@/components/BuyCreditsDialog";
import AvatarEditor from "@/components/AvatarEditor";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function Profile() {
  const { user, setUser, refresh } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [showBuy, setShowBuy] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch("/profile", { name: name.trim(), phone: phone.trim() });
      setUser(data);
      await refresh();
      toast.success("Profile updated");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen grain flex flex-col">
      <Header onBuyCredits={() => setShowBuy(true)} />
      <main className="flex-1 max-w-3xl mx-auto w-full px-5 md:px-12 pt-10 pb-16 space-y-8">
        <div>
          <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Account</div>
          <h2 className="font-heading text-4xl mb-8">Your profile</h2>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-4">
              {user?.picture ? (
                <img src={user.picture} alt="" className="h-16 w-16 rounded-full object-cover border" />
              ) : (
                <div className="h-16 w-16 rounded-full bg-neutral-200 flex items-center justify-center text-2xl font-heading">
                  {(user?.name || "?").charAt(0)}
                </div>
              )}
              <div>
                <div className="font-medium">{user?.email}</div>
                <div className="text-xs text-neutral-500 mt-0.5">Signed in via Google</div>
              </div>
            </div>

            <Field icon={User2} label="Full name" value={name} onChange={setName} testId="profile-name" placeholder="Your name" />
            <Field icon={Phone} label="Phone (optional)" value={phone} onChange={setPhone} testId="profile-phone" placeholder="+91…" />
            <Field icon={Mail} label="Email" value={user?.email || ""} disabled testId="profile-email" />

            <Button
              data-testid="profile-save-btn"
              onClick={save}
              disabled={saving}
              className="rounded-full bg-ink text-white hover:bg-neutral-800 px-6"
            >
              <Save className="h-4 w-4 mr-2" /> {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>

        {/* Avatar section */}
        <div>
          <div className="text-xs tracking-[0.2em] uppercase text-gold-text mb-1 flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Create your avatar
          </div>
          <h3 className="font-heading text-3xl mb-3">Be the model</h3>
          <p className="text-sm text-neutral-600 mb-5 max-w-xl">
            Add a few clear face photos and optional details. When the &ldquo;Use my avatar&rdquo; toggle is on,
            generated outfits will be rendered on <span className="italic">you</span> — preserving your face, skin tone and body shape.
          </p>
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 md:p-8">
            <AvatarEditor
              initial={user?.avatar || {}}
              onSaved={(fresh) => { setUser(fresh); refresh(); }}
            />
          </div>
        </div>
      </main>
      <Footer />
      <BuyCreditsDialog open={showBuy} onOpenChange={setShowBuy} />
    </div>
  );
}

function Field({ icon: Icon, label, value, onChange, disabled, placeholder, testId }) {
  return (
    <div>
      <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">{label}</div>
      <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${disabled ? "bg-neutral-50 border-neutral-200" : "bg-white border-neutral-300 focus-within:border-ink"}`}>
        <Icon className="h-4 w-4 text-neutral-400 shrink-0" />
        <input
          data-testid={testId}
          type="text"
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          disabled={disabled}
          placeholder={placeholder}
          className="flex-1 bg-transparent outline-none text-sm disabled:text-neutral-500"
        />
      </div>
    </div>
  );
}
