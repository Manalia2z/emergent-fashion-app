import React from "react";
import { Link } from "react-router-dom";

const LOGO = "https://customer-assets.emergentagent.com/job_style-craft-ai-2/artifacts/ljdw5v9c_Manalilogo.jpg";

export default function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-pearl/80 mt-12">
      <div className="max-w-6xl mx-auto px-6 md:px-12 py-10 grid md:grid-cols-3 gap-8 items-start">
        <div>
          <div className="font-heading italic text-2xl">StyleCraft</div>
          <p className="text-sm text-neutral-600 mt-2 max-w-xs">
            For students, fabric shoppers, and anyone holding a beautiful textile and wondering, "what could this become?"
          </p>
        </div>

        <div className="flex flex-col gap-2 text-sm">
          <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-1">Legal</div>
          <Link to="/terms" data-testid="footer-terms" className="text-neutral-700 hover:text-ink">Terms &amp; Conditions</Link>
          <Link to="/privacy" data-testid="footer-privacy" className="text-neutral-700 hover:text-ink">Privacy Policy</Link>
        </div>

        <div className="md:text-right">
          <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">Crafted by</div>
          <a
            href="https://manalitech.com"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="footer-mrd-link"
            className="inline-flex items-center gap-3 hover:opacity-80 transition"
          >
            <img src={LOGO} alt="MRD by Manalitech" className="h-12 w-12 object-contain rounded" />
            <div className="text-left">
              <div className="text-sm font-medium">Made by Manali</div>
              <div className="text-xs text-neutral-500">manalitech.com</div>
            </div>
          </a>
        </div>
      </div>
      <div className="border-t border-neutral-200/70 py-4 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} StyleCraft AI · All rights reserved.
      </div>
    </footer>
  );
}
