import { useEffect, useMemo, useState } from "react";
import { Users, Calendar, Check, Search } from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { clubService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

export default function StudentClubs() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState(null);

  const load = () => {
    setIsLoading(true);
    clubService
      .getAll()
      .then(({ data }) => setClubs(Array.isArray(data) ? data : []))
      .catch(() =>
        setNotice({ type: "error", text: "Failed to load campus clubs." })
      )
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const isClubMember = (c) =>
    c.members?.some((m) => String(m?._id || m) === String(user?.id));

  const handleJoin = async (club) => {
    setJoiningId(club._id);
    try {
      await clubService.join(club._id);
      setNotice({ type: "success", text: `Joined ${club.name}!` });
      load();
    } catch (err) {
      console.error("Failed to join club:", err);
      setNotice({
        type: "error",
        text:
          err.response?.data?.message ||
          err.message ||
          "Failed to join club. Please try again.",
      });
    } finally {
      setJoiningId(null);
    }
  };

  const joinedCount = useMemo(
    () => clubs.filter((c) => isClubMember(c)).length,
    [clubs, user]
  );

  const filteredClubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clubs.filter((c) => {
      if (filter === "joined" && !isClubMember(c)) return false;
      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
      );
    });
  }, [clubs, filter, search, user]);

  return (
    <StudentLayout title="Clubs">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          title="Club Activities"
          description="Explore student organizations, view schedules, and register to connect with peers."
        />

        {notice && (
          <div
            className={`flex items-center justify-between rounded-md border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            {[
              { id: "all", label: `All Clubs (${clubs.length})` },
              { id: "joined", label: `My Clubs (${joinedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? "bg-primary text-white"
                    : "border border-line bg-card text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clubs..."
              className="w-full rounded-md border border-line bg-card py-1.5 pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-muted">
            Loading campus clubs...
          </div>
        ) : filteredClubs.length === 0 ? (
          <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-line bg-card text-sm text-muted">
            {filter === "joined"
              ? "You have not joined any clubs yet."
              : "No clubs match your search."}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredClubs.map((c) => {
              const isJoined = isClubMember(c);
              return (
                <Card
                  key={c._id}
                  hover
                  className="flex h-full flex-col justify-between"
                >
                  <div className="space-y-2">
                    <p className="text-lg font-semibold text-ink">{c.name}</p>
                    {c.description && (
                      <p className="line-clamp-3 text-sm text-muted">
                        {c.description}
                      </p>
                    )}
                    <div className="space-y-1.5 pt-2">
                      <div className="flex items-center gap-2 text-xs text-muted">
                        <Users className="h-3.5 w-3.5" />
                        <span>{c.members?.length || 0} members</span>
                      </div>
                      {c.meetingTime && (
                        <div className="flex items-center gap-2 text-xs text-muted">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Meets: {c.meetingTime}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                    <span className="max-w-[130px] truncate text-xs text-muted">
                      Led by: {c.createdBy?.name || "Faculty"}
                    </span>
                    {isJoined ? (
                      <button
                        type="button"
                        disabled
                        className="flex items-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Member
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={joiningId === c._id}
                        onClick={() => handleJoin(c)}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        {joiningId === c._id ? "Joining..." : "Join club"}
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
