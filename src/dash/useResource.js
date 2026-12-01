// So'rov + kesh (stale-while-revalidate) + eskirgan javobni tashlab yuborish.
// Kesh bor bo'lsa — darhol ko'rsatadi, fonda yangilaydi; kalit o'zgarsa boshqa kalitning ma'lumoti ko'rinmaydi.
import { useCallback, useEffect, useRef, useState } from "react";
import { readCache, writeCache } from "./format";

export default function useResource(key, fetcher, enabled = true) {
  const [st, setSt] = useState(() => ({ key, data: enabled ? readCache(key) : null, loading: !!enabled, error: "" }));
  const seq = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async (opts) => {
    const id = ++seq.current;
    setSt((s) => (s.key === key ? { ...s, loading: true, error: "" } : { key, data: readCache(key), loading: true, error: "" }));
    try {
      const d = await fetcherRef.current(opts || {});
      if (id !== seq.current) return; // yangi so'rov boshlangan — eskisini tashlaymiz
      writeCache(key, d);
      setSt({ key, data: d, loading: false, error: "" });
    } catch (e) {
      if (id !== seq.current) return;
      setSt((s) => ({ key, data: s.key === key ? s.data : null, loading: false, error: e?.message || "Xatolik" }));
    }
  }, [key]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    if (!enabled) { seq.current++; return; }
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => { seq.current++; }; // yo'lda turgan eski so'rov natijasi endi e'tiborga olinmaydi
  }, [key, enabled, run]);

  const mine = st.key === key;
  return {
    data: mine ? st.data : readCache(key),
    loading: enabled && (mine ? st.loading : true),
    error: mine ? st.error : "",
    reload: run,
  };
}
