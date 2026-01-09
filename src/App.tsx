import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Area,
  Legend,
  ReferenceLine,
  ReferenceArea,
} from "recharts";

/* ===========================
   UI PRIMITIVES
=========================== */
const Section: React.FC<React.PropsWithChildren<{ className?: string }>> = ({ children, className }) => (
  <div className={`rounded-2xl border border-[var(--brand-gray)] bg-white shadow-sm p-4 sm:p-5 ${className || ""}`}>{children}</div>
);

const Label: React.FC<React.PropsWithChildren> = ({ children }) => (
  <label className="text-sm font-medium text-slate-800">{children}</label>
);

const BaseInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>((props, ref) => (
  <input
    ref={ref}
    {...props}
    className={`mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm text-right tabular-nums tracking-tight outline-none focus:ring-2 focus:ring-[var(--brand-lime)] ${props.className || ""}`}
  />
));
BaseInput.displayName = "BaseInput";

const Switch: React.FC<{ checked: boolean; onChange: (b: boolean) => void }> = ({ checked, onChange }) => (
  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
    <span className={`h-5 w-9 rounded-full transition ${checked ? "bg-[var(--brand-dark)]" : "bg-slate-300"}`}>
      <span className={`block h-5 w-5 rounded-full bg-white shadow -mt-[2px] transition ${checked ? "translate-x-4" : "translate-x-0"}`}></span>
    </span>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="hidden" />
  </label>
);

const Button: React.FC<{ children: React.ReactNode; onClick?: () => void; variant?: "solid" | "outline" }> = ({
  children,
  onClick,
  variant = "solid",
}) => (
  <button
    onClick={onClick}
    className={`h-10 rounded-xl px-4 text-sm font-medium transition ${
      variant === "outline"
        ? "border border-[var(--brand-gray)] bg-white text-[var(--brand-dark)] hover:bg-[var(--brand-offwhite)]"
        : "bg-[var(--brand-dark)] text-white hover:brightness-95"
    }`}
  >
    {children}
  </button>
);

