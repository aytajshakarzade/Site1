"use client";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTranslations } from "next-intl";
import { motion } from "motion/react";

type D = { label: string; value: number }[];
const PALETTE = ["#FF385C", "#222222", "#717171", "#00A699", "#FC642D", "#B0B0B0", "#484848"];

function Card({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.45 }} className="rounded-xl2 border border-line bg-white p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {children}
    </motion.section>
  );
}
const Empty = ({ text }: { text: string }) => <div className="grid h-[240px] place-items-center text-sm text-ink-muted">{text}</div>;

export function DashboardCharts({ trend, byRegion, byType }: { trend: D; byRegion: D; byType: D }) {
  const t = useTranslations("admin");
  const tip = { contentStyle: { borderRadius: 12, border: "1px solid #DDDDDD", fontSize: 13 } };
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="xl:col-span-2">
        <Card title={t("trend")}>
          {trend.every((d) => d.value === 0) ? <Empty text={t("noData")} /> : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trend} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBEBEB" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip {...tip} formatter={(v) => [v as number, t("count")]} />
                <Line type="monotone" dataKey="value" stroke="#FF385C" strokeWidth={2.5} dot={{ r: 3, fill: "#FF385C" }} animationDuration={900} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
      <Card title={t("byType")} delay={0.08}>
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={byType} dataKey="value" nameKey="label" innerRadius={55} outerRadius={90} paddingAngle={2} animationDuration={900}>
              {byType.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip {...tip} />
          </PieChart>
        </ResponsiveContainer>
        <ul className="mt-2 grid grid-cols-2 gap-1 text-xs">{byType.map((d, i) => <li key={d.label} className="flex items-center gap-1.5 truncate"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{d.label} · {d.value}</li>)}</ul>
      </Card>
      <div className="xl:col-span-3">
        <Card title={t("byRegion")} delay={0.12}>
          {byRegion.every((d) => d.value === 0) ? <Empty text={t("noData")} /> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byRegion} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBEBEB" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip {...tip} cursor={{ fill: "#F7F7F7" }} formatter={(v) => [v as number, t("count")]} />
                <Bar dataKey="value" fill="#222222" radius={[6, 6, 0, 0]} animationDuration={900} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  );
}
