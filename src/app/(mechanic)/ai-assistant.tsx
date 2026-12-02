import { AssistantChat } from '@/features/ai-assistant/components/assistant-chat';

/**
 * Chat AI sisi montir (stack screen dibuka lewat shortcut "AI Asisten" di Beranda / order).
 */
export default function MechanicAIAssistantScreen() {
  return <AssistantChat persona="mechanic" showBack />;
}
