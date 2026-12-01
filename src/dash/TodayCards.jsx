// Ikkita karta: Sang va To'da — bugungi savdo. Kartani bosish shu filialni tanlaydi.
import { toMoney, growthView, branchColor } from "./format";

function Badge({ v, invert }) {
  const g = growthView(v, invert);
  return <span className={`dx-badge dx-badge--${g.tone}`}>{g.text}</span>;
}

export default function TodayCards({ cmp, loading, branches, view, onSelect, selectable }) {
  const byId = new Map((cmp?.branches || []).map(b => [b.id, b]));
  return (
    <div className={`dx-today${branches.length === 1 ? " dx-today--one" : ""}`}>
      {branches.map(br => {
        const b = byId.get(br.id);
        const t = b?.today;
        const on = view === br.id;
        const lead = cmp?.leader === br.id;
        const Tag = selectable ? "button" : "div";
        return (
          <Tag key={br.id} type={selectable ? "button" : undefined}
            className={`dx-tcard${on ? " is-on" : ""}`} style={{ "--bc": branchColor(br.id) }}
            onClick={selectable ? () => onSelect(br.id) : undefined}
            aria-label={`${br.short || br.name} bugungi savdo`}>
            <div className="dx-tcard__top">
              <span className="dx-tcard__dot" />
              <span className="dx-tcard__name">{br.short || br.name}</span>
              {lead && <span className="dx-tcard__lead" title="Bugun oldinda">🏆</span>}
            </div>
            {!t ? (
              loading ? (<><span className="sk" style={{ width: "80%", height: 24, borderRadius: 8, marginTop: 8 }} />
                <span className="sk" style={{ width: "55%", height: 12, borderRadius: 6, marginTop: 8 }} /></>)
                : <div className="dx-tcard__empty">—</div>
            ) : (
              <>
                <div className="dx-tcard__label">Bugungi savdo</div>
                <div className="dx-tcard__value">{toMoney(t.sold)} <small>so'm</small></div>
                <div className="dx-tcard__meta">
                  <span>{t.count} ta chek</span>
                  <Badge v={t.vsYesterday} />
                </div>
                <div className="dx-tcard__sub">
                  <span>Tushgan <b>{toMoney(t.paid)}</b></span>
                  <span>Chiqim <b className="is-red">{toMoney(t.expense)}</b></span>
                </div>
              </>
            )}
          </Tag>
        );
      })}
    </div>
  );
}

export { Badge };
