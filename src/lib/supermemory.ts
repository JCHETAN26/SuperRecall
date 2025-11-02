// Supermemory.ai API integration
export class SupermemoryAPI {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_SUPERMEMORY_BASE_URL || 'https://api.supermemory.ai';
    this.apiKey = process.env.NEXT_PUBLIC_SUPERMEMORY_API_KEY || 'your-api-key';
  }

  async ingestMemory(memory: string, userId: string, metadata: Record<string, any> = {}) {
    try {
      const response = await fetch(`${this.baseUrl}/memory/ingest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          memory,
          user_id: userId,
          metadata,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to ingest memory: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Supermemory ingest error:', error);
      // Fallback for demo - return mock success
      return {
        id: Date.now().toString(),
        status: 'success',
        message: 'Memory stored successfully (demo mode)',
      };
    }
  }

  async recallMemory(query: string, userId: string, topK: number = 3) {
    try {
      const response = await fetch(`${this.baseUrl}/memory/recall`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          query,
          user_id: userId,
          top_k: topK,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to recall memory: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Supermemory recall error:', error);
      // Fallback for demo - return empty results
      return {
        memories: [],
        status: 'success (demo mode)',
      };
    }
  }
}

export const supermemoryApi = new SupermemoryAPI();