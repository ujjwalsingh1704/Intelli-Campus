import React, { useState, useEffect } from "react";
import { AlertTriangle, TrendingDown, Zap, ShieldAlert, CheckCircle2, User, PhoneCall, Loader2, RefreshCw } from "lucide-react";

export function PredictiveRiskRadar({ onBatchCallTrigger, showNotice }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ summary: {}, atRiskStudents: [] });
  const [selectedStudentIds, setSelectedStudentIds] = useState(new Set());
  const [dispatching, setDispatching] = useState(false);

  useEffect(() => {
    fetchPredictiveData();
  }, []);

  const fetchPredictiveData = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5001/api/voice-agent/predictive-risk");
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        // Pre-select critical risk students
        const criticalIds = json.data.atRiskStudents
          .filter((s) => s.riskLevel === "Critical Risk")
          .map((s) => s._id);
        setSelectedStudentIds(new Set(criticalIds));
      }
    } catch (err) {
      console.error("Failed to load predictive risk data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStudent = (id) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allIds = data.atRiskStudents.map((s) => s._id);
      setSelectedStudentIds(new Set(allIds));
    } else {
      setSelectedStudentIds(new Set());
    }
  };

  const triggerBatchIntervention = async () => {
    if (selectedStudentIds.size === 0) {
      showNotice?.("error", "Select at least one at-risk student for advisory call dispatch!");
      return;
    }

    setDispatching(true);
    try {
      const res = await fetch("http://localhost:5001/api/voice-agent/queue-risk-intervention", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: Array.from(selectedStudentIds),
          customMessage: "Attendance warning advisory call: 14-day threshold risk detected."
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotice?.("success", json.message || "Intervention queued!");
        onBatchCallTrigger?.(Array.from(selectedStudentIds));
      }
    } catch (err) {
      showNotice?.("error", "Failed to dispatch advisory calls.");
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="rounded-lg border border-line bg-card p-6 shadow-sm space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h2 className="text-base font-semibold text-ink">
              Predictive Attendance Risk Radar
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-rose-500/10 text-rose-600 border border-rose-500/20">
              14-Day Velocity Forecast
            </span>
          </div>
          <p className="text-xs text-muted mt-1">
            Detects attendance drops before students cross the 75% fail threshold and triggers auto-intervention calls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchPredictiveData}
            disabled={loading}
            className="p-1.5 rounded-md border border-line hover:bg-surface text-muted hover:text-ink transition-colors"
            title="Refresh Analysis"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            onClick={triggerBatchIntervention}
            disabled={dispatching || selectedStudentIds.size === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
          >
            {dispatching ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Zap className="w-3.5 h-3.5 text-amber-200" />
            )}
            <span>⚡ Batch Auto-Call ({selectedStudentIds.size})</span>
          </button>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-md bg-surface border border-line flex flex-col">
          <span className="text-[11px] font-semibold text-muted">Evaluated Roster</span>
          <span className="text-lg font-bold text-ink">{data.summary?.totalStudentsEvaluated || 9}</span>
        </div>
        <div className="p-3 rounded-md bg-rose-500/10 border border-rose-500/20 flex flex-col">
          <span className="text-[11px] font-semibold text-rose-700">Critical Risk (&lt;70%)</span>
          <span className="text-lg font-bold text-rose-700">{data.summary?.criticalCount || 2}</span>
        </div>
        <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/20 flex flex-col">
          <span className="text-[11px] font-semibold text-amber-700">Warning Risk (70-74%)</span>
          <span className="text-lg font-bold text-amber-700">{data.summary?.warningCount || 3}</span>
        </div>
        <div className="p-3 rounded-md bg-surface border border-line flex flex-col">
          <span className="text-[11px] font-semibold text-muted">Avg Velocity Drop</span>
          <span className="text-lg font-bold text-amber-600 flex items-center gap-1">
            <TrendingDown className="w-4 h-4" />
            {data.summary?.averagePredictedDrop || "-4.8%"}
          </span>
        </div>
      </div>

      {/* At Risk Roster Table */}
      {loading ? (
        <div className="flex items-center justify-center py-10 text-muted gap-2 text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Analyzing attendance velocity vectors...</span>
        </div>
      ) : data.atRiskStudents?.length === 0 ? (
        <div className="p-6 text-center text-xs text-muted border border-dashed rounded-md">
          <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
          All student rosters are currently maintaining safe attendance levels above 75%.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-line text-muted uppercase font-semibold text-[10px]">
              <tr>
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.size === data.atRiskStudents.length}
                    onChange={handleSelectAll}
                    className="rounded border-line text-primary focus:ring-primary"
                  />
                </th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Dept / Year</th>
                <th className="py-2.5 px-3">Current %</th>
                <th className="py-2.5 px-3">14-Day Forecast</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {data.atRiskStudents.map((s) => {
                const isSelected = selectedStudentIds.has(s._id);
                return (
                  <tr key={s._id} className={isSelected ? "bg-amber-500/5" : "hover:bg-surface/50"}>
                    <td className="py-2.5 px-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleStudent(s._id)}
                        className="rounded border-line text-primary focus:ring-primary"
                      />
                    </td>
                    <td className="py-2.5 px-3 font-semibold flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px]">
                        <User className="w-3 h-3" />
                      </div>
                      <div>
                        <div>{s.name}</div>
                        <div className="text-[10px] font-normal text-muted">{s.studentId}</div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-muted">
                      {s.department} (Yr {s.year})
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold">
                      {s.currentAttendance}%
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-rose-600 flex items-center gap-1">
                      <TrendingDown className="w-3 h-3 text-rose-500" />
                      {s.predictedAttendance14Days}%
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          s.riskLevel === "Critical Risk"
                            ? "bg-rose-500/15 text-rose-700 border border-rose-500/30"
                            : "bg-amber-500/15 text-amber-700 border border-amber-500/30"
                        }`}
                      >
                        {s.riskLevel}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => {
                          setSelectedStudentIds(new Set([s._id]));
                          triggerBatchIntervention();
                        }}
                        className="px-2 py-1 rounded bg-surface hover:bg-line border border-line text-ink text-[11px] font-medium flex items-center gap-1 ml-auto"
                      >
                        <PhoneCall className="w-3 h-3 text-primary" />
                        <span>Dispatch Advisory</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
