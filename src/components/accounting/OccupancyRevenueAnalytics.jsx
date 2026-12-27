import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useI18n } from "../../i18n";
import { formatMoney } from "../../hotelEngine";

function compactAxis(value) {
  const n = Number(value) || 0;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(Math.round(n));
}

function AnalyticsTooltip({ active, payload, label, money, lang }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="hb-recharts-tooltip">
      <div className="hb-recharts-tooltip-title">{label}</div>
      {payload.map((entry, idx) => {
        const isPct =
          entry.dataKey === "occupancyPct" ||
          String(entry.name || "").includes("%");
        const val = isPct
          ? `${Number(entry.value || 0).toFixed(1)}%`
          : money(entry.value || 0);
        return (
          <div key={idx} className="hb-recharts-tooltip-row">
            <span className="hb-recharts-dot" style={{ background: entry.color }} />
            <span>{entry.name}:</span>
            <strong dir="ltr">{val}</strong>
          </div>
        );
      })}
      {row && typeof row.adr === "number" && (
        <div className="hb-recharts-tooltip-foot">
          <span>ADR: {money(row.adr)}</span>
          <span>RevPAR: {money(row.revpar)}</span>
          <span>
            {lang === "ar" ? "الليالي" : "Nights"}: {row.occupiedRoomNights}/
            {row.availableRoomNights}
          </span>
        </div>
      )}
    </div>
  );
}

