import { MarketingLayout } from "../components/marketing/Layout.jsx";

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL || "nalbants2001@gmail.com";

export default function Privacy() {
  return (
    <MarketingLayout>
      <article className="mx-auto max-w-3xl px-6 py-16 text-slate-200 leading-relaxed">
        <h1 className="text-4xl font-black tracking-tighter italic mb-2">Privacy Policy</h1>
        <p className="text-slate-500 text-sm mb-12">Last updated: 2026-05-04</p>

        <Section title="What this is">
          <p>
            serefkeser.com ("the service") is an AI tool that generates short-form videos and,
            optionally, uploads them to YouTube on the user's behalf. This page explains what data
            the service collects and how it is used.
          </p>
        </Section>

        <Section title="Data we collect">
          <ul className="list-disc pl-6 space-y-3">
            <li>
              <strong>Prompts and generated artifacts.</strong> Text prompts you submit and the
              scripts, images, audio, and videos produced. Held in volatile memory and on a
              temporary disk during processing; deleted within 7 days.
            </li>
            <li>
              <strong>YouTube OAuth access token.</strong> If you connect a YouTube account, Google
              issues us a short-lived access token used only for the upload you triggered. We do
              not store or persist YouTube tokens server-side.
            </li>
            <li>
              <strong>Server logs.</strong> Standard request logs (IP, path, status, timestamp)
              kept up to 30 days for abuse prevention.
            </li>
            <li>
              <strong>Firebase Authentication.</strong> Anonymous Firebase sessions are used to
              gate the YouTube OAuth popup. No personal data is stored beyond the standard Firebase
              auth record.
            </li>
          </ul>
        </Section>

        <Section title="How we use it">
          <ul className="list-disc pl-6 space-y-2">
            <li>To run the AI pipeline you requested (OpenAI, Stability AI, ElevenLabs).</li>
            <li>To upload videos to YouTube when you ask us to.</li>
            <li>To prevent abuse and debug failures.</li>
          </ul>
        </Section>

        <Section title="Third parties">
          <p>
            The service forwards prompts and artifacts to OpenAI, Stability AI, ElevenLabs, and
            (for uploads) Google YouTube. Each has its own privacy policy. We do not sell data.
          </p>
        </Section>

        <Section title="Retention & deletion">
          <p>
            Generated artifacts on our servers are deleted within 7 days. To revoke YouTube access,
            visit{" "}
            <a className="text-blue-400 hover:underline" href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">
              myaccount.google.com/permissions
            </a>
            .
          </p>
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
