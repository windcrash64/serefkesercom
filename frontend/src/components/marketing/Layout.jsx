import { Link } from "react-router-dom";

export function MarketingLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#050810] text-white flex flex-col font-sans">
      <header className="sticky top-0 z-40 backdrop-blur bg-[#050810]/80 border-b border-slate-900">
        <div className="mx-auto max-w-6xl flex items-center justify-between px-6 py-4">
          <Link to="/" className="font-black tracking-tighter italic text-white text-lg">
            serefkeser<span className="text-blue-500">.com</span>
          </Link>
          <nav className="flex items-center gap-6 text-xs font-bold uppercase tracking-widest text-slate-400">
            <Link to="/app" className="hover:text-white transition">Studio</Link>
            <Link to="/privacy" className="hover:text-white transition">Privacy</Link>
            <Link to="/terms" className="hover:text-white transition">Terms</Link>
            <Link to="/contact" className="hover:text-white transition">Contact</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-900 mt-24">
        <div className="mx-auto max-w-6xl px-6 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs uppercase tracking-widest text-slate-500">
          <p>© {new Date().getFullYear()} serefkeser.com</p>
          <nav className="flex gap-6">
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/contact" className="hover:text-white">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
