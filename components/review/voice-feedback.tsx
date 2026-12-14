import type { VoiceProps } from "@/lib/review/voice";
import { voiceEnabled } from "@/lib/review/voice-store";
import { VoiceFeedbackClient } from "./voice-feedback-client";

/** Gate on the server. Without explicitly provisioned storage, render no UI and fetch nothing. */
export function ReviewVoiceFeedback(props: VoiceProps) {
  return voiceEnabled() ? <VoiceFeedbackClient key={props.testId} {...props} /> : null;
}
