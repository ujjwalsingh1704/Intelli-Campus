import { useEffect, useState } from "react";
import { Plus, Users, Calendar, Trash2 } from "lucide-react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Table } from "../../../shared/components/Table";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Input";
import { clubService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

export default function TeacherClubs() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    meetingTime: "",
  });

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

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await clubService.create(form);
      setIsModalOpen(false);
      setForm({
        name: "",
        description: "",
        meetingTime: "",
      });
      load();
    } catch (err) {
      console.error("Club creation failed:", err);
      alert(err.response?.data?.message || err.message || "Failed to create club. Please try again.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this club?")) return;
    try {
      await clubService.remove(id);
      load();
    } catch (err) {
      console.error("Failed to delete club:", err);
      alert(err.response?.data?.message || err.message || "Failed to delete club.");
    }
  };

  const columns = [
    {
      key: "name",
      header: "Club Name",
      render: (row) => (
        <div>
          <p className="font-semibold text-ink text-base">{row.name}</p>
          <p className="text-sm text-muted line-clamp-1 w-64">{row.description}</p>
        </div>
      ),
    },
    {
      key: "meetingTime",
      header: "Meetings",
      render: (row) => (
        <span className="text-sm text-ink">{row.meetingTime || "No schedule set"}</span>
      ),
    },
    {
      key: "members",
      header: "Members Count",
      render: (row) => (
        <div className="flex items-center gap-1 text-sm text-ink font-medium">
          <Users className="w-4 h-4 text-muted" />
          <span>{row.members?.length || 0} registered</span>
        </div>
      ),
    },
    {
      key: "createdBy",
      header: "Advisor",
      render: (row) => (
        <span className="text-sm text-muted">{row.createdBy?.name || "Advisor"}</span>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row) => {
        const isCreator = row.createdBy && (row.createdBy._id === user?.id || row.createdBy === user?.id);
        return (
          <div className="flex justify-end">
            {isCreator ? (
              <button
                onClick={() => handleDelete(row._id)}
                className="p-1.5 text-muted hover:text-danger hover:bg-red-50 rounded transition-colors"
                title="Delete Club"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <span className="text-xs text-muted">View Only</span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <TeacherLayout title="Clubs">
      <div className="mx-auto max-w-7xl">
        <div className="animate-in fade-in duration-500 pb-8">
          <PageHeader
            title="Club Management"
            description="Manage campus clubs, monitor membership sizes, and schedule student activities."
            action={
              <Button onClick={() => setIsModalOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" /> Create Club
              </Button>
            }
          />

          <Table
            columns={columns}
            data={clubs}
            isLoading={isLoading}
            emptyMessage="No campus clubs found."
          />

          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Create New Club"
            maxWidth="md"
          >
            <form onSubmit={handleCreate} className="space-y-4">
              <Input
                label="Club Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                placeholder="e.g. Robotics & Automation Club"
              />

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">
                  Description
                </label>
                <textarea
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-shadow"
                  rows={3}
                  placeholder="Describe the club's objective and core activities..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              <Input
                label="Meeting Time"
                value={form.meetingTime}
                onChange={(e) => setForm({ ...form, meetingTime: e.target.value })}
                placeholder="e.g. Thursdays at 5:00 PM"
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-line">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  Create Club
                </Button>
              </div>
            </form>
          </Modal>
        </div>
      </div>
    </TeacherLayout>
  );
}
