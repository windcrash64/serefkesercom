import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  Download, Loader2, Play, Pause, Wand2, Film, Zap, TrendingUp,
  Sparkles, Smartphone, Flame, CheckCircle2, Eye, Settings, Layers,
  RotateCcw, Youtube, AlertTriangle, Clock, BarChart3, ShieldCheck, LogOut
} from 'lucide-react';
import { useStudio } from './hooks/useStudio';
import { useYouTubeAuth } from './hooks/useYouTubeAuth';

const VOICES = [
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (Soft)' },
  { id: 'XB0fDUnXU5powFXDhCwa', name: 'Charlotte (Warm)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (Deep)' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (British)' },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie (Casual)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (Young)' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel (News)' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica (Friendly)' }
];

export default function App() {
  const yt = useYouTubeAuth();
  const studio = useStudio();
  const { state, set } = studio;

  const [activeTab, setActiveTab] = useState('create');
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [imgErrors, setImgErrors] = useState({});
  const audioRef = useRef(null);
  const videoRef = useRef(null);

  const isFinished = !!state.videoUrl;
  const isExporting = state.loading.render;

  // Preview cycler
  useEffect(() => {
    if (!isPlaying || state.images.length === 0) return;
    const id = setInterval(() => setPreviewIdx(i => (i + 1) % state.images.length), 3000);
    return () => clearInterval(id);
  }, [isPlaying, state.images.length]);

  const errorBanner = useMemo(() => {
    if (yt.error === 'unauthorized-domain') return { type: 'domain', message: 'Firebase yetkili alan adı yapılandırması gerekli.' };
    if (yt.error === 'popup-blocked') return { type: 'popup', message: 'Tarayıcı popup engelledi. Lütfen izin verin.' };
    if (yt.error === 'popup-closed') return { type: 'popup', message: 'Popup kapatıldı. Tekrar deneyin.' };
    if (yt.error) return { type: 'other', message: yt.error };
    if (state.error) return { type: 'studio', message: state.error };
    return null;
  }, [yt.error, state.error]);

  const togglePlay = () => {
    if (state.videoUrl && videoRef.current) {
      isPlaying ? videoRef.current.pause() : videoRef.current.play();
    } else if (state.audioPlaybackUrl && audioRef.current) {
      isPlaying ? audioRef.current.pause() : audioRef.current.play();
    }
    setIsPlaying(p => !p);
  };

  const handleDownload = () => {
    if (!state.videoUrl) return;
    const a = document.createElement('a');
    a.href = state.videoUrl;
    a.download = `AI_Studio_Video_${Date.now()}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleConnectYT = async () => { await yt.connect(); };

  const handleUpload = async () => {
    if (!yt.accessToken) {
      const t = await yt.connect();
      if (!t) return;
      await studio.uploadYouTube(t);
    } else {
      await studio.uploadYouTube(yt.accessToken);
    }
  };

  if (yt.loading) {
    return (
      <div className="min-h-screen bg-[#050810] text-white flex flex-col items-center justify-center font-sans">
        <div className="relative">
          <div className="w-24 h-24 border-4 border-blue-500/20 rounded-full animate-spin border-t-blue-500 mb-8" />
          <div className="absolute inset-0 flex items-center justify-center mb-8"><ShieldCheck size={32} className="text-blue-500 animate-pulse" /></div>
        </div>
        <h2 className="text-2xl font-black uppercase tracking-tighter italic text-white mb-2">Bağlantı Kuruluyor</h2>
        <p className="text-xs text-slate-500 font-bold uppercase tracking-[0.3em]">Oturum kontrol ediliyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050810] text-white font-sans selection:bg-blue-500/30 overflow-x-hidden">
      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide { animation: slideIn 0.5s ease forwards; }
        .glass-card { background: rgba(15,23,42,0.4); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.05); }
        .scroll-hide::-webkit-scrollbar { display: none; }
      `}</style>

      <div className="fixed left-0 top-0 bottom-0 w-20 bg-[#0a0f1d] border-r border-slate-800 flex flex-col items-center py-8 gap-10 z-50 shadow-2xl">
        <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-600/30 mb-4 rotate-3"><Film className="text-white" size={24} /></div>
        <button onClick={() => setActiveTab('create')} className={`p-4 rounded-2xl transition-all hover:scale-110 ${activeTab === 'create' ? 'bg-blue-600/10 text-blue-500' : 'text-slate-500 hover:text-slate-300'}`}><Zap size={24} /></button>
        <button onClick={() => setActiveTab('viral')} className={`p-4 rounded-2xl transition-all hover:scale-110 ${activeTab === 'viral' ? 'bg-orange-600/10 text-orange-500' : 'text-slate-500 hover:text-slate-300'}`}><TrendingUp size={24} /></button>
        <button onClick={() => setActiveTab('library')} className={`p-4 rounded-2xl transition-all hover:scale-110 ${activeTab === 'library' ? 'bg-purple-600/10 text-purple-500' : 'text-slate-500 hover:text-slate-300'}`}><Layers size={24} /></button>
        <div className="mt-auto flex flex-col gap-6 items-center">
          <button onClick={handleConnectYT} className={`p-2 rounded-2xl transition-all flex items-center justify-center ${yt.accessToken ? 'text-green-500 animate-pulse hover:scale-110' : 'text-slate-500 hover:text-white hover:scale-110'}`}><Youtube size={24} /></button>
          <button className="p-2 text-slate-500 hover:text-white transition-all hover:rotate-90"><Settings size={24} /></button>
          <button className="p-2 text-slate-500 hover:text-red-500 transition-all"><LogOut size={24} /></button>
        </div>
      </div>

      <div className="ml-20 p-8 lg:p-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
            <div>
              <h1 className="text-3xl font-black tracking-tighter uppercase italic flex items-center gap-3">
                AI Studio <span className="text-blue-500 bg-blue-500/10 px-3 py-1 rounded-lg text-sm not-italic">PRO</span>
              </h1>
              <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
                <Sparkles size={14} className="text-blue-400" /> Geleceğin İçerik Üretim İstasyonu
              </p>
            </div>
            <div className="flex items-center gap-4 bg-[#0A0D14] p-2 pr-6 rounded-full border border-slate-800 shadow-xl">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center font-black">
                {yt.user?.displayName?.[0] || 'U'}
              </div>
              <div>
                <p className="text-xs font-black text-slate-300">{yt.user?.isAnonymous ? 'Anonim' : (yt.user?.displayName || 'Kullanıcı')}</p>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 ${yt.accessToken ? 'bg-green-500' : 'bg-red-500'} rounded-full animate-pulse`} />
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">{yt.accessToken ? 'YouTube Bağlı' : 'Sistem Aktif'}</span>
                </div>
              </div>
            </div>
          </div>

          {errorBanner && (
            <div className="mb-10 bg-[#0A0D14] border border-red-500/20 rounded-[2rem] p-6 shadow-2xl animate-slide">
              <div className="flex items-center gap-4 text-red-500">
                <div className="bg-red-500 p-3 rounded-2xl text-white shadow-lg"><AlertTriangle size={24} /></div>
                <div>
                  <h2 className="text-lg font-black uppercase tracking-tight italic">Hata</h2>
                  <p className="text-xs text-slate-300 mt-1">{errorBanner.message}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'create' && (
            <div className="grid lg:grid-cols-12 gap-8 text-left">
              <div className="lg:col-span-7 space-y-8 animate-slide">
                <div className="bg-gradient-to-br from-orange-500/10 to-red-500/5 border border-orange-500/20 rounded-[2.5rem] p-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none"><Flame size={120} className="text-orange-500" /></div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-6">
                      <TrendingUp className="text-orange-500" size={24} />
                      <h2 className="text-lg font-black uppercase tracking-widest text-orange-400">Viral Fikir Geliştirici</h2>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <input
                        value={state.prompt}
                        onChange={e => set({ prompt: e.target.value })}
                        placeholder="Fikrinizi buraya yazın..."
                        className="flex-1 bg-[#050810] border border-slate-800 rounded-2xl px-6 py-4 text-sm focus:border-orange-500/50 outline-none transition-all placeholder:text-slate-600 text-white"
                      />
                      <button
                        onClick={studio.improvePrompt}
                        disabled={state.loading.improve || !state.prompt}
                        className="bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 whitespace-nowrap active:scale-95"
                      >
                        {state.loading.improve ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} />}
                        FİKRİ VİRAL YAP
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0A0D14] border border-slate-800/50 rounded-[3rem] p-10 shadow-2xl">
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between mb-8 gap-6">
                    <div className="flex items-center gap-4">
                      <div className="bg-blue-600/20 p-3 rounded-2xl"><Sparkles className="text-blue-500" size={24} /></div>
                      <h2 className="text-xl font-black uppercase tracking-tighter italic">İçerik Oluştur</h2>
                    </div>
                    <div className="flex flex-wrap bg-[#050810] p-1.5 rounded-full border border-slate-800/80 gap-1">
                      {['tiktok', 'youtube', 'instagram', 'twitter'].map(p => (
                        <button key={p} onClick={() => set({ platform: p })}
                          className={`px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${state.platform === p ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}>{p}</button>
                      ))}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-8 mb-10">
                    <div className="bg-[#050810] p-6 rounded-3xl border border-slate-800/80">
                      <div className="flex justify-between items-center mb-4">
                        <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">Video Süresi</label>
                        <span className="text-xs font-black text-blue-400">{state.duration}sn</span>
                      </div>
                      <input type="range" min="15" max="60" step="15"
                        value={state.duration} onChange={e => set({ duration: Number(e.target.value) })}
                        className="w-full h-2 bg-slate-800 rounded-full accent-blue-500 cursor-pointer" />
                    </div>
                    <div className="bg-[#050810] p-6 rounded-3xl border border-slate-800/80">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 block mb-3">Ses Karakteri</label>
                      <select value={state.voice} onChange={e => set({ voice: e.target.value })}
                        className="w-full bg-[#0A0D14] border border-slate-800 rounded-xl px-4 py-3 text-sm font-black outline-none cursor-pointer text-blue-400">
                        {VOICES.map(v => <option key={v.id} value={v.id} className="bg-slate-900 text-white">{v.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <button onClick={studio.generateScript} disabled={state.loading.script || !state.prompt}
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-30 py-6 rounded-full font-black uppercase tracking-[0.3em] text-xs transition-all shadow-2xl flex items-center justify-center gap-4 active:scale-95">
                    {state.loading.script ? <Loader2 size={24} className="animate-spin" /> : <Zap size={24} />}
                    SENARYOYU VE SAHNELERİ KURGULA
                  </button>
                </div>

                {state.scriptData && (
                  <div className="animate-slide space-y-6">
                    <div className="bg-[#0A0D14] border border-slate-800/50 rounded-[3rem] p-10 shadow-2xl">
                      <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 mb-8 flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /> Hazırlanan Senaryo
                      </h3>
                      <div className="bg-[#050810] p-8 rounded-[2rem] border border-slate-800 text-slate-300 text-sm italic leading-relaxed mb-10">
                        "{state.scriptData.script}"
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {state.scriptData.imagePrompts.map((p, i) => (
                          <div key={i} className="aspect-[9/16] bg-[#050810] rounded-[1.5rem] border border-slate-800 overflow-hidden relative group shadow-2xl">
                            {state.images[i] && !imgErrors[i] ? (
                              <>
                                <img src={state.images[i]}
                                  onError={() => setImgErrors(prev => ({ ...prev, [i]: true }))}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                  alt={`Sahne ${i+1}`} />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center p-4">
                                  <button onClick={() => { setImgErrors(prev => ({ ...prev, [i]: false })); studio.regenerateImage(i); }}
                                    disabled={state.loading.regen[i]}
                                    className="bg-white/10 backdrop-blur-xl p-4 rounded-2xl border border-white/20 hover:bg-white/20 transition-all active:scale-90"
                                    title="Yeniden çiz">
                                    {state.loading.regen[i] ? <Loader2 size={20} className="animate-spin" /> : <RotateCcw size={20} />}
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                                <div className="w-12 h-12 bg-[#0A0D14] rounded-xl flex items-center justify-center mb-3 text-slate-600 font-black italic border border-slate-800/50">{i+1}</div>
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">{imgErrors[i] ? 'Yüklenemedi' : `Sahne ${i+1}`}</p>
                                {imgErrors[i] && (
                                  <button onClick={() => { setImgErrors(prev => ({ ...prev, [i]: false })); studio.regenerateImage(i); }}
                                    className="mt-3 text-[9px] uppercase tracking-widest text-blue-400 font-black hover:underline">Yeniden dene</button>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="mt-10 space-y-4">
                        {!state.images.some(Boolean) ? (
                          <button onClick={studio.generateImages} disabled={state.loading.images}
                            className="w-full py-5 border-2 border-dashed border-slate-700 hover:border-blue-500/50 hover:bg-blue-500/5 rounded-3xl text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 hover:text-blue-400 transition-all flex items-center justify-center gap-3">
                            {state.loading.images ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />} GÖRSELLERİ OLUŞTUR
                          </button>
                        ) : !state.audioPlaybackUrl ? (
                          <button onClick={studio.generateAudio} disabled={state.loading.audio}
                            className="w-full py-5 bg-[#050810] border border-slate-700 hover:bg-slate-800 hover:border-slate-600 text-white rounded-3xl text-[11px] font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3">
                            {state.loading.audio ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} />} SESLENDİRMEYİ EKLE ({state.voice})
                          </button>
                        ) : (
                          <div className="p-5 bg-green-500/10 border border-green-500/20 rounded-[1.5rem] flex items-center justify-center gap-4 text-green-500">
                            <CheckCircle2 size={20} />
                            <span className="text-[11px] font-black uppercase tracking-[0.2em]">Tüm Medya Varlıkları Hazır</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 relative">
                <div className="sticky top-8 space-y-8 animate-slide">
                  <div className="bg-[#0A0D14] border border-slate-800/80 rounded-[3.5rem] p-5 shadow-2xl">
                    <div className="aspect-[9/16] bg-[#050810] rounded-[2.8rem] relative overflow-hidden border border-slate-800/50">
                      {isFinished ? (
                        <video ref={videoRef} src={state.videoUrl} className="w-full h-full object-cover"
                          onEnded={() => setIsPlaying(false)}
                          onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)}
                          controls={false} playsInline />
                      ) : state.images.length > 0 ? (
                        <img src={state.images[previewIdx] || state.images.find(Boolean)} alt="Preview"
                          className="w-full h-full object-cover transition-all duration-1000" />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-16">
                          <div className="w-28 h-28 bg-[#0A0D14] rounded-full flex items-center justify-center mb-8 border border-slate-800/80 animate-bounce">
                            <Film className="text-slate-600" size={48} />
                          </div>
                          <p className="text-[12px] font-black text-slate-600 uppercase tracking-[0.4em]">Önizleme Bekleniyor</p>
                        </div>
                      )}

                      {state.audioPlaybackUrl && <audio ref={audioRef} src={state.audioPlaybackUrl}
                        onEnded={() => setIsPlaying(false)} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)}
                        className="hidden" />}

                      {isFinished && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer" onClick={togglePlay}>
                          <div className="w-24 h-24 bg-white/10 backdrop-blur-3xl rounded-full flex items-center justify-center border border-white/20 hover:scale-110 transition-all shadow-2xl">
                            {isPlaying ? <Pause size={48} className="fill-white" /> : <Play size={48} className="ml-2 fill-white" />}
                          </div>
                        </div>
                      )}

                      <div className="absolute top-8 left-8 right-8 flex justify-between pointer-events-none">
                        <div className="bg-black/60 backdrop-blur-xl px-5 py-2.5 rounded-full border border-white/10 flex items-center gap-3">
                          <div className={`w-2 h-2 ${isFinished ? 'bg-green-500' : 'bg-red-500'} rounded-full animate-pulse`} />
                          <span className="text-[10px] font-black uppercase tracking-widest text-white">{isFinished ? 'Final Render' : 'Simülasyon'}</span>
                        </div>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-10 bg-gradient-to-t from-black via-black/80 to-transparent">
                        <div className="flex items-center gap-4 mb-5">
                          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center"><Smartphone size={20} /></div>
                          <div>
                            <p className="text-[12px] font-black uppercase tracking-widest text-blue-400">Vertical HD (9:16)</p>
                            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Target: {state.platform.toUpperCase()}</p>
                          </div>
                        </div>
                        <div className="h-2.5 w-full bg-slate-800/50 rounded-full overflow-hidden border border-white/5">
                          <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-300"
                            style={{ width: isFinished ? '100%' : (isExporting ? `${state.exportProgress}%` : '5%') }} />
                        </div>
                      </div>
                    </div>

                    {isExporting ? (
                      <div className="mt-8 bg-[#050810] p-8 rounded-[2.5rem] border border-slate-800/80 animate-pulse">
                        <div className="flex justify-between items-end mb-4 font-black uppercase tracking-widest">
                          <span className="text-[11px] text-blue-400 flex items-center gap-3"><Loader2 className="animate-spin" size={16} /> Sunucu Render Aktif</span>
                          <span className="text-xl italic text-white">%{state.exportProgress}</span>
                        </div>
                        <div className="w-full h-3 bg-[#0A0D14] rounded-full overflow-hidden p-1 border border-slate-800">
                          <div className="h-full bg-blue-600 rounded-full transition-all duration-500" style={{ width: `${state.exportProgress}%` }} />
                        </div>
                        <p className="text-[10px] text-slate-600 font-bold uppercase text-center mt-4 tracking-widest">FFmpeg ile MP4 üretiliyor...</p>
                      </div>
                    ) : isFinished ? (
                      <div className="space-y-4 mt-8 animate-slide">
                        <div className="grid grid-cols-2 gap-4">
                          <button onClick={togglePlay}
                            className="py-7 rounded-[2rem] font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-3 bg-[#050810] hover:bg-slate-900 border border-slate-800 transition-all active:scale-95 text-white">
                            {isPlaying ? <Pause size={20} /> : <Eye size={20} />} {isPlaying ? 'DURDUR' : 'İZLE'}
                          </button>
                          <button onClick={handleDownload}
                            className="py-7 rounded-[2rem] font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 transition-all shadow-2xl active:scale-95 text-white">
                            <Download size={20} /> İNDİR MP4
                          </button>
                        </div>

                        <div className="bg-[#050810] p-8 rounded-[2.5rem] border border-slate-800 space-y-6">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">YouTube Yükleme</span>
                            {yt.accessToken
                              ? <div className="flex items-center gap-2 text-[10px] font-black text-green-500 uppercase"><CheckCircle2 size={14} /> Bağlı</div>
                              : <button onClick={handleConnectYT} className="text-[10px] font-black text-blue-500 hover:underline uppercase">Hesap Bağla</button>}
                          </div>
                          <input value={state.ytTitle} onChange={e => set({ ytTitle: e.target.value })}
                            placeholder="Video başlığı..."
                            className="w-full bg-[#0A0D14] border border-slate-800 rounded-2xl px-5 py-4 text-xs focus:border-red-500 outline-none text-white" />
                          <button onClick={handleUpload} disabled={state.loading.upload}
                            className={`w-full py-5 rounded-[1.2rem] font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-4 transition-all ${state.ytUploaded ? 'bg-green-600' : 'bg-red-600 hover:bg-red-500'} active:scale-95 shadow-2xl text-white disabled:opacity-50`}>
                            {state.loading.upload ? <Loader2 className="animate-spin" size={18} /> : <Youtube size={20} />}
                            {state.ytUploaded ? 'YÜKLENDİ' : 'KANALA GÖNDER'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={studio.renderVideo}
                        disabled={!state.images.some(Boolean) || !state.audioMp3Base64}
                        className="mt-8 w-full py-9 rounded-[2.8rem] font-black uppercase text-sm tracking-[0.4em] flex items-center justify-center gap-5 bg-white text-black hover:bg-blue-600 hover:text-white disabled:opacity-20 transition-all active:scale-95">
                        <Zap size={28} /> VİDEOYU ÜRET
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="bg-[#0A0D14] p-8 rounded-[2.5rem] border border-slate-800/50 hover:border-blue-500/40 transition-colors">
                      <Clock size={20} className="text-slate-600 mb-4" />
                      <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Tahmini Süre</p>
                      <p className="text-2xl font-black mt-2 italic">{state.duration} <span className="text-xs text-slate-600 not-italic">sn</span></p>
                    </div>
                    <div className="bg-[#0A0D14] p-8 rounded-[2.5rem] border border-slate-800/50 hover:border-orange-500/40 transition-colors">
                      <BarChart3 size={20} className="text-green-500 mb-4" />
                      <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Viral Skoru</p>
                      <p className="text-2xl font-black mt-2 italic">%{state.scriptData ? Math.floor(Math.random() * 20) + 79 : '--'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'viral' && (
            <div className="animate-slide">
              <div className="glass-card rounded-[4rem] p-16 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-16 opacity-5 pointer-events-none"><TrendingUp size={300} className="text-orange-500" /></div>
                <div className="relative z-10">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16">
                    <div>
                      <h2 className="text-4xl font-black uppercase tracking-tighter italic text-orange-500 flex items-center gap-6">
                        <Flame size={48} /> Viral Lab
                      </h2>
                      <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mt-4">Trendleri AI ile yakala</p>
                    </div>
                    <button onClick={studio.fetchIdeas} disabled={state.loading.ideas}
                      className="bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white px-10 py-5 rounded-3xl font-black uppercase text-[12px] tracking-widest transition-all flex items-center gap-3 active:scale-95">
                      {state.loading.ideas ? <Loader2 className="animate-spin" size={20} /> : <RotateCcw size={20} />} TRENDLERİ TARA
                    </button>
                  </div>

                  {state.loading.ideas ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                      {[...Array(9)].map((_, i) => <div key={i} className="bg-slate-900/50 h-48 border border-slate-800 rounded-3xl animate-pulse" />)}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-h-[650px] overflow-y-auto pr-6 pb-10 scroll-hide">
                      {state.ideas.length > 0 ? state.ideas.map((idea, idx) => (
                        <div key={idx} className="bg-[#050810] border border-slate-800/80 rounded-[2.5rem] p-8 hover:border-orange-500/40 transition-all flex flex-col justify-between">
                          <div className="flex justify-between items-start mb-6">
                            <div className="bg-orange-500/10 text-orange-500 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest">#{idx + 1} TREND</div>
                            <Zap size={20} className="text-slate-700" />
                          </div>
                          <p className="text-slate-200 text-sm font-bold leading-relaxed mb-8 italic">"{idea}"</p>
                          <div className="pt-6 border-t border-slate-800/80 flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Reach: %92+</span>
                            <button onClick={() => { set({ prompt: idea }); setActiveTab('create'); }}
                              className="text-[10px] text-orange-500 font-black uppercase tracking-[0.2em] hover:underline">HEMEN KURGULA</button>
                          </div>
                        </div>
                      )) : (
                        <div className="col-span-full py-20 text-center opacity-20">
                          <BarChart3 className="mx-auto mb-6" size={80} />
                          <p className="text-xl font-black uppercase tracking-[0.5em]">Tarama Başlat</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'library' && (
            <div className="max-w-4xl mx-auto p-20 bg-[#0A0D14] rounded-[4rem] border-2 border-dashed border-slate-800/50 text-center animate-slide">
              <div className="w-32 h-32 bg-purple-500/5 rounded-full flex items-center justify-center mx-auto mb-10 border border-purple-500/10">
                <Layers className="text-purple-500/20" size={64} />
              </div>
              <h2 className="text-3xl font-black uppercase tracking-tighter mb-6 text-purple-500/50 italic">Medya Kütüphanesi</h2>
              <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed font-medium uppercase tracking-widest">
                Yakında: Tüm videolarınız bulutta burada listelenecek.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
