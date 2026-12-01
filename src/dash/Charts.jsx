// Grafiklar — recharts og'ir, shuning uchun alohida bo'lak (lazy) sifatida yuklanadi.
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend, CartesianGrid } from "recharts";
import { toMoney } from "./format";

const AXIS = { fontSize: 10, fill: "rgba(240,242,248,0.45)", fontFamily: "JetBrains Mono, monospace" };

function Tip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="dx-tip">
      <div className="dx-tip__label">{label}</div>
      {payload.filter(p => p.value !== null && p.value !== undefined).map((p, i) => (
        <div key={i} className="dx-tip__row" style={{ color: p.color }}>
          <span>{p.name}</span><b>{toMoney(p.value)}{unit || ""}</b>
        </div>
      ))}
    </div>
  );
}

// series: [{ key, name, color, dashed? }]; rows: [{ label, [key]: number|null }]
export function MultiLine({ rows, series, height = 190, unit = "" }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={rows} margin={{ top: 8, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
        <YAxis hide domain={[0, "auto"]} />
        <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
        {series.map(s => {
          // Nuqtalar kam bo'lsa (masalan tong 00:xx da bitta soat) — chiziq ko'rinmaydi, shuning uchun nuqta chiziladi
          const pts = rows.filter(r => r[s.key] !== null && r[s.key] !== undefined).length;
          return (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color}
            strokeWidth={s.dashed ? 1.5 : 2.4} strokeDasharray={s.dashed ? "4 3" : undefined}
            dot={pts <= 12 ? { r: 2.5, strokeWidth: 0, fill: s.color } : false}
            activeDot={{ r: 4 }} isAnimationActive={false} connectNulls={false} />
          );
        })}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ExpensePie({ data, height = 190 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" innerRadius={48} outerRadius={72} dataKey="value" paddingAngle={3} isAnimationActive={false}>
          {data.map((e, i) => <Cell key={i} fill={e.color} stroke="none" />)}
        </Pie>
        <Tooltip formatter={(v) => `${toMoney(v)} so'm`} contentStyle={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 12 }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function BarsChart({ rows, series, height = 160 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 4, right: 10, left: 10, bottom: 0 }} barCategoryGap="25%">
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
        <YAxis hide />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
        {series.map(s => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} isAnimationActive={false} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