/* ========= Slider (SWR) ========= */
const SwrSlider: React.FC<{ value: number; min: number; max: number; step: number; onChange: (n: number) => void }> = ({
  value,
  min,
  max,
  step,
  onChange,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = wrapRef.current;
    const measure = () => setW(el?.offsetWidth ?? 0);
    measure();
    window.addEventListener("resize", measure);
    const ro = "ResizeObserver" in window ? new ResizeObserver(measure) : null;
    if (el && ro) ro.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const thumb = 20;
  const center = w ? thumb / 2 + (w - thumb) * t : 0;
  const fill = Math.max(thumb / 2, Math.min(center, w));
  return (
    <div className="relative select-none pt-2">
      <div ref={wrapRef} className="relative h-8">
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-2 rounded-full bg-slate-200 ring-1 ring-[var(--brand-gray)]" />
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-2 rounded-full"
          style={{ width: `${fill}px`, background: "linear-gradient(90deg, var(--brand-lime) 0%, #9edf5e 100%)" }}
        />
        <div
          className="absolute -translate-x-1/2 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-[var(--brand-dark)] border-2 border-white shadow ring-1 ring-[var(--brand-gray)]"
          style={{ left: `${center}px` }}
        />
        <input
          type="range"
          aria-label="SWR (taxa segura de retirada)"
          className="absolute inset-0 opacity-0 cursor-pointer"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
      <div className="mt-1 text-xs text-slate-500">
        Atual: {formatNumber(value, 1)}% · <span className="text-[var(--brand-dark)] font-medium">3,5% é referência histórica</span>
      </div>
    </div>
  );
};

/* ===========================
   INPUTS BR
=========================== */
const nfBR = new Intl.NumberFormat("pt-BR");
function formatBRInt(n: number) {
  if (!isFinite(n)) return "";
  return nfBR.format(Math.trunc(n));
}
function parseDigits(s: string) {
  return (s || "").replace(/\D+/g, "");
}
function countDigitsLeft(str: string, pos: number) {
  let c = 0;
  for (let i = 0; i < Math.max(0, Math.min(pos, str.length)); i++) if (/\d/.test(str[i])) c++;
  return c;
}
function posFromDigitsCount(str: string, digitsCount: number) {
  let c = 0;
  for (let i = 0; i < str.length; i++) {
    if (/\d/.test(str[i])) c++;
    if (c >= digitsCount) return i + 1;
  }
  return str.length;
}
function NumericInputBR({ value, onChange, placeholder }: { value: number; onChange: (n: number) => void; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value ? formatBRInt(value) : "");
  useEffect(() => {
    const next = value ? formatBRInt(value) : "";
    if (next !== text) setText(next);
  }, [value]);
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const sel = e.target.selectionStart ?? raw.length;
    const digitsBefore = countDigitsLeft(raw, sel);
    const only = parseDigits(raw);
    if (only.length === 0) {
      setText("");
      onChange(0);
      requestAnimationFrame(() => {
        const el = ref.current;
        if (el) el.setSelectionRange(0, 0);
      });
      return;
    }
    const n = Number(only);
    const formatted = formatBRInt(n);
    setText(formatted);
    onChange(n);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      const caret = posFromDigitsCount(formatted, digitsBefore);
      el.setSelectionRange(caret, caret);
    });
  }
  return <BaseInput ref={ref} inputMode="numeric" placeholder={placeholder} value={text} onChange={handleChange} />;
}
function NumericInputBRSigned({ value, onChange, placeholder }: { value: number; onChange: (n: number) => void; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value || value === 0 ? (value < 0 ? "-" : "") + formatBRInt(Math.abs(value)) : "");
  useEffect(() => {
    const next = value || value === 0 ? (value < 0 ? "-" : "") + formatBRInt(Math.abs(value)) : "";
    if (next !== text) setText(next);
  }, [value]);
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.trim();
    const isNeg = raw.startsWith("-");
    const only = raw.replace(/\D+/g, "");
    if (!only) {
      setText(isNeg ? "-" : "");
      onChange(0);
      requestAnimationFrame(() => {
        const el = ref.current;
        if (el) el.setSelectionRange(isNeg ? 1 : 0, isNeg ? 1 : 0);
      });
      return;
    }
    const nAbs = Number(only);
    const n = isNeg ? -nAbs : nAbs;
    const formatted = (isNeg ? "-" : "") + formatBRInt(Math.abs(n));
    setText(formatted);
    onChange(n);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      const caret = formatted.length;
      el.setSelectionRange(caret, caret);
    });
  }
  return <BaseInput ref={ref} inputMode="numeric" placeholder={placeholder} value={text} onChange={handleChange} />;
}

/* ===========================
   HELPERS
=========================== */
function formatCurrency(value: number, code = "BRL") {
  if (!isFinite(value)) return "-";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(value);
}
function formatNumber(value: number, digits = 1) {
  if (!isFinite(value)) return "-";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: digits }).format(value);
}
function monthlyRateFromRealAnnual(realAnnualPct: number) {
  return Math.pow(1 + realAnnualPct / 100, 1 / 12) - 1;
}

type Lump = { id: number; month: number; amount: number }; // month: meses a partir de agora (0=agora, 1=próximo mês)

/* ===========================
   FASES (carreira)
=========================== */
type Phase = {
  id: string;
  name: string;
  fromAge: number; // inclusive
  toAge: number;   // inclusive
  monthlySaving: number;
  realReturnAnnual: number;
  targetEndWealth?: number;
};

type Retirement = {
  fromAge: number;        // idade que inicia a aposentadoria
  monthlySpend: number;   // gasto mensal (real)
  swrPct: number;         // meta do número mágico
  realReturnAnnual: number; // retorno real durante a aposentadoria
};

function getPhaseForAge(phases: Phase[], age: number) {
  return phases.find((p) => age >= p.fromAge && age <= p.toAge) || null;
}

