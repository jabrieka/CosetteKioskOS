export type AiConsultationRequest = {
  tenantId: string;
  storeId: string;
  sessionId: string;
  goal: string;
  message: string;
  personality: string;
  safetyPrompt: string;
};

export interface AiAssistant {
  consult(request: AiConsultationRequest): Promise<{
    reply: string;
    safetyNotice: string | null;
    recommendations: Array<{ productId: string; explanation: string }>;
  }>;
}
