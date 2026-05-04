import { Link } from "react-router-dom";
import { Film, Zap, Sparkles, TrendingUp, Wand2, Youtube } from "lucide-react";
import { MarketingLayout } from "../components/marketing/Layout.jsx";

export default function Home() {
  return (
    <MarketingLayout>
      <section className="mx-auto max-w-4xl px-6 pt-24 pb-16 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-blue-400 mb-8 flex items-center justify-center gap-2">
          <Sparkles size={12} /> AI VIDEO STUDIO
        </p>
        <h1 className="text-5xl md:text-7xl font-black tracking-tighter italic">
          Bir prompt yaz.
          <br />
          <span className="text-slate-500">Video kazan.</span>
        </h1>
        <p className="mt-8 text-slate-400 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
          Senaryo, seslendirme, görsel, kelime-kelime altyazı ve render — tek bir pipeline,
          tek tıkla YouTube'a hazır.
        </p>
        <div className="mt-12 flex items-center justify-center gap-3">
          <Link
            to="/app"
            className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-[0.3em] text-xs transition-all shadow-2xl active:scale-95"
          >
            <Zap size={18} /> Studio'yu aç
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Wand2, n: "01", t: "Senaryo & Sahneler", d: "GPT Türkçe anlatım metni ve 3 İngilizce sinematik sahne promptu üretir." },
            { icon: Sparkles, n: "02", t: "Görsel & Ses", d: "Stability 9:16 sinematik kareler çizer, ElevenLabs Türkçe seslendirir." },
            { icon: Film, n: "03", t: "Render & Yayın", d: "FFmpeg kelime-kelime altyazı yakar, YouTube'a yükler." }
          ].map((s, i) => (
            <div key={i} className="bg-[#0A0D14] border border-slate-800/80 rounded-[2rem] p-8 hover:border-blue-500/40 transition-colors">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-blue-600/20 p-3 rounded-2xl">
                  <s.icon className="text-blue-500" size={20} />
                </div>
                <span className="font-mono text-[10px] tracking-widest text-slate-500">STEP {s.n}</span>
              </div>
              <h3 className="text-lg font-black uppercase tracking-tighter italic mb-3">{s.t}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="bg-gradient-to-br from-orange-500/10 to-red-500/5 border border-orange-500/20 rounded-[2.5rem] p-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <TrendingUp size={120} className="text-orange-500" />
          </div>
          <div className="relative z-10 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-orange-400 mb-4">VIRAL LAB</p>
            <h2 className="text-3xl font-black tracking-tighter italic mb-4">
              Trend fikir bilmiyor musun?
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto mb-8">
              Studio'da Viral Lab sekmesi 15 güncel Türkçe video fikrini saniyeler içinde üretir.
            </p>
            <Link
              to="/app"
              className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-orange-600 hover:bg-orange-500 text-white font-black uppercase tracking-widest text-xs transition-all"
            >
              Fikir üret →
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16 text-center">
        <Youtube className="mx-auto text-red-500 mb-6" size={48} />
        <h2 className="text-2xl font-black tracking-tighter italic mb-4">YouTube ile bağlantılı</h2>
        <p className="text-slate-400 leading-relaxed">
          Üretilen videoyu doğrudan YouTube hesabına yükle. Yetkilendirme Google OAuth üzerinden,
          token'ları biz tutmuyoruz.{" "}
          <Link to="/privacy" className="text-blue-400 hover:underline">Gizlilik politikası</Link>.
        </p>
      </section>
    </MarketingLayout>
  );
}
