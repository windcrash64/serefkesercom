import { useEffect, useState, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, ensureAnonymousSession, connectYouTube, firebaseConfigured } from "../lib/firebase";

export function useYouTubeAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!firebaseConfigured || !auth) { setLoading(false); return; }
    let alive = true;
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!alive) return;
      setUser(u);
      setLoading(false);
    });
    ensureAnonymousSession();
    return () => { alive = false; unsub(); };
  }, []);

  const connect = useCallback(async () => {
    setError("");
    try {
      const { accessToken: token, user: u } = await connectYouTube();
      setAccessToken(token);
      setUser(u);
      return token;
    } catch (e) {
      const code = e.code || "";
      if (code === "auth/unauthorized-domain") setError("unauthorized-domain");
      else if (code === "auth/popup-blocked") setError("popup-blocked");
      else if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") setError("popup-closed");
      else setError(e.message || "youtube-connect-failed");
      return null;
    }
  }, []);

  return { user, loading, accessToken, error, connect, setError, configured: firebaseConfigured };
}
