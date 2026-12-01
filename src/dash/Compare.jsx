// "Ikkalasi" ko'rinishi: filiallar raqobati — line chart + solishtirish jadvali + top mahsulotlar.
import { Suspense, lazy, useMemo, useState } from "react";
import { toMoney, labelShort, branchColor } from "./format";
import { Badge } from "./TodayCards";

// lazy komponentlar uchun yengil o'rab oluvchi
export const LazyMultiLine = lazy(() => import("./Charts").then(m => ({ default: m.MultiLine })));
export const LazyPie = lazy(() => import("./Charts").then(m => ({ default: m.ExpensePie })));

export function ChartFallback({ h = 190 }) {
  return <div className="dx-chart-sk" style={{ height: h }}><span className="sk" style={{ width: "100%", height: "100%", borderRadius: 14 }} /></div>;
}

const METRICS = [
  { id: "income", label: "Kirim", get: (b, i) => b.income[i] },
  { id: "expense", label: "Chiqim", get: (b, i) => b.expense[i] },
  { id: "net", label: "Sof", get: (b, i) => (b.income[i] === null ? null : b.income[i] - b.expense[i]) },
  { id: "count", label: "Cheklar", get: (b, i) => b.count[i] },
];

const ROWS = [
  { k: "paid", label: "Kirim", val: b => b.totals.paid, g: b => b.growth.paid, win: true, money: true },
  { k: "expense", label: "Chiqim", val: b => b.totals.expense, g: b => b.growth.expense, invert: true, money: true },
  { k: "net", label: "Sof foyda", val: b => b.totals.net, g: b => b.growth.net, win: true, money: true },
  { k: "count", label: "Cheklar", val: b => b.totals.count, g: b => b.growth.count, win: true },
  { k: "avg", label: "O'rtacha chek", val: b => b.totals.avg, win: true, money: true },
];

export function buildRows(cmp, metricId, extra) {
  const m = METRICS.find(x => x.id === metricId) || METRICS[0];
  return (cmp?.labels || []).map((key, i) => {
    const row = { label: labelShort(key, cmp.granularity) };
    for (const b of cmp.branches) row[b.id] = m.get(b, i);
    if (extra) Object.assign(row, extra[i] || {});
    return row;
  });
}

export default function Compare({ cmp, loading }) {
  const [metric, setMetric] = useState("income");
  const branches = cmp?.branches || [];
  const rows = useMemo(() => (cmp ? buildRows(cmp, metric) : []), [cmp, metric]);
  const series = branches.map(b => ({ key: b.id, name: b.short, color: branchColor(b.id) }));
  const unit = metric === "count" ? " ta" : "";

  return (
    <>
      <section className="dx-sec">
        <div className="dx-sec__head">
          <span className="dx-sec__title">Raqobat</span>
          <div className="dx-legend">
            {branches.map(b => (<span key={b.id}><i style={{ background: branchColor(b.id) }} />{b.short}</span>))}
          </div>
        </div>
        <div className="dx-chips" role="tablist">
          {METRICS.map(m => (
            <button key={m.id} role="tab" aria-selected={metric === m.id} className={`dx-chip${metric === m.id ? " is-on" : ""}`} onClick={() => setMetric(m.id)}>{m.label}</button>
          ))}
        </div>
        <div className="dx-chart">
          {!cmp ? <ChartFallback /> : (
            <Suspense fallback={<ChartFallback />}>
              <LazyMultiLine rows={rows} series={series} unit={unit} />
            </Suspense>
          )}
        </div>
      </section>

      <section className="dx-sec">
        <div className="dx-sec__head"><span className="dx-sec__title">Solishtirish</span><span className="dx-sec__hint">oldingi shu uzunlikdagi davrga nisbatan</span></div>
        {!cmp && loading ? (
          <div className="dx-cmp">{[0, 1, 2, 3, 4].map(i => <span key={i} className="sk" style={{ height: 38, borderRadius: 10, margin: "6px 14px" }} />)}</div>
        ) : (
          <div className="dx-cmp" role="table">
            <div className="dx-cmp__row dx-cmp__row--head" role="row">
              <span />
              {branches.map(b => (<span key={b.id} className="dx-cmp__col" style={{ "--bc": branchColor(b.id) }}><i />{b.short}</span>))}
            </div>
            {ROWS.map(r => {
              const vals = branches.map(b => r.val(b));
              const best = r.win && vals.length > 1 && vals[0] !== vals[1] ? (vals[0] > vals[1] ? 0 : 1) : -1;
              return (
                <div key={r.k} className="dx-cmp__row" role="row">
                  <span className="dx-cmp__label">{r.label}</span>
                  {branches.map((b, i) => (
                    <span key={b.id} className={`dx-cmp__cell${best === i ? " is-win" : ""}`}>
                      <b>{toMoney(vals[i])}</b>
                      {r.g && <Badge v={r.g(b)} invert={r.invert} />}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <TopProducts branches={branches} />
    </>
  );
}

export function TopProducts({ branches }) {
  const any = branches.some(b => b.top?.length);
  if (!any) return null;
  return (
    <section className="dx-sec">
      <div className="dx-sec__head"><span className="dx-sec__title">Eng ko'p sotilgan</span></div>
      <div className={`dx-top${branches.length > 1 ? " dx-top--two" : ""}`}>
        {branches.map(b => (
          <div key={b.id} className="dx-top__col" style={{ "--bc": branchColor(b.id) }}>
            {branches.length > 1 && <div className="dx-top__head"><i />{b.short}</div>}
            {(b.top || []).map((t, i) => (
              <div key={t.name + i} className="dx-top__row">
                <span className="dx-top__n">{i + 1}</span>
                <span className="dx-top__name">{t.name}</span>
                <span className="dx-top__qty">{t.qty} ta</span>
              </div>
            ))}
            {!b.top?.length && <div className="dx-empty">—</div>}
          </div>
        ))}
      </div>
    </section>
  );
}
