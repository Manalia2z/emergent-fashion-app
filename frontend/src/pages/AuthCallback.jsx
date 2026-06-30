import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function AuthCallback() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hasProcessed = useRef(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = location.hash || window.location.hash;
    const m = hash.match(/session_id=([^&]+)/);
    const sessionId = m ? m[1] : null;
    if (!sessionId) {
      setError("Missing session id");
      return;
    }

    (async () => {
      try {
        let referral_code = null;
        try { referral_code = sessionStorage.getItem("ref_code") || null; } catch { /* ignore */ }
        const { data } = await api.post("/auth/session", { session_id: sessionId, referral_code });
        try { sessionStorage.removeItem("ref_code"); } catch { /* ignore */ }
        await refresh();
        navigate("/dashboard", { replace: true, state: { user: data.user } });
      } catch (e) {
        console.error(e);
        setError("Sign-in failed. Please try again.");
        setTimeout(() => navigate("/", { replace: true }), 1500);
      }
    })();
  }, [location.hash, navigate, refresh]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="font-heading italic text-3xl mb-3">StyleCraft</div>
        <div className="text-sm tracking-[0.25em] uppercase text-neutral-500 animate-pulse">
          {error || "Tailoring your session…"}
        </div>
      </div>
    </div>
  );
}
