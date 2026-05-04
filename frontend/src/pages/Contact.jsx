import { MarketingLayout } from "../components/marketing/Layout.jsx";

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL || "nalbants2001@gmail.com";

export default function Contact() {
  return (
    <MarketingLayout>
      <section className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-4xl font-black tracking-tighter italic">Contact</h1>
        <p className="mt-4 text-slate-400">
          Reach the operator directly. Replies usually within 48 hours.
        </p>
        <p className="mt-12 font-mono text-lg">
          <a
            className="text-blue-400 hover:underline underline-offset-4"
            href={`mailto:${CONTACT}`}
          >
            {CONTACT}
          </a>
        </p>
      </section>
    </MarketingLayout>
  );
}
