import React from "react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { VoiceAgentPanel } from "../../admin/components/VoiceAgentPanel";

export default function TeacherVoiceRequests() {
  return (
    <TeacherLayout title="Voice Requests">
      <div className="animate-in fade-in duration-500 pb-8">
        <VoiceAgentPanel />
      </div>
    </TeacherLayout>
  );
}