export function OccupancyRevenueAnalytics({ hotel, analytics, fiscalYear }) {
  const { lang, t } = useI18n();
  const [secondaryMode, setSecondaryMode] = useState("occupancy"); // occupancy | adr
  const currency = hotel?.currency || "SAR";
  const money = (v) => formatMoney(Math.round(Number(v) || 0), currency, lang);

  const brand = hotel?.theme?.brandColor || hotel?.theme?.olive || "#8a5d34";
  const vermilion = hotel?.theme?.vermilion || "#b64b2a";
  const palette = useMemo(
    () => ({
      revenue: brand,
      expenses: vermilion,
      budget: "#7f8c96",
      occupancy: "#2e8b67",
      adr: brand,
      revpar: "#3b82a6",
      pie: [brand, "#2e8b67", "#3b82a6", vermilion, "#9a7c4f"],
    }),
    [brand, vermilion],
  );

  const chartData = useMemo(
    () =>
      (analytics?.monthlySeries || []).map((m) => ({
        ...m,
        monthLabel: lang === "ar" ? m.monthAr : m.monthEn,
      })),
    [analytics, lang],
  );

  const deptData = useMemo(
    () =>
      (analytics?.departmentMix || []).map((d) => ({
        ...d,
        displayName: lang === "ar" ? d.nameAr : d.name,
      })),
    [analytics, lang],
  );

  if (!analytics) return null;

  const { summary } = analytics;

  return (
    <div className="hb-erp-analytics" data-testid="erp-recharts-analytics">
      {/* Hospitality Occupancy & Yield KPI Strip */}
      <div className="hb-kpi-grid hb-erp-analytics-kpis">
        <div>
          <span className="label">{t("erpKpiOccupancy")}</span>
          <strong data-testid="erp-avg-occupancy">{summary.avgOccupancyPct}%</strong>
          <small>
            {t("erpPeakMonth")}:{" "}
            {lang === "ar" ? summary.peakMonthAr : summary.peakMonthEn} (
            {summary.peakOccupancyPct}%)
          </small>
        </div>
        <div>
          <span className="label">{t("erpKpiAdr")}</span>
          <strong data-testid="erp-avg-adr">{money(summary.avgAdr)}</strong>
          <small>FY {fiscalYear}</small>
        </div>
        <div>
          <span className="label">{t("erpKpiRevpar")}</span>
          <strong data-testid="erp-avg-revpar">{money(summary.avgRevpar)}</strong>
          <small>
            {lang === "ar" ? "الإيراد لكل غرفة متاحة" : "Revenue per available room"}
          </small>
        </div>
        <div>
          <span className="label">{t("erpKpiRoomNights")}</span>
          <strong dir="ltr">
            {summary.totalOccupiedNights.toLocaleString()} /{" "}
            {summary.totalAvailableNights.toLocaleString()}
          </strong>
          <small>
            {analytics.totalUnits}{" "}
            {lang === "ar" ? "وحدة فندقية نشطة" : "active room units"}
          </small>
        </div>
      </div>

      {/* Primary Chart: Monthly Revenue, Expenses, Budget & Occupancy Rate % */}
      <section className="hb-share-box hb-erp-chart-box">
        <div className="hb-section-bar">
          <div>
            <span className="label">{t("erpAnalyticsTitle")}</span>
            <h3 className="hb-erp-chart-heading">{t("erpChartRevOcc")}</h3>
          </div>
          <div className="hb-erp-legend">
            <span>
              <i style={{ background: palette.revenue }} />
              {lang === "ar" ? "الإيرادات" : "Revenue"}
            </span>
            <span>
              <i style={{ background: palette.expenses }} />
              {lang === "ar" ? "المصروفات" : "Expenses"}
            </span>
            <span>
              <i style={{ background: palette.budget }} />
              {lang === "ar" ? "الميزانية" : "Budget"}
            </span>
            <span>
              <i style={{ background: palette.occupancy }} />
              {lang === "ar" ? "الإشغال %" : "Occupancy %"}
            </span>
          </div>
        </div>

        <div className="hb-recharts-wrap" dir="ltr">
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart
              data={chartData}
              margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis
                dataKey="monthLabel"
                tick={{ fill: "var(--ink)", fontSize: 11, opacity: 0.78 }}
                axisLine={{ stroke: "var(--line)" }}
                tickLine={false}
              />
              <YAxis
                yAxisId="money"
                tickFormatter={compactAxis}
                tick={{ fill: "var(--ink)", fontSize: 11, opacity: 0.72 }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <YAxis
                yAxisId="pct"
                orientation="right"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fill: palette.occupancy, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip
                content={<AnalyticsTooltip money={money} lang={lang} />}
              />
              <Bar
                yAxisId="money"
                dataKey="totalRevenue"
                name={lang === "ar" ? "الإيرادات الفعلية" : "Actual Revenue"}
                fill={palette.revenue}
                radius={[3, 3, 0, 0]}
                barSize={14}
                isAnimationActive={false}
              />
              <Bar
                yAxisId="money"
                dataKey="expenses"
                name={lang === "ar" ? "المصروفات الفعلية" : "Actual Expenses"}
                fill={palette.expenses}
                fillOpacity={0.82}
                radius={[3, 3, 0, 0]}
                barSize={14}
                isAnimationActive={false}
              />
              <Line
                yAxisId="money"
                type="monotone"
                dataKey="budgetRevenue"
                name={lang === "ar" ? "ميزانية الإيراد" : "Revenue Budget"}
                stroke={palette.budget}
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="pct"
                type="monotone"
                dataKey="occupancyPct"
                name={lang === "ar" ? "نسبة الإشغال %" : "Occupancy %"}
                stroke={palette.occupancy}
                strokeWidth={2.6}
                dot={{ r: 3.5, fill: palette.occupancy, strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary Row: Occupancy/ADR/RevPAR + Departmental Revenue Mix */}
      <div className="hb-erp-split-grid">
        <section className="hb-share-box hb-erp-chart-box">
          <div className="hb-section-bar">
            <span className="label">
              {secondaryMode === "occupancy"
                ? t("erpChartOccTrend")
                : t("erpChartAdrRevpar")}
            </span>
            <div className="hb-erp-chart-toggle" role="group">
              <button
                type="button"
                aria-pressed={secondaryMode === "occupancy"}
                onClick={() => setSecondaryMode("occupancy")}
                data-testid="erp-chart-mode-occupancy"
              >
                {t("erpToggleOccView")}
              </button>
              <button
                type="button"
                aria-pressed={secondaryMode === "adr"}
                onClick={() => setSecondaryMode("adr")}
                data-testid="erp-chart-mode-adr"
              >
                {t("erpToggleAdrView")}
              </button>
            </div>
          </div>

          <div className="hb-recharts-wrap" dir="ltr">
            {secondaryMode === "occupancy" ? (
              <ResponsiveContainer width="100%" height={235}>
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="hbOccGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={palette.occupancy} stopOpacity={0.38} />
                      <stop offset="95%" stopColor={palette.occupancy} stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fill: "var(--ink)", fontSize: 11, opacity: 0.78 }}
                    axisLine={{ stroke: "var(--line)" }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: "var(--ink)", fontSize: 11, opacity: 0.72 }}
                    axisLine={false}
                    tickLine={false}
                    width={42}
                  />
                  <Tooltip content={<AnalyticsTooltip money={money} lang={lang} />} />
                  <Area
                    type="monotone"
                    dataKey="occupancyPct"
                    name={lang === "ar" ? "نسبة الإشغال %" : "Occupancy %"}
                    stroke={palette.occupancy}
                    strokeWidth={2.4}
                    fill="url(#hbOccGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height={235}>
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fill: "var(--ink)", fontSize: 11, opacity: 0.78 }}
                    axisLine={{ stroke: "var(--line)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={compactAxis}
                    tick={{ fill: "var(--ink)", fontSize: 11, opacity: 0.72 }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip content={<AnalyticsTooltip money={money} lang={lang} />} />
                  <Bar
                    dataKey="adr"
                    name="ADR"
                    fill={palette.adr}
                    radius={[3, 3, 0, 0]}
                    barSize={12}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="revpar"
                    name="RevPAR"
                    fill={palette.revpar}
                    radius={[3, 3, 0, 0]}
                    barSize={12}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="hb-share-box hb-erp-chart-box">
          <div className="hb-section-bar">
            <span className="label">{t("erpChartDeptMix")}</span>
            <strong dir="ltr">{money(summary.totalRevenue)}</strong>
          </div>

          <div className="hb-erp-pie-layout">
            <div className="hb-erp-pie-canvas" dir="ltr">
              <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie
                    data={deptData}
                    dataKey="amount"
                    nameKey="displayName"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {deptData.map((entry, idx) => (
                      <Cell
                        key={entry.code}
                        fill={palette.pie[idx % palette.pie.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => money(val)}
                    contentStyle={{
                      background: "var(--paper)",
                      border: "1px solid var(--line)",
                      color: "var(--ink)",
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="hb-erp-pie-legend">
              {deptData.map((d, idx) => (
                <div key={d.code} className="hb-erp-pie-row">
                  <div className="hb-erp-pie-label">
                    <i
                      style={{
                        background: palette.pie[idx % palette.pie.length],
                      }}
                    />
                    <span>
                      <code dir="ltr">{d.code}</code> {d.displayName}
                    </span>
                  </div>
                  <div className="hb-erp-pie-val" dir="ltr">
                    <strong>{money(d.amount)}</strong>
                    <small>{d.sharePct}%</small>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
