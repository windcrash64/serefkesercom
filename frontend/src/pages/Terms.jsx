import { MarketingLayout } from "../components/marketing/Layout.jsx";

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL || "nalbants2001@gmail.com";

export default function Terms() {
  return (
    <MarketingLayout>
      <article className="mx-auto max-w-3xl px-6 py-16 text-slate-200 leading-relaxed">
        <h1 className="text-4xl font-black tracking-tighter italic mb-2">Terms of Service</h1>
        <p className="text-slate-500 text-sm mb-12">Last updated: 2026-05-04</p>

        <Section title="Service description">
          <p>
            serefkeser.com generates short-form videos using third-party AI providers (OpenAI,
            Stability AI, ElevenLabs) and, optionally, uploads them to YouTube via the user's
            authorization. The service is provided as-is without warranty.
          </p>
        </Section>

        <Section title="Acceptable use">
          <p>You agree not to use the service to:</p>
          <ul className="list-disc pl-6 mt-3 space-y-2">
            <li>Generate content that infringes copyright, trademarks, or other intellectual property.</li>
            <li>Impersonate any person or entity.</li>
            <li>Generate sexually explicit, harassing, defamatory, or unlawful content.</li>
            <li>Circumvent rate limits or attempt automated, programmatic access without permission.</li>
          </ul>
        </Section>

        <Section title="Liability">
          <p>
            The service is provided "as is." The operator is not liable for damages arising from
            use of the service, including downtime, inaccurate AI output, or third-party API
            failures. You are responsible for compliance with YouTube's Terms of Service and for
            any content you publish.
          </p>
        </Section>

        <Section title="Governing law">
          <p>These terms are governed by the laws of the Republic of Türkiye.</p>
        </Section>

        <Section title="Contact">
          <p>
            Questions:{" "}
            <a className="text-blue-400 hover:underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.
          </p>
        </Section>
      </article>
    </MarketingLayout>
  );
}

function Section({ title, children }) {
  return (
    <section className="mb-10">
      <h2 className="text-xl font-black uppercase tracking-tighter italic mb-4 text-blue-400">{title}</h2>
      {children}
    </section>
  );
}
