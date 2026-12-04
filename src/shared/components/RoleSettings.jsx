import { useEffect, useState } from "react";
import { PageHeader } from "./PageHeader";
import { Card } from "./Card";
import { Button } from "./Button";
import { Input } from "./Input";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../services/authService";
import { departmentService } from "../services/campusService";

export function RoleSettings({ title }) {
  const { user, refreshUser } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [departmentId, setDepartmentId] = useState(user?.departmentId || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState(null);

  const [notifications, setNotifications] = useState(true);
  const [voiceReminders, setVoiceReminders] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);

  useEffect(() => {
    setName(user?.name || "");
    setPhone(user?.phone || "");
    setDepartmentId(user?.departmentId || "");
  }, [user]);

  useEffect(() => {
    departmentService
      .getAll()
      .then(({ data }) => setDepartments(Array.isArray(data) ? data : []))
      .catch(() => setDepartments([]));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileNotice(null);
    try {
      const { data } = await authService.updateMe({
        name,
        phone,
        departmentId: departmentId || undefined,
      });
      if (data?.user) refreshUser(data.user);
      setProfileNotice({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setProfileNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordNotice(null);
    try {
      const { data } = await authService.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordNotice({ type: "success", text: data.message || "Password updated." });
    } catch (err) {
      setPasswordNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to update password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      <PageHeader
        title={title}
        description="Account, department, password, and notification preferences"
      />

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-ink">Profile Details</h2>
        {profileNotice && (
          <p className={`rounded-md px-3 py-2 text-xs font-medium ${profileNotice.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
            {profileNotice.text}
          </p>
        )}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" value={user?.email || ""} disabled />
          <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91..." />
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">Department</label>
            <select
              className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">All / Unassigned</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end">
            <Button type="submit" isLoading={savingProfile}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-ink">Change Password</h2>
        {passwordNotice && (
          <p className={`rounded-md px-3 py-2 text-xs font-medium ${passwordNotice.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
            {passwordNotice.text}
          </p>
        )}
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            label="New Password"
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" isLoading={savingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-ink">Notification Preferences</h2>
        <Toggle label="Push notifications" checked={notifications} onChange={setNotifications} />
        <Toggle label="Voice reminders" checked={voiceReminders} onChange={setVoiceReminders} />
        <Toggle label="Email alerts" checked={emailAlerts} onChange={setEmailAlerts} />
      </Card>
    </div>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between border-t border-line pt-4">
      <span className="text-sm text-ink">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded text-primary"
      />
    </label>
  );
}
