import { useEffect, useState } from "react";
import { Users, Building2, UserCheck, GraduationCap, CalendarDays, Trash2 } from "lucide-react";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge } from "../../../shared/components/Badge";
import { clubService } from "../../../shared/services/campusService";

export default function AdminClubs() {
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    clubService
      .getAll()
      .then(({ data }) => setClubs(Array.isArray(data) ? data : []))
      .catch(() => setClubs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (club) => {
    if (!window.confirm(`Delete club "${club.name}"?`)) return;
    await clubService.remove(club._id).catch(() => {});
    load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Campus Clubs Overview"
        description="Monitor all student clubs created by faculty advisors, club events, and recruitment status."
      />

      {loading ? (
        <p className="py-12 text-center text-sm text-muted">Loading clubs...</p>
      ) : clubs.length === 0 ? (
        <Card padding="lg" className="text-center text-sm text-muted">
          No clubs created in the database yet.
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {clubs.map((c) => (
            <Card key={c._id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-ink">{c.name}</h3>
                  <p className="text-xs text-muted">
                    Created {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant={c.recruiting ? "success" : "neutral"}>
                  {c.recruiting ? "Recruiting" : "Closed"}
                </Badge>
              </div>

              {c.vision && (
                <p className="rounded-md border border-line bg-surface p-2.5 text-xs italic text-muted">
                  Vision: “{c.vision}”
                </p>
              )}

              {c.description && (
                <p className="text-xs leading-relaxed text-muted">{c.description}</p>
              )}

              <div className="grid gap-1.5 border-t border-line pt-2.5 text-xs text-muted sm:grid-cols-2">
                <span className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  {c.branch || "Campus-wide"}
                </span>
                <span className="flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-primary" />
                  Incharge: {c.clubIncharge || "Student Lead"}
                </span>
                <span className="flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-primary" />
                  Managed by: {c.facultyManager || c.createdBy?.name || "Faculty"}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  {c.members?.length || 0} members · {c.applications?.length || 0} applications
                </span>
              </div>

              {Array.isArray(c.upcomingEvents) && c.upcomingEvents.length > 0 && (
                <div className="space-y-1 rounded-md border border-blue-200 bg-blue-50/40 p-2.5 text-xs">
                  <p className="flex items-center gap-1 font-semibold text-blue-900">
                    <CalendarDays className="h-3.5 w-3.5 text-blue-600" />
                    Club Events ({c.upcomingEvents.length})
                  </p>
                  {c.upcomingEvents.map((ev, idx) => (
                    <p key={ev._id || idx} className="text-[11px] text-ink">
                      • <strong>{ev.title}</strong> ({ev.category}) — {ev.date}
                    </p>
                  ))}
                </div>
              )}

              <div className="flex justify-end border-t border-line pt-2">
                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
