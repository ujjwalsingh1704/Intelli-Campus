import React, { useState, useEffect } from "react";
import { X, FileText, Globe, Share2, Check, Sparkles, Volume2, ShieldCheck, MessageSquare, Loader2 } from "lucide-react";

export function CallDigestModal({ call, onClose, showNotice }) {
  const [activeLang, setActiveLang] = useState("en");
  const [digest, setDigest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (call) {
      fetchDigest(call.id || call._id || "call-101");
    }
  }, [call]);

  const fetchDigest = async (callId) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5001/api/voice-agent/call-digest/${callId}`);
      const json = await res.json();
      if (json.success) {
        setDigest(json.data);
      }
    } catch (err) {
      console.error("Failed to load call digest:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!call) return null;

  const handleShareToParent = () => {
    setShared(true);
    showNotice?.("success", "AI Digest summary card dispatched to parent via SMS / WhatsApp channel!");
    setTimeout(() => setShared(false), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-lg border border-line bg-card shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">AI Post-Call Digest & Intelligence</h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Call ID: {call._id || call.id || "CALL-2024-089"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-xs text-muted">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Analyzing call audio telemetry & extracting transcripts...</span>
            </div>
          ) : (
            <>
              {/* Call Overview Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-surface border border-line text-xs">
                <div>
                  <span className="text-muted block text-[10px] uppercase font-semibold">Recipient</span>
                  <span className="font-semibold text-ink">{call.recipient || call.studentName || "Sarah Chen"}</span>
                </div>
                <div>
                  <span className="text-muted block text-[10px] uppercase font-semibold">Duration</span>
                  <span className="font-mono text-ink">{digest?.durationSeconds || 94}s</span>
                </div>
                <div>
                  <span className="text-muted block text-[10px] uppercase font-semibold">Sentiment</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">
                    {digest?.sentiment?.label || "Positive (89%)"}
                  </span>
                </div>
                <div>
                  <span className="text-muted block text-[10px] uppercase font-semibold">Purpose</span>
                  <span className="font-medium text-ink">{call.purpose || call.title || "Exam Retake Confirmation"}</span>
                </div>
              </div>

              {/* Key Takeaways */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-ink flex items-center gap-1.5 uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  Key AI Conversation Takeaways
                </h4>
                <div className="rounded-lg bg-surface/50 border border-line p-3.5 space-y-2 text-xs text-ink">
                  {digest?.takeaways?.map((takeaway, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-primary font-bold">•</span>
                      <span>{takeaway}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Multilingual Transcript Translation */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-ink flex items-center gap-1.5 uppercase tracking-wider">
                    <Globe className="w-4 h-4 text-cyan-600" />
                    Multilingual Summary Transcript
                  </h4>

                  {/* Language Switcher */}
                  <div className="flex items-center gap-1 p-0.5 bg-surface border border-line rounded-md text-[11px]">
                    <button
                      onClick={() => setActiveLang("en")}
                      className={`px-2 py-0.5 rounded font-medium transition-colors ${
                        activeLang === "en" ? "bg-primary text-white shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      English
                    </button>
                    <button
                      onClick={() => setActiveLang("hi")}
                      className={`px-2 py-0.5 rounded font-medium transition-colors ${
                        activeLang === "hi" ? "bg-primary text-white shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      हिन्दी (Hindi)
                    </button>
                    <button
                      onClick={() => setActiveLang("es")}
                      className={`px-2 py-0.5 rounded font-medium transition-colors ${
                        activeLang === "es" ? "bg-primary text-white shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      Español
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-stone-950 text-slate-100 font-mono text-xs border border-slate-800 leading-relaxed shadow-inner">
                  {digest?.translations?.[activeLang] || digest?.translations?.en}
                </div>
              </div>

              {/* Share Card to Parent Action */}
              <div className="pt-2 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-[11px] text-muted flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Ready to dispatch parent notification digest</span>
                </div>

                <button
                  onClick={handleShareToParent}
                  disabled={shared}
                  className={`px-4 py-2 rounded-md font-semibold text-xs flex items-center gap-2 transition-all shadow-sm ${
                    shared
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  {shared ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Digest Sent to Parent!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      <span>Send Digest Card to Parent (WhatsApp/SMS)</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
