// Print Station havolalari — botdagi pin xabaridan shu yerga ko'chirilgan (filial bo'yicha)
import { openExternal, haptic } from "./format";

export default function PrintLinks({ branches }) {
  if (!branches.length) return null;
  const base = window.location.origin;
  return (
    <section className="dx-sec">
      <div className="dx-sec__head"><span className="dx-sec__title">🖨 Print Station</span><span className="dx-sec__hint">brauzerda ochiladi</span></div>
      <div className="dx-print">
        {branches.map(b => (
          <button key={b.id} className="dx-print__btn" onClick={() => { haptic("impact"); openExternal(`${base}/print?branch=${b.id}`); }}>
            <span>{b.short || b.name}</span><span aria-hidden>↗</span>
          </button>
        ))}
      </div>
    </section>
  );
}
