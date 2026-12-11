import { useState } from "react";
import {
  Upload,
  FileSpreadsheet,
  FileText,
  X,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { eventService } from "../services/campusService";

export function ScheduleDocumentUpload({
  file,
  scheduleTable,
  onChange,
}) {
  const [csvFile, setCsvFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState("");
  const [autoFilled, setAutoFilled] = useState(false);

  const handleAutoFillSelect = async (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    setCsvFile(picked);
    setParseError("");
    setAutoFilled(false);
    setParsing(true);
    try {
      const { data } = await eventService.parseDocument(picked);
      setAutoFilled(Boolean(data?.extractedDetails?.title));
      onChange({
        file: file || null,
        scheduleTable: scheduleTable || null,
        extractedDetails: data?.extractedDetails || null,
      });
    } catch (err) {
      setParseError(
        err?.response?.data?.message || "Could not parse CSV file."
      );
      onChange({
        file: file || null,
        scheduleTable: scheduleTable || null,
        extractedDetails: null,
      });
    } finally {
      setParsing(false);
    }
  };

  const handleAttachmentSelect = async (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    const ext = picked.name.split(".").pop()?.toLowerCase() || "";
    if (["xlsx", "xls", "csv"].includes(ext)) {
      setParsing(true);
      try {
        const { data } = await eventService.parseDocument(picked);
        onChange({
          file: picked,
          scheduleTable: data?.scheduleTable || null,
          extractedDetails: null,
        });
      } catch {
        onChange({
          file: picked,
          scheduleTable: null,
          extractedDetails: null,
        });
      } finally {
        setParsing(false);
      }
      return;
    }

    onChange({
      file: picked,
      scheduleTable: null,
      extractedDetails: null,
    });
  };

  const clearCsv = () => {
    setCsvFile(null);
    setParseError("");
    setAutoFilled(false);
    onChange({
      file: file || null,
      scheduleTable: scheduleTable || null,
      extractedDetails: null,
    });
  };

  const clearAttachment = () => {
    onChange({
      file: null,
      scheduleTable: null,
      extractedDetails: null,
    });
  };

  const attachedFile = file || null;

  return (
    <div className="space-y-3 rounded-md border border-line bg-surface p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Section 1: CSV Auto-Fill Only */}
        <div className="rounded-md border border-line bg-card p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              Auto-Fill from CSV
            </span>
            {csvFile && (
              <button
                type="button"
                onClick={clearCsv}
                className="text-[11px] font-medium text-rose-600 hover:underline"
              >
                <X className="inline h-3 w-3" /> Clear
              </button>
            )}
          </div>
          <p className="text-[11px] text-muted">
            Upload a CSV file to auto-fill event title, date, time &amp; venue.
          </p>
          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/15">
            {parsing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span className="truncate">
              {parsing
                ? "Extracting..."
                : csvFile
                  ? csvFile.name
                  : "Upload CSV"}
            </span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleAutoFillSelect}
            />
          </label>
        </div>

        {/* Section 2: Separate File / Excel / PDF Upload for Students & Teachers */}
        <div className="rounded-md border border-line bg-card p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <FileText className="h-4 w-4 text-rose-600" />
              Upload File for Students &amp; Teachers
            </span>
            {attachedFile && (
              <button
                type="button"
                onClick={clearAttachment}
                className="text-[11px] font-medium text-rose-600 hover:underline"
              >
                <X className="inline h-3 w-3" /> Clear
              </button>
            )}
          </div>
          <p className="text-[11px] text-muted">
            Upload Excel, PDF, or circular to show &amp; make downloadable for recipients.
          </p>
          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-line/40">
            <Upload className="h-3.5 w-3.5 text-rose-600" />
            <span className="truncate">
              {attachedFile ? attachedFile.name : "Upload File / Excel / PDF"}
            </span>
            <input
              type="file"
              accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.png,.jpg,.jpeg"
              className="hidden"
              onChange={handleAttachmentSelect}
            />
          </label>
        </div>
      </div>

      {parseError && <p className="text-xs text-rose-600">{parseError}</p>}

      {!parsing && autoFilled && (
        <p className="flex items-center gap-1 text-xs font-semibold text-primary">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Event details extracted and auto-filled below.
        </p>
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
                  <tr
                    key={rIdx}
                    className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="border border-slate-200 px-2 py-1 text-slate-700"
                      >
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
    </div>
  );
}
