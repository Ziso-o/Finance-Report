import { useMemo, useRef, useState } from 'react';
import type { Candle } from '../../shared/ticker';
import { formatAxisPrice, formatSignedPct, formatVolume } from '../lib/priceFormat';

interface Props {
  candles: Candle[];
  sma20: (number | null)[];
  sma60: (number | null)[];
  currency: string;
}

// dataviz 팔레트 (다크 서피스 #18181f 검증 완료 — 4색 PASS, 최악 인접 ΔE 41.3)
const UP = '#e66767'; // 상승 (국내 관례: 빨강)
const DOWN = '#3987e5'; // 하락 (파랑)
const SMA20_C = '#c98500';
const SMA60_C = '#199e70';
const GRID = '#2a2a33';
const AXIS_INK = '#9a9aa5';

const W = 800;
const PRICE_H = 300;
const VOL_H = 64;
const GAP = 14;
const H = PRICE_H + GAP + VOL_H;
const PAD_L = 8;
const PAD_R = 56;

function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min;
  if (span <= 0) return [min];
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const start = Math.ceil(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + 1e-9; v += step) out.push(v);
  return out;
}

function linePath(xs: number[], ys: (number | null)[]): string {
  let d = '';
  for (let i = 0; i < xs.length; i++) {
    const y = ys[i];
    if (y == null) continue;
    d += d === '' || ys[i - 1] == null ? `M${xs[i].toFixed(1)},${y.toFixed(1)}` : `L${xs[i].toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}

export default function CandleChart({ candles, sma20, sma60, currency }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const model = useMemo(() => {
    const n = candles.length;
    const plotW = W - PAD_L - PAD_R;
    const xAt = (i: number) => PAD_L + ((i + 0.5) / n) * plotW;
    const lows = candles.map((c) => c.l);
    const highs = candles.map((c) => c.h);
    const minP = Math.min(...lows);
    const maxP = Math.max(...highs);
    const padP = (maxP - minP || maxP * 0.02 || 1) * 0.05;
    const lo = minP - padP;
    const hi = maxP + padP;
    const yAt = (p: number) => PRICE_H - ((p - lo) / (hi - lo)) * PRICE_H;
    const maxV = Math.max(...candles.map((c) => c.v), 1);
    const volY = (v: number) => (v / maxV) * (VOL_H - 4);
    const bw = Math.max(1.5, Math.min(9, (plotW / n) * 0.66));
    // x축 날짜 눈금 ~5개
    const tickIdx = Array.from({ length: Math.min(5, n) }, (_, k) =>
      Math.round((k / Math.min(4, n - 1)) * (n - 1)),
    );
    return { n, xAt, yAt, lo, hi, volY, bw, tickIdx, plotW };
  }, [candles]);

  if (candles.length === 0) return <p className="empty-note">차트 데이터가 없습니다</p>;

  const { n, xAt, yAt, volY, bw, tickIdx } = model;
  const xs = candles.map((_, i) => xAt(i));
  const ticks = niceTicks(model.lo, model.hi);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - PAD_L) / model.plotW) * n - 0.5);
    setHover(i >= 0 && i < n ? i : null);
  };

  const h = hover != null ? candles[hover] : null;
  const hPrev = hover != null && hover > 0 ? candles[hover - 1] : null;
  const tooltipLeftSide = hover != null && xAt(hover) > W * 0.62;

  return (
    <div className="chart-wrap">
      <div className="chart-legend">
        <span className="legend-item"><span className="legend-swatch" style={{ background: UP }} /> 상승</span>
        <span className="legend-item"><span className="legend-swatch" style={{ background: DOWN }} /> 하락</span>
        <span className="legend-item"><span className="legend-line" style={{ background: SMA20_C }} /> SMA20</span>
        <span className="legend-item"><span className="legend-line" style={{ background: SMA60_C }} /> SMA60</span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="candle-svg"
        role="img"
        aria-label="가격 캔들차트와 SMA20/60, 거래량"
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        {/* 가격 그리드 + y축 라벨 */}
        {ticks.map((tv) => (
          <g key={tv}>
            <line x1={PAD_L} x2={W - PAD_R} y1={yAt(tv)} y2={yAt(tv)} stroke={GRID} strokeWidth={1} />
            <text x={W - PAD_R + 6} y={yAt(tv) + 4} fill={AXIS_INK} fontSize={11} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatAxisPrice(tv, currency)}
            </text>
          </g>
        ))}

        {/* 캔들 */}
        {candles.map((c, i) => {
          const up = c.c >= c.o;
          const color = up ? UP : DOWN;
          const x = xs[i];
          const yO = yAt(c.o);
          const yC = yAt(c.c);
          const top = Math.min(yO, yC);
          const bodyH = Math.max(1, Math.abs(yO - yC));
          return (
            <g key={c.t}>
              <line x1={x} x2={x} y1={yAt(c.h)} y2={yAt(c.l)} stroke={color} strokeWidth={1} />
              <rect x={x - bw / 2} y={top} width={bw} height={bodyH} fill={color} rx={bw > 3 ? 1 : 0} />
            </g>
          );
        })}

        {/* SMA 오버레이 */}
        <path d={linePath(xs, sma20.map((v) => (v == null ? null : yAt(v))))} fill="none" stroke={SMA20_C} strokeWidth={2} />
        <path d={linePath(xs, sma60.map((v) => (v == null ? null : yAt(v))))} fill="none" stroke={SMA60_C} strokeWidth={2} />

        {/* x축 날짜 라벨 */}
        {tickIdx.map((i, k) => (
          <text
            key={i}
            x={xs[i]}
            y={PRICE_H + 12}
            fill={AXIS_INK}
            fontSize={11}
            textAnchor={k === 0 ? 'start' : k === tickIdx.length - 1 ? 'end' : 'middle'}
          >
            {candles[i].t.slice(2)}
          </text>
        ))}

        {/* 거래량 미니 패널 (동일 x축, 별도 y축 — 이중축 아님) */}
        <g transform={`translate(0, ${PRICE_H + GAP})`}>
          <line x1={PAD_L} x2={W - PAD_R} y1={VOL_H} y2={VOL_H} stroke={GRID} strokeWidth={1} />
          {candles.map((c, i) => (
            <rect
              key={c.t}
              x={xs[i] - bw / 2}
              y={VOL_H - volY(c.v)}
              width={bw}
              height={volY(c.v)}
              fill={c.c >= c.o ? UP : DOWN}
              opacity={0.45}
            />
          ))}
          <text x={W - PAD_R + 6} y={10} fill={AXIS_INK} fontSize={10}>거래량</text>
        </g>

        {/* 크로스헤어 + 툴팁 */}
        {h && hover != null && (
          <g pointerEvents="none">
            <line x1={xs[hover]} x2={xs[hover]} y1={0} y2={H} stroke={AXIS_INK} strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
            <g transform={`translate(${tooltipLeftSide ? xs[hover] - 172 : xs[hover] + 10}, 8)`}>
              <rect width={162} height={112} rx={8} fill="#101014" stroke={GRID} />
              <text x={10} y={18} fill="#e6e6ea" fontSize={12} fontWeight={700}>{h.t}</text>
              <text x={10} y={36} fill={AXIS_INK} fontSize={11}>
                시 {formatAxisPrice(h.o, currency)} · 고 {formatAxisPrice(h.h, currency)}
              </text>
              <text x={10} y={52} fill={AXIS_INK} fontSize={11}>
                저 {formatAxisPrice(h.l, currency)} · 종 {formatAxisPrice(h.c, currency)}
              </text>
              <text x={10} y={70} fill={h.c >= (hPrev?.c ?? h.o) ? UP : DOWN} fontSize={11} fontWeight={600}>
                전일比 {hPrev ? formatSignedPct((h.c / hPrev.c - 1) * 100) : '—'}
              </text>
              <text x={10} y={88} fill={AXIS_INK} fontSize={11}>거래량 {formatVolume(h.v)}</text>
              <text x={10} y={104} fill={AXIS_INK} fontSize={11}>
                <tspan fill={SMA20_C}>S20 {sma20[hover] != null ? formatAxisPrice(sma20[hover]!, currency) : '—'}</tspan>
                <tspan dx={8} fill={SMA60_C}>S60 {sma60[hover] != null ? formatAxisPrice(sma60[hover]!, currency) : '—'}</tspan>
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
