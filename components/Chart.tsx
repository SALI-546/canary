"use client";
import { useEffect, useRef, useState } from "react";
import { AreaSeries, CandlestickSeries, ColorType, createChart, HistogramSeries, PriceScaleMode, type IChartApi, type ISeriesApi, type UTCTimestamp } from "lightweight-charts";
import type { Candle } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import { price, usd } from "@/lib/format";
import { Source } from "./Source";

const FRAMES = ["1m", "5m", "15m", "1h", "4h", "1d"];
const MIN = 5; // fewer candles than this draw a shape that means nothing

function Canvas({ candles, log, line }: { candles: Candle[]; log: boolean; line: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const refs = useRef<{ chart: IChartApi; bars: ISeriesApi<"Candlestick">; area: ISeriesApi<"Area">; vol: ISeriesApi<"Histogram"> } | null>(null);
  const fitted = useRef(false);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const c = (k: string) => css.getPropertyValue(k).trim();
    const chart = createChart(box.current!, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: c("--mute"), fontFamily: getComputedStyle(document.body).fontFamily },
      grid: { vertLines: { visible: false }, horzLines: { color: c("--line") } },
      rightPriceScale: { borderVisible: false, minimumWidth: 84, entireTextOnly: true },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true, timeVisible: true, secondsVisible: false },
      crosshair: { mode: 0 },
      handleScroll: { vertTouchDrag: false, mouseWheel: false }, handleScale: { mouseWheel: false },
      localization: { priceFormatter: (p: number) => p > 0 ? price(p) : "", locale: "en-US" },
    });
    const bars = chart.addSeries(CandlestickSeries, {
      upColor: c("--green"), downColor: c("--red"), wickUpColor: c("--green"), wickDownColor: c("--red"), borderVisible: false,
      priceFormat: { type: "price", precision: 12, minMove: 1e-12 },
    });
    const area = chart.addSeries(AreaSeries, { lineWidth: 2, priceFormat: { type: "price", precision: 12, minMove: 1e-12 } });
    const vol = chart.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    chart.subscribeCrosshairMove((e) => setHover((e.time as number | undefined) ?? null));
    refs.current = { chart, bars, area, vol };
    fitted.current = false;
    // Refit when the panel changes width, or the last-price tag would describe an off-screen candle.
    const width = new ResizeObserver(() => requestAnimationFrame(() => { if (refs.current?.chart === chart) chart.timeScale().fitContent(); }));
    width.observe(box.current!);
    return () => { width.disconnect(); refs.current = null; chart.remove(); };
  }, []);

  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    const css = getComputedStyle(document.documentElement);
    const up = css.getPropertyValue("--green").trim(), down = css.getPropertyValue("--red").trim();
    r.bars.setData(candles.map(([t, open, high, low, close]) => ({ time: t as UTCTimestamp, open, high, low, close })));
    r.vol.setData(candles.map(([t, o, , , cl, v]) => ({ time: t as UTCTimestamp, value: v, color: (cl >= o ? up : down) + "55" })));
    // The line stays neutral: green would read as "good" on a page whose colours mean safety.
    const tint = css.getPropertyValue("--chart").trim();
    r.area.applyOptions({ lineColor: tint, topColor: tint + "30", bottomColor: tint + "00" });
    r.area.setData(candles.map(([t, , , , close]) => ({ time: t as UTCTimestamp, value: close })));
    if (!fitted.current && candles.length) { const scale = r.chart.timeScale(); requestAnimationFrame(() => { if (refs.current === r) scale.fitContent(); }); fitted.current = true; }
  }, [candles]);

  useEffect(() => {
    refs.current?.bars.priceScale().applyOptions({ mode: log ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal, scaleMargins: { top: 0.08, bottom: 0.24 } });
  }, [log]);

  useEffect(() => {
    refs.current?.bars.applyOptions({ visible: !line });
    refs.current?.area.applyOptions({ visible: line });
  }, [line]);

  const k = candles.find((x) => x[0] === hover) ?? candles[candles.length - 1];
  return (
    <>
      <p className="legend num">{line ? <span>Price {price(k[4])}</span> : <><span>Open {price(k[1])}</span><span>High {price(k[2])}</span><span>Low {price(k[3])}</span><span>Close {price(k[4])}</span></>}<span>Traded {usd(k[5])}</span></p>
      <div className="chart" role="img" aria-label={`Price chart, last price ${price(candles[candles.length - 1][4])}`}><div ref={box} /></div>
    </>
  );
}

export function Chart({ pool, ageMin }: { pool: string; ageMin: number | null }) {
  const a = ageMin ?? Infinity;
  const [frame, setFrame] = useState(a < 180 ? "1m" : a < 1440 ? "5m" : a < 10_080 ? "15m" : a < 43_200 ? "1h" : "4h");
  const [line, setLine] = useState(true);
  const box = useRef<HTMLElement>(null);
  const [choice, setChoice] = useState<boolean | null>(null);
  const { data, error, retry, last } = usePoll<Candle[]>(`/api/chart/${pool}?frame=${frame}`, 30_000);
  // Keep the old candles up while new ones load, but never another token's.
  const loading = !data && last.url.startsWith(`/api/chart/${pool}?`) && !!last.data;
  const candles = (data ?? (loading ? last.data : null))?.filter((c) => c[3] > 0);
  // A 20x range is unreadable on a linear scale.
  const wide = !!candles?.length && Math.max(...candles.map((c) => c[2])) / Math.min(...candles.map((c) => c[3])) > 20;
  const log = choice ?? wide;

  return (
    <section className="panel chartpanel" aria-label="Price chart" aria-busy={loading} ref={box}>
      <div className="bar">
        <div className="seg" role="group" aria-label="Candle length">
          {FRAMES.map((f) => <button key={f} aria-pressed={frame === f} onClick={() => setFrame(f)}>{f}</button>)}
        </div>
        <div className="row"><div className="seg" role="group" aria-label="Chart style">
          <button aria-pressed={line} onClick={() => setLine(true)}>Line</button>
          <button aria-pressed={!line} onClick={() => setLine(false)}>Candles</button>
        </div>
        <div className="seg"><button aria-pressed={log} onClick={() => setChoice(!log)}>Log</button><button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())}>Full screen</button></div></div>
      </div>
      {(candles?.length ?? 0) >= MIN ? <Canvas key={last.url} candles={candles!} log={log} line={line} />
        : error ? <div className="row"><span className="mute">{error}</span><button className="btn quiet" onClick={retry}>Try again</button></div>
        : <div className={`chart ${data ? "none" : ""}`} style={{ display: "grid", placeItems: "center" }}><span className="mute">{data ? "Too few trades to draw a chart at this candle length." : "Loading chart…"}</span></div>}
      <Source what="Price data by" />
    </section>
  );
}
