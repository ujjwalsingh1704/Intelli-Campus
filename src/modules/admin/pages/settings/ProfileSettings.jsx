import { User, Save } from "lucide-react";
import { Button } from "../../../../shared/components/Button";
import { Input } from "../../../../shared/components/Input";
import { Card } from "../../../../shared/components/Card";
import { useAuth } from "../../../../context/AuthContext";
import {
  SettingsTabs,
  SettingsSavedBanner,
  usePersistedSettings,
} from "./SettingsNav";

export function ProfileSettings() {
  const { user } = useAuth();
  const { value: formData, setValue: setFormData, savedMsg, saveSettings } =
    usePersistedSettings("intelli_campus_admin_profile", {
      name: user?.name || "Campus Admin",
      email: user?.email || "admin@campus.edu",
      phone: user?.phone || "+91 9876543210",
      role: "System Administrator",
      office: "Main Administrative Block · Room 101",
    });

  return (
    <div className="max-w-4xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink flex items-center gap-2">
          <User className="w-6 h-6 text-primary" />
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Update your administrative profile details and contact information.
        </p>
      </div>

      <SettingsTabs />
      <SettingsSavedBanner message={savedMsg} />

      <Card padding="lg">
        <h3 className="text-lg font-semibold text-ink mb-6 border-b border-line pb-4">
          Personal Information
        </h3>

        <div className="flex flex-col sm:flex-row gap-8 mb-6">
          <div className="flex flex-col items-center gap-3 shrink-0">
            <div className="w-24 h-24 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-3xl font-bold text-primary">
              {(formData.name || "A").charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-medium text-muted">{formData.role}</span>
          </div>

          <div className="flex-1 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <Input
                label="Email Address"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Phone Number"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
              <Input
                label="Office / Desk"
                value={formData.office}
                onChange={(e) => setFormData({ ...formData, office: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-line">
          <Button
            variant="primary"
            onClick={() => saveSettings("Admin profile settings saved.")}
            className="gap-2"
          >
            <Save className="w-4 h-4" /> Save Changes
          </Button>
        </div>
      </Card>
    </div>
  );
}
