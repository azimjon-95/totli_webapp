// Dashboard yordamchilari: pul/sana formatlari, Toshkent vaqti bo'yicha davrlar, filial ranglari.
// Toshkent doimiy UTC+5 (yozgi vaqt yo'q) — qurilma qaysi vaqt zonasida bo'lishidan qat'i nazar kun chegarasi to'g'ri.

export const TZ = "Asia/Tashkent";

export const BRANCH_COLORS = { sang: "#f7c948", toda: "#4d9fff", test: "#a78bfa" };
export const branchColor = (id) => BRANCH_COLORS[id] || "#22d3ee";

export function toMoney(n) {
  return Number(n || 0).toLocaleString("uz-UZ");
}

const fmtYMD = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
export function todayISO() {
  return fmtYMD.format(new Date()); // YYYY-MM-DD (Toshkent)
}
export function addDays(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
export const weekStart = () => addDays(todayISO(), -6);
export const monthStart = () => todayISO().slice(0, 8) + "01";
export const yearStart = () => todayISO().slice(0, 4) + "-01-01";

// Toshkent kuni chegaralari (ISO, +05:00)
export const dayStartISO = (s) => new Date(`${s}T00:00:00+05:00`).toISOString();
export const dayEndISO = (s) => new Date(`${s}T23:59:59.999+05:00`).toISOString();

const fmtT = new Intl.DateTimeFormat("uz-UZ", { timeZone: TZ, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
export function fmtDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return isNaN(d) ? String(iso) : fmtT.format(d);
}

export const PERIODS = [
  { id: "today", label: "Bugun", range: () => [todayISO(), todayISO()] },
  { id: "week", label: "Hafta", range: () => [weekStart(), todayISO()] },
  { id: "month", label: "Oy", range: () => [monthStart(), todayISO()] },
  { id: "year", label: "Yil", range: () => [yearStart(), todayISO()] },
  { id: "custom", label: "Sana", range: null },
];

// Grafik o'qi yorlig'i: soat "14", kun "12-01", oy "2026-12"
export function labelShort(key, gran) {
  if (gran === "day") return String(key).slice(5);
  return String(key);
}

// O'sish nishoni: null = "yangi" (oldingi davrda 0 edi)
export function growthView(v, invert = false) {
  if (v === null || v === undefined) return { text: "yangi", tone: "new" };
  if (v === 0) return { text: "0%", tone: "flat" };
  const up = v > 0;
  const good = invert ? !up : up;
  return { text: `${up ? "▲" : "▼"} ${Math.abs(v)}%`, tone: good ? "good" : "bad" };
}

/* ── Kichik kesh (localStorage): ochilishda oxirgi ma'lumotni darhol ko'rsatadi, so'ng yangilaydi ── */
// Kalitga Telegram foydalanuvchi ID qo'shiladi — bir qurilmada boshqa akkaunt ma'lumoti ko'rinmasin
function prefix() {
  let uid = "x";
  try { uid = window.Telegram?.WebApp?.initDataUnsafe?.user?.id || "x"; } catch { /* kerak emas */ }
  return `totli:v2:${uid}:`;
}
export function readCache(key) {
  try {
    const raw = localStorage.getItem(prefix() + key);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o && o.d !== undefined ? o.d : null;
  } catch { return null; }
}
export function writeCache(key, data) {
  try {
    const s = JSON.stringify({ t: Date.now(), d: data });
    if (s.length < 200000) localStorage.setItem(prefix() + key, s);
  } catch { /* kvota/maxfiy rejim — kerak emas */ }
}

export function isAuthError(msg) {
  const m = String(msg || "");
  return m.includes("UNAUTHORIZED") || m.includes("FORBIDDEN") || m.includes("401") || m.includes("403");
}

export function haptic(kind = "selection") {
  try {
    const h = window.Telegram?.WebApp?.HapticFeedback;
    if (kind === "selection") h?.selectionChanged?.(); else h?.impactOccurred?.("light");
  } catch { /* kerak emas */ }
}

// Tashqi brauzerda ochish (Print Station — Bluetooth uchun Telegram ichidagi oynadan ko'ra to'liq brauzer ishonchli)
export function openExternal(url) {
  try {
    const wa = window.Telegram?.WebApp;
    if (wa?.openLink) { wa.openLink(url); return; }
  } catch { /* pastga */ }
  window.open(url, "_blank", "noopener");
}
