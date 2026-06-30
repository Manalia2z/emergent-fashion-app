import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Privacy() {
  return (
    <div className="min-h-screen flex flex-col grain">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-6 md:px-12 py-12">
        <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Legal</div>
        <h1 className="font-heading text-4xl mb-6">Privacy Policy</h1>
        <div className="prose prose-neutral max-w-none text-neutral-700 space-y-4 text-sm leading-relaxed">
          <p><strong>What we collect.</strong> When you sign in with Google we store your name, email, profile picture, and an opaque session token. Optionally you may add a phone number from the Profile page.</p>
          <p><strong>Your uploads.</strong> Fabric photos are sent to our AI provider (Google Gemini) to generate outfit renders. We do not store the original fabric image after generation; we only retain generated outputs in your gallery.</p>
          <p><strong>Generated images.</strong> Stored only for your account so you can view them in the Gallery. You can request deletion any time.</p>
          <p><strong>Payments.</strong> Razorpay processes payments. We store only your order id, payment id, amount, and credit pack purchased.</p>
          <p><strong>Cookies.</strong> We set a single httpOnly session cookie to keep you logged in. No tracking cookies.</p>
          <p><strong>Sharing.</strong> We do not sell your data. We share with sub-processors (Google Gemini, Razorpay) strictly to provide the service.</p>
          <p><strong>Contact.</strong> Privacy questions: <a href="https://manalitech.com" className="underline">manalitech.com</a>.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
