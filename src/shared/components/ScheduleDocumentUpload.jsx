import { useState } from "react";
import { Upload, FileSpreadsheet, X, Loader2, CheckCircle2 } from "lucide-react";
import { eventService } from "../services/campusService";

export function ScheduleDocumentUpload({
  file,
  scheduleTable,
  onChange,
}) {
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState("");

  const handleFileSelect = async (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    setParseError("");
    setParsing(true);
    try {
      const { data } = await eventService.parseDocument(picked);
      onChange({
        file: picked,
        scheduleTable: data?.scheduleTable || null,
      });
    } catch (err) {
      setParseError(
        err?.response?.data?.message || "Could not parse document preview."
      );
      onChange({ file: picked, scheduleTable: null });
    } finally {
      setParsing(false);
    }
  };

  const handleClear = () => {
    setParseError("");
    onChange({ file: null, scheduleTable: null });
  };

  return (
    <div className="space-y-2 rounded-md border border-line bg-surface p-3">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <FileSpreadsheet className="h-4 w-4 text-primary" />
          Attach Schedule / Document (CSV, XLSX, TXT, JSON, PDF)
        </label>
        {file && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
          >
            <X className="h-3.5 w-3.5" /> Remove
          </button>
        )}
      </div>

      {!file ? (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-line bg-card px-4 py-4 text-center transition-colors hover:bg-surface">
          <Upload className="mb-1.5 h-5 w-5 text-muted" />
          <span className="text-xs font-medium text-ink">
            Click to upload CSV, Excel, TXT, JSON, or PDF/Image circular
          </span>
          <span className="mt-0.5 text-[11px] text-muted">
            Tabular files (CSV/XLSX/TXT/JSON) auto-convert into a student timetable
          </span>
          <input
            type="file"
            accept=".csv,.xlsx,.xls,.ods,.txt,.tsv,.md,.json,.pdf,.png,.jpg,.jpeg"
            className="hidden"
            onChange={handleFileSelect}
          />
        </label>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-md border border-line bg-card px-3 py-2 text-xs">
            <span className="font-medium text-ink">{file.name}</span>
            <span className="text-muted">
              {Math.max(1, Math.round(file.size / 1024))} KB
            </span>
          </div>

          {parsing && (
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Parsing timetable...
            </p>
          )}

          {parseError && (
            <p className="text-xs text-rose-600">{parseError}</p>
          )}

          {!parsing && scheduleTable && (
            <div className="space-y-1.5">
              <p className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Converted into timetable ({scheduleTable.rows.length} rows)
              </p>
              <div className="max-h-36 overflow-auto rounded border border-slate-300 bg-white">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      {scheduleTable.columns.map((col) => (
                        <th key={col} className="border border-slate-700 px-2 py-1">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {scheduleTable.rows.slice(0, 5).map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="border border-slate-200 px-2 py-1 text-slate-700">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!parsing && !scheduleTable && !parseError && (
            <p className="text-[11px] text-muted">
              File attached for student download (no tabular rows detected for auto-grid).
            </p>
          )}
        </div>
      )}
    </div>
  );
}