function simulateCareerTo100({
  startAge,
  startWealth,
  phases,
  retirement,
  lumps,
}: {
  startAge: number;
  startWealth: number;
  phases: Phase[];
  retirement: Retirement;
  lumps: Lump[];
}) {
  const monthsTo100 = Math.max(0, Math.round((100 - startAge) * 12));
  const lumpMap = new Map<number, number>();
  for (const ls of lumps) {
    const m = Math.max(0, Math.min(monthsTo100, Math.floor(ls.month)));
    lumpMap.set(m, (lumpMap.get(m) || 0) + (Number(ls.amount) || 0));
  }

  const rows: { m: number; age: number; wealth: number; phaseId: string }[] = [];
  let W = startWealth;

  for (let m = 0; m <= monthsTo100; m++) {
    const age = startAge + m / 12;
    const inRetirement = age >= retirement.fromAge;

    const phase = getPhaseForAge(phases, age);
    const phaseId = inRetirement ? "retirement" : (phase?.id || "none");

    rows.push({ m, age, wealth: Math.max(0, W), phaseId });

    const oneOff = lumpMap.get(m + 1) || 0;

    if (!inRetirement) {
      const r = monthlyRateFromRealAnnual(phase?.realReturnAnnual ?? 0);
      const save = phase?.monthlySaving ?? 0;
      W = W * (1 + r) + save + oneOff;
    } else {
      const r = monthlyRateFromRealAnnual(retirement.realReturnAnnual);
      W = W * (1 + r) - retirement.monthlySpend + oneOff;
    }
  }

  return rows;
}

function yearsOfRunway({ startingWealth, annualSpend, realReturnAnnual }: { startingWealth: number; annualSpend: number; realReturnAnnual: number }) {
  const r = realReturnAnnual / 100;
  if (annualSpend <= 0) return Infinity;
  if (r === 0) return startingWealth / annualSpend;
  const ratio = 1 - (startingWealth * r) / annualSpend;
  if (ratio <= 0) return Infinity;
  return -Math.log(ratio) / Math.log(1 + r);
}

