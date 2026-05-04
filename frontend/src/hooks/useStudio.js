import { useReducer, useCallback, useRef, useEffect } from "react";
import { api, buildVideoSrc } from "../lib/api";

const initialState = {
  prompt: "",
  platform: "tiktok",
  duration: 30,
  voice: "EXAVITQu4vr4xnSDxMaL",
  scriptData: null,
  images: [],
  audioMp3Base64: null,
  audioFileUrl: null,
  audioPlaybackUrl: null,
  videoUrl: null,
  ideas: [],
  loading: {
    script: false, images: false, audio: false, render: false,
    improve: false, ideas: false, regen: {}, upload: false
  },
  error: "",
  ytTitle: "",
  ytUploaded: false,
  exportProgress: 0
};

function reducer(state, action) {
  switch (action.type) {
    case "SET": return { ...state, ...action.payload };
    case "LOADING": return { ...state, loading: { ...state.loading, ...action.payload } };
    case "REGEN_SET": {
      const next = { ...state.loading.regen, [action.idx]: action.value };
      if (!action.value) delete next[action.idx];
      return { ...state, loading: { ...state.loading, regen: next } };
    }
    case "IMG_REPLACE": {
      const imgs = [...state.images];
      imgs[action.idx] = action.image;
      return { ...state, images: imgs };
    }
    case "RESET_PIPELINE":
      return { ...state, scriptData: null, images: [],
               audioMp3Base64: null, audioFileUrl: null, audioPlaybackUrl: null,
               videoUrl: null, ytUploaded: false, exportProgress: 0 };
    default: return state;
  }
}

export function useStudio() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const audioUrlRef = useRef(null);

  useEffect(() => {
    audioUrlRef.current = state.audioPlaybackUrl;
  }, [state.audioPlaybackUrl]);

  useEffect(() => {
    return () => {
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  const set = (payload) => dispatch({ type: "SET", payload });
  const setLoading = (payload) => dispatch({ type: "LOADING", payload });
  const setError = (msg) => dispatch({ type: "SET", payload: { error: msg } });

  const fetchIdeas = useCallback(async () => {
    setLoading({ ideas: true });
    setError("");
    try {
      const { ideas } = await api.fetchIdeas();
      dispatch({ type: "SET", payload: { ideas } });
    } catch (e) { setError(e.message); }
    finally { setLoading({ ideas: false }); }
  }, []);

  const improvePrompt = useCallback(async () => {
    if (!state.prompt) return;
    setLoading({ improve: true });
    setError("");
    try {
      const { prompt } = await api.improvePrompt(state.prompt);
      set({ prompt });
    } catch (e) { setError(e.message); }
    finally { setLoading({ improve: false }); }
  }, [state.prompt]);

  const generateScript = useCallback(async () => {
    if (!state.prompt) return;
    setLoading({ script: true });
    setError("");
    dispatch({ type: "RESET_PIPELINE" });
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    try {
      const data = await api.generateScript({
        prompt: state.prompt,
        platform: state.platform,
        duration: state.duration
      });
      set({
        scriptData: data,
        ytTitle: state.prompt.substring(0, 50)
      });
    } catch (e) { setError(e.message); }
    finally { setLoading({ script: false }); }
  }, [state.prompt, state.platform, state.duration]);

  const generateImages = useCallback(async () => {
    if (!state.scriptData) return;
    setLoading({ images: true });
    setError("");
    try {
      const { images } = await api.generateImages(state.scriptData.imagePrompts);
      const failed = images.filter(i => !i.ok);
      if (failed.length === images.length) throw new Error("Tum gorseller basarisiz oldu");
      set({ images: images.map(i => i.image || null) });
      if (failed.length) setError(`${failed.length} gorsel olusturulamadi, tekrar deneyebilirsiniz.`);
    } catch (e) { setError(e.message); }
    finally { setLoading({ images: false }); }
  }, [state.scriptData]);

  const regenerateImage = useCallback(async (idx) => {
    if (!state.scriptData) return;
    dispatch({ type: "REGEN_SET", idx, value: true });
    setError("");
    try {
      const { image } = await api.regenerateImage(state.scriptData.imagePrompts[idx]);
      dispatch({ type: "IMG_REPLACE", idx, image });
    } catch (e) { setError(e.message); }
    finally { dispatch({ type: "REGEN_SET", idx, value: false }); }
  }, [state.scriptData]);

  const generateAudio = useCallback(async () => {
    if (!state.scriptData) return;
    setLoading({ audio: true });
    setError("");
    try {
      const { mp3Base64, fileUrl, mimeType } = await api.generateAudio(
        state.scriptData.script,
        state.voice
      );
      const blob = base64ToBlob(mp3Base64, mimeType || "audio/mpeg");
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      set({ audioMp3Base64: mp3Base64, audioFileUrl: fileUrl, audioPlaybackUrl: url });
    } catch (e) { setError(e.message); }
    finally { setLoading({ audio: false }); }
  }, [state.scriptData, state.voice]);

  const renderVideo = useCallback(async () => {
    if (!state.images.length || (!state.audioMp3Base64 && !state.audioFileUrl)) return;
    setLoading({ render: true });
    set({ exportProgress: 10 });
    setError("");
    const interval = setInterval(() => {
      dispatch({ type: "SET", payload: { exportProgress: Math.min(90, 10 + Math.floor(Math.random() * 80)) } });
    }, 1500);
    try {
      const cleanImages = state.images.filter(Boolean);
      const payload = {
        images: cleanImages,
        minDuration: state.duration,
        subtitles: true,
        language: "tr"
      };
      if (state.audioFileUrl) payload.audioFileUrl = state.audioFileUrl;
      else payload.audioMp3Base64 = state.audioMp3Base64;
      const { url } = await api.renderVideo(payload);
      set({ videoUrl: buildVideoSrc(url), exportProgress: 100 });
    } catch (e) { setError(e.message); }
    finally {
      clearInterval(interval);
      setLoading({ render: false });
    }
  }, [state.images, state.audioMp3Base64, state.audioFileUrl, state.duration]);

  const uploadYouTube = useCallback(async (accessToken) => {
    if (!state.videoUrl || !accessToken) return;
    setLoading({ upload: true });
    setError("");
    try {
      const u = new URL(state.videoUrl);
      await api.uploadYouTube({
        accessToken,
        title: state.ytTitle || "AI Studio Video",
        videoUrl: u.pathname
      });
      set({ ytUploaded: true });
    } catch (e) { setError(e.message); }
    finally { setLoading({ upload: false }); }
  }, [state.videoUrl, state.ytTitle]);

  return { state, set, setError, fetchIdeas, improvePrompt, generateScript,
           generateImages, regenerateImage, generateAudio, renderVideo, uploadYouTube };
}

function base64ToBlob(b64, mime) {
  const bytes = atob(b64);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
