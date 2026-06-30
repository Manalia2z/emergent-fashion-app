import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Coins, LogOut, Images, Sparkles, User2, Gift } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import ReferralDialog from "@/components/ReferralDialog";

export default function Header({ onBuyCredits }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showRef, setShowRef] = React.useState(false);

  const doLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-pearl/70 border-b border-neutral-200/60">
      <div className="max-w-6xl mx-auto px-5 md:px-12 py-3.5 flex items-center justify-between gap-3">
        <Link to="/dashboard" className="flex items-center gap-2 shrink-0">
          <span className="font-heading italic text-xl md:text-2xl tracking-tight">StyleCraft</span>
          <span className="text-[10px] tracking-[0.2em] uppercase text-gold-text bg-gold/10 border border-gold/30 px-1.5 py-0.5 rounded hidden sm:inline">
            AI
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          <Link
            to="/dashboard"
            data-testid="nav-studio"
            className={`px-3 py-1.5 rounded-full transition ${location.pathname === "/dashboard" ? "bg-ink text-white" : "hover:bg-neutral-100"}`}
          >
            <Sparkles className="h-3.5 w-3.5 inline mr-1" /> Studio
          </Link>
          <Link
            to="/gallery"
            data-testid="nav-gallery"
            className={`px-3 py-1.5 rounded-full transition ${location.pathname === "/gallery" ? "bg-ink text-white" : "hover:bg-neutral-100"}`}
          >
            <Images className="h-3.5 w-3.5 inline mr-1" /> Gallery
          </Link>
          <Link
            to="/profile"
            data-testid="nav-profile"
            className={`px-3 py-1.5 rounded-full transition ${location.pathname === "/profile" ? "bg-ink text-white" : "hover:bg-neutral-100"}`}
          >
            <User2 className="h-3.5 w-3.5 inline mr-1" /> Profile
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <button
            data-testid="referral-btn"
            onClick={() => setShowRef(true)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-neutral-200 hover:border-ink text-sm transition"
            title="Refer & earn"
          >
            <Gift className="h-3.5 w-3.5 text-gold" /> Refer
          </button>
          <button
            data-testid="credit-badge"
            onClick={onBuyCredits}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold/10 border border-gold/30 text-gold-text font-medium text-sm hover:bg-gold/20 transition"
          >
            <Coins className="h-4 w-4" /> {user?.credits ?? 0}
          </button>
          {user?.picture && (
            <img
              src={user.picture}
              alt={user.name}
              className="h-9 w-9 rounded-full object-cover border border-neutral-200"
            />
          )}
          <button
            data-testid="logout-btn"
            onClick={doLogout}
            title="Logout"
            className="h-9 w-9 rounded-full border border-neutral-200 hover:border-ink flex items-center justify-center text-neutral-600 hover:text-ink transition"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* mobile bottom tabs */}
      <div className="md:hidden border-t border-neutral-200/60 bg-pearl/70">
        <div className="max-w-6xl mx-auto px-5 flex">
          <Link
            to="/dashboard"
            className={`flex-1 text-center text-sm py-2 ${location.pathname === "/dashboard" ? "text-ink font-medium" : "text-neutral-500"}`}
          >
            Studio
          </Link>
          <Link
            to="/gallery"
            className={`flex-1 text-center text-sm py-2 ${location.pathname === "/gallery" ? "text-ink font-medium" : "text-neutral-500"}`}
          >
            Gallery
          </Link>
        </div>
      </div>
      <ReferralDialog open={showRef} onOpenChange={setShowRef} />
    </header>
  );
}
