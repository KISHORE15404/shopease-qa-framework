import { APIRequestContext } from '@playwright/test';

/**
 * Typed wrapper around the ShopEase Support Assistant API endpoints.
 * Verified against the app's README API table.
 */
export class ApiClient {
  constructor(private request: APIRequestContext, private baseURL: string) {}

  async health() {
    return this.request.get(`${this.baseURL}/health`);
  }

  async chat(message: string, sessionId?: string | null) {
    return this.request.post(`${this.baseURL}/chat`, {
      data: { message, session_id: sessionId ?? undefined },
    });
  }

  async getHistory(sessionId: string) {
    return this.request.get(`${this.baseURL}/history/${sessionId}`);
  }

  async deleteHistory(sessionId: string) {
    return this.request.delete(`${this.baseURL}/history/${sessionId}`);
  }

  async submitFeedback(messageId: string, rating: 'up' | 'down', comment?: string) {
    return this.request.post(`${this.baseURL}/feedback`, {
      data: { message_id: messageId, rating, comment },
    });
  }

  async sources() {
    return this.request.get(`${this.baseURL}/sources`);
  }

  async reingest(adminKey: string) {
    return this.request.post(`${this.baseURL}/admin/reingest`, {
      headers: { 'X-API-Key': adminKey },
    });
  }

  async metrics() {
    return this.request.get(`${this.baseURL}/metrics`);
  }
}
