import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Terms() {
  return (
    <div className="min-h-screen flex flex-col grain">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-6 md:px-12 py-12">
        <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Legal</div>
        <h1 className="font-heading text-4xl mb-6">Terms &amp; Conditions</h1>
        <div className="prose prose-neutral max-w-none text-neutral-700 space-y-4 text-sm leading-relaxed">
          <p><strong>1. Service.</strong> StyleCraft AI generates fashion design renders from user-supplied fabric or pattern images. Outputs are AI-generated and provided as creative references, not finished products.</p>
          <p><strong>2. Credits.</strong> New accounts receive 10 free credits. Each generation consumes 2 credits and returns up to 4 images. Credit packs are non-refundable except where required by law.</p>
          <p><strong>3. Acceptable use.</strong> Do not upload images you do not own or have permission to use. Do not generate sexual, hateful, or harmful content. We may suspend accounts at our discretion for abuse.</p>
          <p><strong>4. Intellectual property.</strong> You retain rights to images you upload. You may use generated images for personal and commercial design exploration, subject to applicable law. Underlying model providers (Google Gemini) have separate terms.</p>
          <p><strong>5. Payments.</strong> Payments are processed by Razorpay; we do not store card details.</p>
          <p><strong>6. Disclaimers.</strong> Service is provided "as-is" without warranties. We are not liable for indirect or consequential damages.</p>
          <p><strong>7. Contact.</strong> Built by Manalitech. Reach out at <a href="https://manalitech.com" className="underline">manalitech.com</a>.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
