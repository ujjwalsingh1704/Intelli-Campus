import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { TrendingDown, IndianRupee, Sparkles } from "lucide-react";
import { analyticsService } from "../services/campusService";

const CHANNEL_COLORS = {
  "Voice Call": "#EF4444",
  "SMS / Alert": "#10B981",
  Email: "#3B82F6",
  Calendar: "#8B5CF6",
};

const cleanLabel = (val) => String(val || "").replace(/WhatsApp/gi, "SMS / Alert");

export function ChannelEffectivenessChart() {
  const [data, setData] = useState({ overallChannels: [], perStudent: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsService
      .getChannelEffectiveness()
      .then(({ data: res }) => {
        setData({
          overallChannels: Array.isArray(res?.overallChannels)
            ? res.overallChannels.map((c) => ({ ...c, channel: cleanLabel(c.channel) }))
            : [],
          perStudent: Array.isArray(res?.perStudent) ? res.perStudent : [],
        });
      })
      .catch(() => setData({ overallChannels: [], perStudent: [] }))
      .finally(() => setLoading(false));
  }, []);

  const hasEngagement = data.overallChannels.some((c) => c.sent > 0);

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-emerald-600" />
            Channel Effectiveness & Cost Optimization
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Shows which communication channel each student responds to best so expensive voice calls can be replaced with low-cost text/calendar alerts.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
          <IndianRupee className="h-3.5 w-3.5" />
          Voice Rs. 2.50 vs SMS Rs. 0.40 vs Email Rs. 0.00
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500 py-8 text-center">Loading channel analytics...</p>
      ) : !hasEngagement ? (
        <div className="rounded-xl bg-gray-50 border border-gray-200 p-6 text-center text-sm text-gray-500">
          Create an event to dispatch Voice, SMS / Alert, Email, and Calendar notifications and start tracking per-student channel effectiveness.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.overallChannels}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="channel" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
                <YAxis domain={[0, 100]} unit="%" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
                <Tooltip
                  formatter={(value, _name, props) => [
                    `${value}% (${props.payload.engaged}/${props.payload.sent} engaged · $${props.payload.costPerMessage}/msg)`,
                    "Engagement Rate",
                  ]}
                  contentStyle={{ borderRadius: "8px", border: "1px solid #E5E7EB" }}
                />
                <Bar dataKey="engagementRate" radius={[6, 6, 0, 0]} barSize={36}>
                  {data.overallChannels.map((entry) => (
                    <Cell
                      key={entry.channel}
                      fill={CHANNEL_COLORS[entry.channel] || "#2563EB"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto max-h-64">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 text-gray-500 uppercase">
                <tr>
                  <th className="py-2 pr-2">Student</th>
                  <th className="py-2 px-2">Call</th>
                  <th className="py-2 px-2">SMS / Alert</th>
                  <th className="py-2 px-2">Email</th>
                  <th className="py-2 px-2">Cal</th>
                  <th className="py-2 pl-2">Best Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.perStudent.map((s) => (
                  <tr key={s.studentId} className="hover:bg-gray-50">
                    <td className="py-2 pr-2">
                      <p className="font-semibold text-gray-900">{s.name}</p>
                      <p className="text-[11px] text-gray-500">{cleanLabel(s.insight)}</p>
                    </td>
                    <td className="py-2 px-2 font-mono">{s.callRate}%</td>
                    <td className="py-2 px-2 font-mono text-emerald-700 font-semibold">{s.whatsappRate}%</td>
                    <td className="py-2 px-2 font-mono text-blue-700">{s.emailRate}%</td>
                    <td className="py-2 px-2 font-mono text-violet-700">{s.calendarRate}%</td>
                    <td className="py-2 pl-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-700">
                        <Sparkles className="h-3 w-3" />
                        {cleanLabel(s.recommendedChannel)}
                      </span>
                      {s.estimatedSavingsPct > 0 && (
                        <p className="text-[10px] text-emerald-600 mt-0.5">
                          Saves ~{s.estimatedSavingsPct}% vs Call
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
