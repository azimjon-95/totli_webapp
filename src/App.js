// src/App.js — TOTLI boshqaruv paneli (Telegram Mini App)
// Ikkalasi (default) | Sang | To'da — pastdagi 3 ta tugma. Tepada doim ikkita "bugungi savdo" kartasi.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { apiGet, isInTelegram, API_BASE } from "./hooks/api";
import useResource from "./dash/useResource";
import TodayCards from "./dash/TodayCards";
import Compare, { ChartFallback, LazyMultiLine, LazyPie, TopProducts } from "./dash/Compare";
import Activity, { EXP_CATS } from "./dash/Activity";
import PrintLinks from "./dash/PrintLinks";
import {
  PERIODS, todayISO, dayStartISO, dayEndISO, toMoney, branchColor, haptic, isAuthError, labelShort,
} from "./dash/format";
import "./global.css";
import "./app.css";
import "./dash/dash.css";

const enc = encodeURIComponent;

function useDebounce(v, d = 350) {
  const [s, set] = useState(v);
  useEffect(() => { const t = setTimeout(() => set(v), d); return () => clearTimeout(t); }, [v, d]);
  return s;
}

export default function App() {
  const [today, setToday] = useState(todayISO());
  const [view, setView] = useState("all"); // all | sang | toda (admin); xodim uchun — o'z filiali
  const [period, setPeriod] = useState("today");
  const [cFrom, setCFrom] = useState(todayISO());
  const [cTo, setCTo] = useState(todayISO());
  const [tab, setTab] = useState("all");
  const [expCat, setExpCat] = useState("all");
  const [unauth, setUnauth] = useState(false);
  const [flash, setFlash] = useState(false);
  const [online, setOnline] = useState(true);

  const blocked = useMemo(() => {
    const h = window.location.hostname;
    const isLocal = h === "localhost" || h === "127.0.0.1" || h.endsWith(".ngrok-free.app");
    if (unauth) return true;
    return !(isInTelegram() || isLocal);
  }, [unauth]);
  const active = !blocked;

  /* ── Davr (Toshkent kuni bo'yicha) ── */
  const dFrom = useDebounce(cFrom), dTo = useDebounce(cTo);
  const [from, to] = useMemo(() => {
    if (period === "custom") return dFrom <= dTo ? [dFrom, dTo] : [dTo, dFrom];
    return PERIODS.find(p => p.id === period).range();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, dFrom, dTo, today]);

  /* ── Men kimman: admin / filial ── */
  const meR = useResource("me", () => apiGet("/dashboard/me"), active);
  const me = meR.data;
  const isAdmin = !!(me?.canSwitch ?? me?.isAdmin); // ruxsati bor har kim ikkala filialni ko'radi
  const visible = useMemo(() => {
    const all = me?.branches || [];
    return isAdmin ? all.filter(b => b.id !== "test") : all.filter(b => b.id === me?.branch);
  }, [me, isAdmin]);
  const effView = !me ? "all" : isAdmin ? view : (me.branch || "sang");
  const multi = isAdmin && visible.length > 1;
  const shortOf = useCallback((id) => (me?.branches || []).find(b => b.id === id)?.short || id, [me]);
  const ready = active && !!me;

  /* ── Ma'lumotlar (har biri alohida yuklanadi — tayyor bo'lgani darhol chiqadi) ── */
  const q = `from=${enc(dayStartISO(from))}&to=${enc(dayEndISO(to))}`;
  const fresh = (o) => (o?.fresh ? "&fresh=1" : "");

  // Bugungi kartalar (hamma filial)
  const cardsR = useResource(`cards:${today}`,
    (o) => apiGet(`/dashboard/compare?from=${enc(dayStartISO(today))}&to=${enc(dayEndISO(today))}&branch=all${fresh(o)}`), ready);
  // Tanlangan davr bo'yicha taqqoslash / filial hisobi
  const cmpR = useResource(`cmp:${effView}:${from}:${to}`,
    (o) => apiGet(`/dashboard/compare?${q}&branch=${effView}${fresh(o)}`), ready);
  // Harakatlar
  const actR = useResource(`act:${effView}:${from}:${to}:${expCat}`,
    () => apiGet(`/dashboard/activity?${q}&branch=${effView}${expCat !== "all" ? `&categoryKey=${expCat}` : ""}`), ready);
  // Bugun va kecha soatbay (faqat bitta filial + "Bugun")
  const needHourly = ready && effView !== "all" && period === "today";
  const hourR = useResource(`hour:${effView}:${today}`, () => apiGet(`/dashboard/chart?branch=${effView}`), needHourly);

  /* ── Realtime + qayta yuklash ── */
  const reloaders = useRef([]);
  reloaders.current = [cardsR.reload, cmpR.reload, actR.reload, ...(needHourly ? [hourR.reload] : [])];
  const reloadAll = useCallback(() => reloaders.current.forEach(fn => fn({ fresh: true })), []);

  useEffect(() => {
    if (!active) return;
    try { window.Telegram?.WebApp?.ready?.(); window.Telegram?.WebApp?.expand?.(); } catch { /* kerak emas */ }
    let timer = null;
    const bump = () => {
      setFlash(true); setTimeout(() => setFlash(false), 1000);
      clearTimeout(timer); timer = setTimeout(reloadAll, 500); // ketma-ket eventlarni bitta yuklashga birlashtiramiz
    };
    const s = io(API_BASE, { transports: ["websocket"], withCredentials: true });
    s.on("connect", () => setOnline(true));
    s.on("disconnect", () => setOnline(false));
    s.on("refresh", bump);
    s.on("dash:update", bump);

    let hiddenAt = 0;
    const onVis = () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 20000) { setToday(todayISO()); reloadAll(); } // ilovaga qaytganda yangilanadi
    };
    document.addEventListener("visibilitychange", onVis);
    const dayTimer = setInterval(() => setToday(t => (t === todayISO() ? t : todayISO())), 60000); // yarim tundan keyin kun almashadi
    return () => { s.close(); clearTimeout(timer); clearInterval(dayTimer); document.removeEventListener("visibilitychange", onVis); };
  }, [active, reloadAll]);

  // Grafik bo'lagini oldindan yuklab qo'yamiz (ochilganda kutmaslik uchun)
  useEffect(() => { if (active) import("./dash/Charts"); }, [active]);

  /* ── Ruxsat xatosi ── */
  useEffect(() => {
    const errs = [meR.error, cardsR.error, cmpR.error, actR.error];
    if (errs.some(isAuthError)) setUnauth(true);
  }, [meR.error, cardsR.error, cmpR.error, actR.error]);

  const anyLoading = meR.loading || cardsR.loading || cmpR.loading || actR.loading;
  const firstError = [cmpR, cardsR, actR, meR].find(r => r.error && !isAuthError(r.error))?.error;

  const pickView = (id) => { if (id !== view) { haptic(); setView(id); setTab("all"); setExpCat("all"); } };
  const pickPeriod = (id) => { haptic(); setPeriod(id); };

  /* ── Hosilalar ── */
  const cmp = cmpR.data;
  const one = effView !== "all" ? cmp?.branches?.[0] : null;

  const lineRows = useMemo(() => {
    if (!cmp || !one) return [];
    const yest = cmp.granularity === "hour" && hourR.data ? hourR.data.yesterday || [] : [];
    return cmp.labels.map((key, i) => ({
      label: labelShort(key, cmp.granularity),
      income: one.income[i],
      expense: one.expense[i],
      kecha: yest[i] ? yest[i].value : undefined,
    }));
  }, [cmp, one, hourR.data]);

  const pieData = useMemo(() => {
    const map = {};
    (actR.data?.expenses || []).forEach(x => { const k = x.categoryKey || "other"; map[k] = (map[k] || 0) + Number(x.amount || 0); });
    return Object.entries(map).map(([k, v]) => {
      const c = EXP_CATS.find(x => x.key === k) || { label: k, color: "#888" };
      return { name: c.label, value: v, color: c.color };
    }).sort((a, b) => b.value - a.value);
  }, [actR.data]);

  if (blocked) return (
    <div className="db-block">
      <div className="db-block__inner">
        <div className="db-block__icon">🔒</div>
        <div className="db-block__title">Kirish cheklangan</div>
        <div className="db-block__text">Ruxsat olish uchun administratorga murojaat qiling</div>
        <a href="https://t.me/Azimjon_M" className="db-block__link">@Azimjon_M</a>
      </div>
    </div>
  );

  const cardBranches = visible.length ? visible : [{ id: "sang", short: "Sang", name: "Totli Sang" }, { id: "toda", short: "To'da", name: "Totli To'da" }];
  const showBar = multi;

  return (
    <div className={`db-root dx-root${showBar ? " has-bar" : ""}`}>
      {flash && <div className="db-live-flash" />}

      {/* ── Sarlavha ── */}
      <header className="db-header">
        <div className="db-header__logo"><span className="db-header__dot" /><span className="db-header__name">totli</span></div>
        <div className="dx-head__right">
          <div className="db-header__live"><span className={`db-live-dot${online ? "" : " is-off"}`} /><span>{online ? "jonli" : "oflayn"}</span></div>
          <button className={`dx-refresh${anyLoading ? " is-spin" : ""}`} onClick={() => { haptic(); setToday(todayISO()); reloadAll(); }} aria-label="Yangilash">↻</button>
        </div>
      </header>

      {firstError && <div className="db-err fadeUp">⚠ {firstError} <button className="dx-link" onClick={reloadAll}>Qayta urinish</button></div>}

      {/* ── Bugungi savdo kartalari (Sang | To'da) ── */}
      <TodayCards cmp={cardsR.data} loading={cardsR.loading || !me} branches={cardBranches}
        view={effView} onSelect={pickView} selectable={multi} />

      {/* ── Davr ── */}
      <div className="db-periods" role="tablist">
        {PERIODS.map(p => (
          <button key={p.id} role="tab" aria-selected={period === p.id} className={`db-period${period === p.id ? " is-on" : ""}`} onClick={() => pickPeriod(p.id)}>{p.label}</button>
        ))}
      </div>
      {period === "custom" && (
        <div className="db-dates fadeUp">
          <input type="date" className="db-date-input" value={cFrom} max={today} onChange={e => e.target.value && setCFrom(e.target.value)} />
          <span className="db-date-sep">→</span>
          <input type="date" className="db-date-input" value={cTo} max={today} onChange={e => e.target.value && setCTo(e.target.value)} />
        </div>
      )}

      {/* ═══ IKKALASI: raqobat ═══ */}
      {effView === "all" && (
        <>
          <Compare cmp={cmp} loading={cmpR.loading} />
          <Activity sales={actR.data?.sales} expenses={actR.data?.expenses} loading={actR.loading}
            tab={tab} setTab={setTab} expCat={expCat} setExpCat={setExpCat} showBranch branchShort={shortOf} />
        </>
      )}

      {/* ═══ BITTA FILIAL: to'liq sahifa ═══ */}
      {effView !== "all" && (
        <>
          <div className="db-cards">
            <Stat icon="🧾" label="Savdo" value={one?.totals.sold} color="gold" loading={!one} />
            <Stat icon="💰" label="Kirim" value={one?.totals.paid} color="green" loading={!one} />
            <Stat icon="💸" label="Chiqim" value={one?.totals.expense} color="red" loading={!one} />
            <Stat icon="📈" label="Sof" value={one?.totals.net} color="cyan" loading={!one} />
            <Stat icon="🏦" label="Balans" value={one?.balance} color="gold" loading={!one} wide />
            <Stat icon="📌" label="Qarz" value={one?.customerDebt} color="orange" loading={!one} />
            <Stat icon="🏭" label="Firmaga" value={one?.supplierDebt} color="purple" loading={!one} />
          </div>

          <section className="dx-sec">
            <div className="dx-sec__head">
              <span className="dx-sec__title">Kirim va chiqim</span>
              <div className="dx-legend">
                <span><i style={{ background: "#22d47a" }} />kirim</span>
                <span><i style={{ background: "#ff4d6d" }} />chiqim</span>
                {lineRows.some(r => r.kecha) && <span><i style={{ background: "#4d9fff" }} />kecha</span>}
              </div>
            </div>
            <div className="dx-chart">
              {!one ? <ChartFallback /> : (
                <Suspense fallback={<ChartFallback />}>
                  <LazyMultiLine rows={lineRows} series={[
                    { key: "income", name: "Kirim", color: "#22d47a" },
                    { key: "expense", name: "Chiqim", color: "#ff4d6d" },
                    ...(lineRows.some(r => r.kecha) ? [{ key: "kecha", name: "Kecha kirim", color: "#4d9fff", dashed: true }] : []),
                  ]} />
                </Suspense>
              )}
            </div>
          </section>

          {one && <TopProducts branches={[one]} />}

          {pieData.length > 0 && (
            <section className="dx-sec">
              <div className="dx-sec__head"><span className="dx-sec__title">Chiqim toifalari</span></div>
              <div className="dx-chart">
                <Suspense fallback={<ChartFallback h={190} />}><LazyPie data={pieData} /></Suspense>
              </div>
            </section>
          )}

          <Activity sales={actR.data?.sales} expenses={actR.data?.expenses} loading={actR.loading}
            tab={tab} setTab={setTab} expCat={expCat} setExpCat={setExpCat} showBranch={false} branchShort={shortOf} />
        </>
      )}

      <PrintLinks branches={visible} />
      <div style={{ height: 24 }} />

      {/* ── Pastki 3 ta tugma: Ikkalasi | Sang | To'da ── */}
      {showBar && (
        <nav className="dx-bar" aria-label="Filial tanlash">
          {[{ id: "all", label: "Ikkalasi" }, ...visible.map(b => ({ id: b.id, label: b.short || b.name }))].map(b => (
            <button key={b.id} className={`dx-bar__btn${effView === b.id ? " is-on" : ""}`}
              style={b.id !== "all" ? { "--bc": branchColor(b.id) } : undefined}
              aria-pressed={effView === b.id} onClick={() => pickView(b.id)}>
              {b.id !== "all" && <i />}{b.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

function Stat({ icon, label, value, color, loading, wide }) {
  return (
    <div className={`db-card db-card--${color}${wide ? " db-card--wide" : ""}`}>
      {loading ? (
        <>
          <span className="sk" style={{ width: 40, height: 10, borderRadius: 6 }} />
          <span className="sk" style={{ width: "70%", height: 20, borderRadius: 8, marginTop: 6 }} />
        </>
      ) : (
        <>
          <div className="db-card__label">{icon} {label}</div>
          <div className="db-card__value">{toMoney(value)} <span>so'm</span></div>
        </>
      )}
    </div>
  );
}
