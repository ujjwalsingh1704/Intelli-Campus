import { useEffect, useState } from "react";
import { Users, Calendar, Check } from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { clubService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

export default function StudentClubs() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = () => {
    setIsLoading(true);
    clubService
      .getAll()
      .then(({ data }) => setClubs(data))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleJoin = async (id) => {
    try {
      await clubService.join(id);
      load();
    } catch (err) {
      console.error("Failed to join club:", err);
      alert(err.response?.data?.message || err.message || "Failed to join club. Please try again.");
    }
  };

  return (
    <StudentLayout title="Clubs">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          title="Club Activities"
          description="Explore student organizations, view schedules, and register to connect with peers."
        />

        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-muted">
            Loading campus clubs...
          </div>
        ) : clubs.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-muted border border-dashed border-line rounded-lg bg-card">
            No clubs available currently.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {clubs.map((c) => {
              const isJoined = c.members?.includes(user?.id);
              return (
                <Card key={c._id} hover className="flex flex-col justify-between h-full">
                  <div className="space-y-2">
                    <p className="font-semibold text-lg text-ink">{c.name}</p>
                    {c.description && (
                      <p className="text-sm text-muted line-clamp-3">{c.description}</p>
                    )}
                    <div className="pt-2 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-muted">
                        <Users className="w-3.5 h-3.5" />
                        <span>{c.members?.length || 0} members</span>
                      </div>
                      {c.meetingTime && (
                        <div className="flex items-center gap-2 text-xs text-muted">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Meets: {c.meetingTime}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="pt-4 border-t border-line mt-4 flex items-center justify-between">
                    <span className="text-xs text-muted truncate max-w-[120px]">
                      Led by: {c.createdBy?.name || "Faculty"}
                    </span>
                    {isJoined ? (
                      <button
                        type="button"
                        disabled
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-green-50 text-green-700 border border-green-200"
                      >
                        <Check className="w-3.5 h-3.5" /> Member
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleJoin(c._id)}
                        className="btn-primary text-xs px-3 py-1.5"
                      >
                        Join club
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
