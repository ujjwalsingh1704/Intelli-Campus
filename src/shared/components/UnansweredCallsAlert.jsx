import { useEffect, useState } from "react";
import { PhoneMissed, RefreshCw, AlertCircle } from "lucide-react";
import { eventService } from "../services/campusService";

export function UnansweredCallsAlert() {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    eventService
      .getUnansweredCalls()
      .then(({ data }) => setCalls(Array.isArray(data) ? data : []))
      .catch(() => setCalls([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <PhoneMissed className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">
              Unanswered Event Voice Calls
            </h3>
            <p className="text-xs text-gray-500">
              Students who did not pick up OmniDimension reminder calls
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50"
          title="Refresh unanswered calls"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500 py-4">Checking call logs...</p>
      ) : calls.length === 0 ? (
        <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-700">
          All scheduled event voice calls have been answered or none are overdue.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {calls.map((log) => (
            <div
              key={log._id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/40 px-4 py-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {log.studentName || log.studentId?.name || "Student"}{" "}
                    <span className="text-xs font-normal text-gray-500">
                      did not pick up the call
                    </span>
                  </p>
                  <p className="text-xs text-gray-600">
                    Event: <span className="font-medium">{log.eventId?.title || "Event Reminder"}</span>
                    {log.eventId?.time ? ` • ${log.eventId.time}` : ""}
                    {log.eventId?.venue ? ` (${log.eventId.venue})` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-700">
                  {log.status}
                </span>
                <span className="text-gray-500">
                  {log.attemptsMade}/{log.maxAttempts} attempts
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
