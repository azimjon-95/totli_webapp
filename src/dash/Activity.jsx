// Harakatlar ro'yxati (sotuv + chiqim) — filtrlar bilan
import { useMemo } from "react";
import { toMoney, fmtDate, branchColor } from "./format";

export const EXP_CATS = [
  { key: "all", label: "Hammasi", color: "#f7c948" },
  { key: "other", label: "Proche", color: "#a78bfa" },
  { key: "rent", label: "Arenda", color: "#4d9fff" },
  { key: "electric", label: "Elektr", color: "#22d3ee" },
  { key: "supplier", label: "Firma", color: "#fb923c" },
  { key: "cashbox", label: "Kapilka", color: "#22d47a" },
  { key: "worker", label: "Ishchi", color: "#f472b6" },
  { key: "lunch", label: "Abet", color: "#84cc16" },
  { key: "taxi", label: "Taksi", color: "#facc15" },
  { key: "master", label: "Usta", color: "#f87171" },
  { key: "bank_tax", label: "Bank", color: "#818cf8" },
];
export const catLabel = (key) => EXP_CATS.find(c => c.key === key)?.label || key || "Boshqa";

export default function Activity({ sales, expenses, loading, tab, setTab, expCat, setExpCat, showBranch, branchShort }) {
  const mixed = useMemo(() => {
    const s = (sales || []).map(o => ({ type: "sale", at: new Date(o.createdAt).getTime(), ...o, money: o.paidTotal ?? o.total ?? 0 }));
    const e = (expenses || [])
      .filter(x => expCat === "all" || x.categoryKey === expCat)
      .map(x => ({ type: "expense", at: new Date(x.createdAt).getTime(), ...x, money: x.amount ?? 0 }));
    const src = tab === "sale" ? s : tab === "expense" ? e : [...s, ...e];
    return src.sort((a, b) => b.at - a.at).slice(0, 60);
  }, [sales, expenses, expCat, tab]);

  return (
    <section className="dx-sec">
      <div className="dx-sec__head"><span className="dx-sec__title">Harakatlar</span></div>
      <div className="dx-tabs">
        {["all", "sale", "expense"].map(t => (
          <button key={t} className={`dx-tab${tab === t ? " is-on" : ""}`} onClick={() => setTab(t)}>
            {t === "all" ? "Barchasi" : t === "sale" ? "Sotuvlar" : "Chiqimlar"}
          </button>
        ))}
      </div>
      {tab !== "sale" && (
        <div className="dx-cats">
          {EXP_CATS.map(c => (
            <button key={c.key} className={`dx-cat${expCat === c.key ? " is-on" : ""}`}
              style={expCat === c.key ? { borderColor: c.color, background: `${c.color}18`, color: c.color } : undefined}
              onClick={() => setExpCat(c.key)}>{c.label}</button>
          ))}
        </div>
      )}
      <div className="dx-list">
        {loading && !mixed.length && [0, 1, 2, 3].map(i => (
          <div key={i} className="dx-row">
            <span className="sk" style={{ width: 38, height: 38, borderRadius: 12 }} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="sk" style={{ width: "55%", height: 12 }} /><span className="sk" style={{ width: "35%", height: 10 }} />
            </div>
            <span className="sk" style={{ width: 70, height: 20, borderRadius: 8 }} />
          </div>
        ))}
        {!loading && mixed.length === 0 && <div className="dx-empty">Hozircha ma'lumot yo'q</div>}
        {mixed.map((x, i) => {
          const who = x.type === "sale" ? x.seller?.tgName : x.spender?.tgName;
          const title = x.type === "sale"
            ? (x.items?.map(it => it.name).join(", ").slice(0, 30) || "Sotuv")
            : (catLabel(x.categoryKey) + (x.title && x.title !== catLabel(x.categoryKey) ? ` · ${x.title}` : "")).slice(0, 30);
          const bid = x.branchId || "sang";
          return (
            <div key={`${x.type}-${x._id || i}`} className={`dx-row dx-row--${x.type}`}>
              <div className="dx-row__icon">{x.type === "sale" ? "🧁" : "💸"}</div>
              <div className="dx-row__body">
                <div className="dx-row__title">{title}</div>
                <div className="dx-row__meta">
                  {showBranch && <span className="dx-row__br" style={{ "--bc": branchColor(bid) }}>{branchShort(bid)}</span>}
                  <span>{who || "-"}</span><span className="mono">{fmtDate(x.createdAt)}</span>
                </div>
                {x.type === "sale" && x.debtTotal > 0 && <div className="dx-row__debt">qarz: {toMoney(x.debtTotal)} so'm</div>}
              </div>
              <div className={`dx-row__money dx-row__money--${x.type}`}>{x.type === "sale" ? "+" : "-"}{toMoney(x.money)}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
