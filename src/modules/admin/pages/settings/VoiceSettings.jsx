import { useState } from "react";
import { Mic, Phone, Save, RefreshCw } from "lucide-react";
import { Button } from "../../../../shared/components/Button";
import { Input } from "../../../../shared/components/Input";
import { Card } from "../../../../shared/components/Card";
import { ToggleSwitch } from "../../../../shared/components/ToggleSwitch";
import { aiCallingService } from "../../../../shared/services/campusService";
import {
  SettingsTabs,
  SettingsSavedBanner,
  usePersistedSettings,
} from "./SettingsNav";

export function VoiceSettings() {
  const { value: settings, setValue: setSettings, savedMsg, saveSettings } =
    usePersistedSettings("intelli_campus_voice_settings", {
      voiceEnabled: true,
      defaultMaxAttempts: "2",
      highPriorityLeadMins: "60",
      defaultLanguage: "English (India)",
      webhookUrl: `${window.location.origin.replace(":5173", ":5001")}/api/ai-calling/webhook`,
    });
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState("");

  const handleTestSync = async () => {
    setTesting(true);
    setTestMsg("");
    try {
      const { data } = await aiCallingService.sync();
      setTestMsg(
        `OmniDimension connection active (${data?.checked ?? 0} calls checked, ${data?.updatedCount ?? 0} updated).`
      );
    } catch {
      setTestMsg("Could not reach AI Calling sync endpoint.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink flex items-center gap-2">
          <Mic className="w-6 h-6 text-primary" />
          AI Voice Configuration
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage OmniDimension outbound voice calling policies and retry behavior.
        </p>
      </div>

      <SettingsTabs />
      <SettingsSavedBanner message={savedMsg || testMsg} />

      <div className="flex items-center justify-between p-5 bg-card border border-line rounded-lg shadow-sm">
        <div>
          <h3 className="font-semibold text-ink text-sm">Enable AI Voice Agent</h3>
          <p className="text-sm text-muted mt-1">
            Allow automated outbound voice calls for campus events, timetable alerts, and attendance reminders.
          </p>
        </div>
        <ToggleSwitch
          checked={settings.voiceEnabled}
          onChange={(val) => setSettings({ ...settings, voiceEnabled: val })}
          size="lg"
        />
      </div>

      <Card padding="lg">
        <h3 className="text-lg font-semibold text-ink mb-5 flex items-center gap-2">
          <Phone className="w-5 h-5 text-muted" />
          OmniDimension Call Policy &amp; Webhook
        </h3>
        <div className="grid gap-5 sm:grid-cols-2 mb-6">
          <Input
            label="Default Max Call Attempts"
            type="number"
            min="1"
            max="5"
            value={settings.defaultMaxAttempts}
            onChange={(e) =>
              setSettings({ ...settings, defaultMaxAttempts: e.target.value })
            }
          />
          <Input
            label="High-Priority Lead Time (Minutes Before Event)"
            type="number"
            min="10"
            max="180"
            value={settings.highPriorityLeadMins}
            onChange={(e) =>
              setSettings({ ...settings, highPriorityLeadMins: e.target.value })
            }
          />
          <Input
            label="Default Voice Language"
            value={settings.defaultLanguage}
            onChange={(e) =>
              setSettings({ ...settings, defaultLanguage: e.target.value })
            }
          />
          <Input
            label="OmniDimension Webhook Endpoint"
            value={settings.webhookUrl}
            disabled
          />
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-line">
          <Button
            variant="secondary"
            onClick={handleTestSync}
            disabled={testing}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${testing ? "animate-spin" : ""}`} />
            {testing ? "Testing..." : "Test OmniDimension Sync"}
          </Button>
          <Button
            variant="primary"
            onClick={() => saveSettings("AI Voice configuration saved.")}
            className="gap-2"
          >
            <Save className="w-4 h-4" /> Save Configuration
          </Button>
        </div>
      </Card>
    </div>
  );
}