/* ===========================
   APP
=========================== */
export default function App() {
  const themeVars = {
    ["--brand-dark" as any]: "#021e19",
    ["--brand-lime" as any]: "#c8e05b",
    ["--brand-offwhite" as any]: "#f4ece6",
    ["--brand-gray" as any]: "#a6a797",
  };

  const [showAdvanced, setShowAdvanced] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : false
  );

  // “ponto de partida”
  const [age, setAge] = useState(24);
  const [currentWealth, setCurrentWealth] = useState(3_000_000);

  // fases fixas (você pode mudar os ranges depois; aqui já vem no padrão que você descreveu)
  const [phases, setPhases] = useState<Phase[]>([
    { id: "early", name: "Fase inicial", fromAge: 18, toAge: 23, monthlySaving: 15_000, realReturnAnnual: 5, targetEndWealth: 300_000 },
    { id: "mid", name: "Fase do meio", fromAge: 24, toAge: 30, monthlySaving: 60_000, realReturnAnnual: 5, targetEndWealth: 2_000_000 },
    { id: "pre", name: "Se preparando", fromAge: 31, toAge: 34, monthlySaving: 120_000, realReturnAnnual: 5, targetEndWealth: 6_000_000 },
  ]);

  const [retirement, setRetirement] = useState<Retirement>({
    fromAge: 35,
    monthlySpend: 100_000,
    swrPct: 3.5,
    realReturnAnnual: 3.5,
  });

  // mantém teu comportamento: quando NÃO avançado, retorno na aposentadoria = SWR
  useEffect(() => {
    if (!showAdvanced) setRetirement((r) => ({ ...r, realReturnAnnual: r.swrPct }));
  }, [showAdvanced, retirement.swrPct]);

  // aportes pontuais: agora são “mês a partir de agora”
  const [lumpSums, setLumpSums] = useState<Lump[]>([]);

  const addLump = () => setLumpSums((arr) => [...arr, { id: (arr[arr.length - 1]?.id || 0) + 1, month: 1, amount: 100_000 }]);
  const updateLump = (id: number, field: "month" | "amount", value: number) => setLumpSums((arr) => arr.map((ls) => (ls.id === id ? { ...ls, [field]: value } : ls)));
  const removeLump = (id: number) => setLumpSums((arr) => arr.filter((ls) => ls.id !== id));

  const updatePhase = (id: string, patch: Partial<Phase>) => {
    setPhases((arr) => arr.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const monthsTo100 = Math.max(0, Math.round((100 - age) * 12));
  const monthlyRetire = monthlyRateFromRealAnnual(retirement.realReturnAnnual);

  const fullProjection = useMemo(
    () =>
      simulateCareerTo100({
        startAge: age,
        startWealth: currentWealth,
        phases,
        retirement,
        lumps: lumpSums,
      }),
    [age, currentWealth, phases, retirement, lumpSums]
  );

  const wealthAtRetire = useMemo(() => {
    const idx = Math.round((retirement.fromAge - age) * 12);
    const safe = Math.max(0, Math.min(fullProjection.length - 1, idx));
    return fullProjection[safe]?.wealth ?? currentWealth;
  }, [fullProjection, retirement.fromAge, age, currentWealth]);

  const targetWealth = (retirement.monthlySpend * 12) / Math.max(retirement.swrPct / 100, 1e-9);
  const gap = targetWealth - wealthAtRetire;
  const progressPct = Math.max(0, Math.min(100, (100 * wealthAtRetire) / Math.max(targetWealth, 1)));
  const sustainableMonthlySWR = wealthAtRetire * monthlyRetire;
  const hasPerpetuity = sustainableMonthlySWR >= retirement.monthlySpend;
  const impliedSWRPct = wealthAtRetire > 0 ? (retirement.monthlySpend * 12 / wealthAtRetire) * 100 : null;

  const runwayY = yearsOfRunway({
    startingWealth: wealthAtRetire,
    annualSpend: retirement.monthlySpend * 12,
    realReturnAnnual: retirement.realReturnAnnual,
  });
  const endAge = isFinite(runwayY) ? retirement.fromAge + runwayY : Infinity;

  // metas por fase (só resumo: patrimônio ao final da fase vs objetivo)
  const phaseSummaries = useMemo(() => {
    const byId = new Map<string, { endWealth: number | null }>();
    for (const p of phases) {
      // se a fase já passou (idade atual maior que fim da fase), deixa null (pois estamos simulando a partir de "age")
      if (age > p.toAge) {
        byId.set(p.id, { endWealth: null });
        continue;
      }
      const endAgePhase = Math.min(p.toAge, retirement.fromAge); // não precisa ir além da aposentadoria
      const idx = Math.round((endAgePhase - age) * 12);
      const safe = Math.max(0, Math.min(fullProjection.length - 1, idx));
      byId.set(p.id, { endWealth: fullProjection[safe]?.wealth ?? null });
    }
    return phases.map((p) => {
      const endWealth = byId.get(p.id)?.endWealth ?? null;
      const target = p.targetEndWealth ?? null;
      const diff = endWealth != null && target != null ? endWealth - target : null;
      return { ...p, endWealth, target, diff };
    });
  }, [phases, fullProjection, age, retirement.fromAge]);

  const chartData = useMemo(
    () =>
      fullProjection.map((row) => ({
        Meses: row.m,
        "Patrimônio projetado (real)": row.wealth,
        "Meta de aposentadoria (SWR)": targetWealth,
      })),
    [fullProjection, targetWealth]
  );

  const yearTicks = useMemo(() => {
    const yearsRange = 100 - age;
    let stepYears = Math.ceil(yearsRange / 8);
    if (stepYears >= 5) stepYears = Math.round(stepYears / 5) * 5;
    stepYears = Math.max(2, stepYears);
    const stepMonths = stepYears * 12;
    const list: number[] = [];
    for (let m = 0; m <= monthsTo100; m += stepMonths) list.push(m);
    if (list[list.length - 1] !== monthsTo100) list.push(monthsTo100);
    return list;
  }, [age, monthsTo100]);

  const monthsToRetire = Math.max(0, Math.round((retirement.fromAge - age) * 12));
  const retireLine = monthsToRetire > 0 ? monthsToRetire : 0;

  return (
    <div className="min-h-screen w-full p-4 sm:p-8" style={{ ...themeVars, backgroundColor: "var(--brand-offwhite)" }}>
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4">
            <span className="px-3 py-1 rounded-md bg-[var(--brand-dark)] text-[var(--brand-lime)] font-semibold">Nomos Sports</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: "var(--brand-dark)" }}>
              Calculadora de Aposentadoria para Atletas — por Fases
            </h1>
          </div>
          <a
            href="https://api.whatsapp.com/send?phone=5521986243416&text=Ol%C3%A1%21+Estava+mexendo+na+calculadora+de+aposentadoria+da+Nomos+Sports.+Podemos+bater+um+papo%3F"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 h-10 rounded-xl px-4 text-sm font-medium bg-[#25D366] text-white hover:brightness-95"
          >
            Falar com um especialista no WhatsApp
          </a>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Inputs */}
          <div>
            <p className="font-semibold mb-3 text-lg">Parâmetros</p>
            <Section className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Idade atual</Label>
                  <BaseInput type="number" value={age} onChange={(e) => setAge(Number(e.target.value) || 0)} />
                </div>
                <div>
                  <Label>Idade de aposentadoria</Label>
                  <BaseInput
                    type="number"
                    value={retirement.fromAge}
                    onChange={(e) => setRetirement((r) => ({ ...r, fromAge: Number(e.target.value) || 35 }))}
                  />
                </div>

                <div className="col-span-2">
                  <Label>Patrimônio atual (BRL)</Label>
                  <NumericInputBR value={currentWealth} onChange={setCurrentWealth} placeholder="0" />
                </div>

                <div className="col-span-2">
                  <Label>Gasto mensal na aposentadoria (BRL)</Label>
                  <NumericInputBR value={retirement.monthlySpend} onChange={(v) => setRetirement((r) => ({ ...r, monthlySpend: v }))} placeholder="0" />
                </div>
              </div>

              {/* Toggle avançado */}
              <div className="flex items-center gap-2 pt-2 border-t border-[var(--brand-gray)]/40">
                <Switch checked={showAdvanced} onChange={setShowAdvanced} />
                <span className="text-sm">Mostrar avançado</span>
              </div>

              {/* Editor de fases */}
              <div className="pt-3 space-y-3 border-t border-[var(--brand-gray)]/40">
                <p className="font-semibold">Fases da carreira</p>

                <div className="space-y-3">
                  {phases.map((p) => (
                    <div key={p.id} className="rounded-xl border border-[var(--brand-gray)]/50 p-3 bg-white">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div>
                          <div className="font-semibold text-[var(--brand-dark)]">{p.name}</div>
                          <div className="text-xs text-slate-500">
                            {p.fromAge} → {p.toAge} anos
                            {age > p.toAge && <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200">fase já passou</span>}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                        <div>
                          <Label>Poupança mensal na fase (BRL)</Label>
                          <NumericInputBRSigned value={p.monthlySaving} onChange={(v) => updatePhase(p.id, { monthlySaving: v })} placeholder="0" />
                        </div>

                        <div>
                          <Label>Retorno real anual na fase (% a.a.)</Label>
                          <BaseInput
                            type="number"
                            step={0.1}
                            value={p.realReturnAnnual}
                            onChange={(e) => updatePhase(p.id, { realReturnAnnual: Number(e.target.value) || 0 })}
                          />
                        </div>

                        {showAdvanced && (
                          <div className="sm:col-span-2">
                            <Label>Objetivo de patrimônio ao final da fase (BRL)</Label>
                            <NumericInputBR
                              value={p.targetEndWealth || 0}
                              onChange={(v) => updatePhase(p.id, { targetEndWealth: v || undefined })}
                              placeholder="0"
                            />
                            <p className="text-[11px] text-slate-500 mt-1">
                              Se preencher, aparece “gap vs objetivo” no resumo abaixo.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {showAdvanced && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <div className="font-semibold text-slate-800 mb-1">Resumo (fim de cada fase)</div>
                    <div className="space-y-1">
                      {phaseSummaries.map((p) => (
                        <div key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-700">
                            {p.name} ({p.fromAge}–{p.toAge})
                          </span>
                          <span className="tabular-nums">
                            {p.endWealth == null ? (
                              <span className="text-slate-400">—</span>
                            ) : (
                              <>
                                <span className="text-slate-800">{formatCurrency(p.endWealth, "BRL")}</span>
                                {p.target != null && (
                                  <span className={`ml-2 ${p.diff != null && p.diff >= 0 ? "text-emerald-700" : "text-amber-800"}`}>
                                    ({p.diff != null ? (p.diff >= 0 ? "+" : "") + formatCurrency(p.diff, "BRL") : ""} vs meta)
                                  </span>
                                )}
                              </>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {showAdvanced && (
                <>
                  {/* Aportes pontuais */}
                  <div className="pt-2 space-y-3 border-t border-[var(--brand-gray)]/40">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <Label>Contribuições pontuais (valor e mês a partir de agora)</Label>
                      <Button variant="outline" onClick={addLump}>＋</Button>
                    </div>
                    <div className="space-y-2">
                      {lumpSums.map((ls) => (
                        <div key={ls.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:items-end">
                          <div className="col-span-12 sm:col-span-6">
                            <Label>Valor (BRL)</Label>
                            <NumericInputBR value={ls.amount} onChange={(n) => updateLump(ls.id, "amount", n)} />
                          </div>
                          <div className="col-span-12 sm:col-span-4">
                            <Label><span className="whitespace-nowrap">Mês em que entra</span></Label>
                            <BaseInput type="number" min={1} max={monthsTo100} value={ls.month} onChange={(e) => updateLump(ls.id, "month", Number(e.target.value) || 1)} />
                            <p className="text-xs text-slate-500 mt-1 sm:hidden">1 = próximo mês …</p>
                          </div>
                          <div className="col-span-12 sm:col-span-2 flex justify-start sm:justify-end mt-1 sm:mt-0">
                            <Button variant="outline" onClick={() => removeLump(ls.id)}>－</Button>
                          </div>
                        </div>
                      ))}
                      {lumpSums.length === 0 && <p className="text-xs text-slate-500">Nenhum aporte único adicionado.</p>}
                    </div>
                  </div>

                  {/* SWR & Aposentadoria */}
                  <div className="pt-3 space-y-4 border-t border-[var(--brand-gray)]/40">
                    <div>
                      <Label>SWR — Taxa segura de retirada (% a.a.)</Label>
                      <SwrSlider value={retirement.swrPct} onChange={(v) => setRetirement((r) => ({ ...r, swrPct: v }))} min={2.5} max={8} step={0.1} />
                    </div>

                    <div>
                      <Label>Retorno real na aposentadoria (% a.a.)</Label>
                      <BaseInput
                        type="number"
                        step={0.1}
                        value={retirement.realReturnAnnual}
                        onChange={(e) => setRetirement((r) => ({ ...r, realReturnAnnual: Number(e.target.value) || 0 }))}
                      />
                      {Math.abs(retirement.swrPct - retirement.realReturnAnnual) > 0.01 && (
                        <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 px-3 py-2 text-xs">
                          <span className="font-semibold">Atenção:</span> se o retorno real na aposentadoria for menor que o SWR, a perpetuidade pode não acontecer.
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </Section>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-2 space-y-6">
            {/* HERO */}
            <Section>
              <div className="grid md:grid-cols-5 gap-6 items-center">
                <div className="md:col-span-3">
                  <div className="text-xs text-slate-500">Número mágico (SWR)</div>
                  <div className="mt-1 text-4xl md:text-5xl font-extrabold tracking-tight text-[var(--brand-dark)]">
                    {formatCurrency(targetWealth, "BRL")}
                  </div>

                  <div className="text-slate-600 text-sm">
                    <div className="text-slate-500 text-xs mt-1">
                      SWR necessário com seus inputs: {impliedSWRPct != null ? <strong>{formatNumber(impliedSWRPct, 2)}% a.a.</strong> : "—"}
                      {impliedSWRPct && Math.abs(impliedSWRPct - retirement.swrPct) >= 0.05 && (
                        <span className="ml-2 opacity-80">
                          ({impliedSWRPct > retirement.swrPct ? "acima do que você setou" : "abaixo do que você setou"})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <div className="text-xs text-slate-500">Progresso rumo ao número mágico</div>
                  <div className="mt-1 text-3xl font-bold tabular-nums">
                    {new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(progressPct)}%
                  </div>

                  <div className="mt-2">
                    <div className="h-3 w-full rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(100, progressPct))}>
                      <div className="h-full bg-[var(--brand-lime)] rounded-full" style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }} />
                    </div>
                  </div>

                  <div
                    className={`mt-2 inline-flex items-center rounded-lg border px-3 py-2 text-xs ${
                      gap > 0 ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"
                    }`}
                  >
                    {gap > 0 ? (
                      <span>Faltam {formatCurrency(gap, "BRL")} para o número mágico.</span>
                    ) : (
                      <span>Meta atingida com as premissas atuais.</span>
                    )}
                  </div>
                </div>
              </div>
            </Section>

            {/* Cards secundários */}
            <Section>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border p-4 min-h-[148px]">
                  <div className="text-xs text-slate-500">Patrimônio ao aposentar</div>
                  <div className="text-2xl font-semibold">{formatCurrency(wealthAtRetire, "BRL")}</div>
                  <div className="text-xs text-slate-600">Aposentadoria: {retirement.fromAge} anos</div>
                  <div className="text-xs text-slate-600 mt-1">
                    Pode gastar sem consumir o patrimônio: {formatCurrency(sustainableMonthlySWR, "BRL")}/mês (com {formatNumber(retirement.realReturnAnnual, 1)}% real a.a.)
                  </div>
                </div>

                <div className={`rounded-xl border p-4 min-h-[148px] ${hasPerpetuity ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
                  <div className="text-xs text-slate-600">{hasPerpetuity ? "Perpetuidade" : "Cobertura estimada"}</div>
                  <div className="mt-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--brand-lime)]/10 text-[var(--brand-dark)] border border-[var(--brand-lime)]/40">
                      com gasto de {formatCurrency(retirement.monthlySpend, "BRL")}/mês
                    </span>
                  </div>
                  <div className="text-2xl font-semibold">{hasPerpetuity ? "Atingível" : `${formatNumber(runwayY, 1)} anos`}</div>
                  <div className="text-xs text-slate-700">{hasPerpetuity ? <>Com {formatNumber(retirement.realReturnAnnual, 1)}% real a.a.</> : <>até ~{formatNumber(endAge, 1)} anos de idade</>}</div>
                </div>

                <div className="rounded-xl border p-4 min-h-[148px]">
                  <div className="text-xs text-slate-500">Diagnóstico rápido</div>
                  <div className="text-sm text-slate-700">
                    {gap > 0 ? "Você precisa aumentar poupança, retorno (por fase), ou aportar valores pontuais." : "Seu cenário já bate o número mágico."}
                  </div>
                  <div className="text-xs text-slate-600 mt-2">
                    Ajuste por fase para testar “carreira boa”, “carreira média”, “queda de renda”, “último contrato grande” etc.
                  </div>
                </div>
              </div>
            </Section>

            {/* Gráfico */}
            <Section>
              <p className="font-semibold mb-2">Projeção (valores reais)</p>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={chartData} margin={{ top: 44, right: 20, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="Meses"
                      ticks={yearTicks}
                      tickFormatter={(m) => {
                        const anos = Math.round(Number(m) / 12);
                        const idade = age + anos;
                        return `${idade} anos`;
                      }}
                    />
                    <YAxis tickFormatter={(v) => new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(v)} />
                    {monthsToRetire > 0 && <ReferenceArea x1={retireLine} x2={monthsTo100} fill="var(--brand-dark)" fillOpacity={0.05} />}
                    {monthsToRetire > 0 && (
                      <ReferenceLine
                        x={retireLine}
                        stroke="var(--brand-dark)"
                        strokeDasharray="4 4"
                        label={{ value: `Aposentadoria (${retirement.fromAge} anos)`, position: "top", fill: "var(--brand-dark)", fontSize: 12, offset: 14 }}
                      />
                    )}
                    <Legend />
                    <Area type="monotone" dataKey="Patrimônio projetado (real)" stroke="var(--brand-dark)" fill="var(--brand-dark)" strokeWidth={2} fillOpacity={0.15} />
                    <Area type="monotone" dataKey="Meta de aposentadoria (SWR)" stroke="var(--brand-lime)" fill="var(--brand-lime)" strokeWidth={2} fillOpacity={0.12} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Marcadores de fase */}
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {phases.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <div className="font-semibold text-slate-800">{p.name}</div>
                    <div className="text-slate-600">{p.fromAge}–{p.toAge} anos · poupa {formatCurrency(p.monthlySaving, "BRL")}/mês · {formatNumber(p.realReturnAnnual, 1)}% real a.a.</div>
                  </div>
                ))}
              </div>
            </Section>

            <Section>
              <p className="font-semibold mb-2">Como usar (rápido)</p>
              <ol className="list-decimal pl-5 space-y-1 text-sm text-slate-700">
                <li>Preencha idade atual, patrimônio atual e o gasto mensal na aposentadoria (valores reais).</li>
                <li>Edite as fases: poupança mensal e retorno real em cada etapa da carreira.</li>
                <li>No avançado, ajuste SWR, retorno na aposentadoria e adicione aportes pontuais (mês a partir de agora).</li>
                <li>Veja o número mágico, o patrimônio aos {retirement.fromAge} anos e a cobertura na aposentadoria.</li>
              </ol>
              <p className="text-xs text-slate-500 mt-2">MVP educativo; não é aconselhamento financeiro.</p>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}
