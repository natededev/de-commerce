import { supabase } from '@/lib/supabaseClient';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
    'https://localhost:3000/api';

interface ApiConfig {
  baseURL: string;
  timeout: number;
  headers: Record<string, string>;
}

import { ApiResponse, ValidationError } from '@/types';
import { siteConfig } from '@/config/site';

const logError = (message: string, error: unknown) => {
  if (siteConfig.development.enableDebugLogs) {
    console.warn(`${message}:`, error);
  }
};

/**
 * API Error — carries the HTTP status so callers can react to specific
 * failures (e.g., 401 → "session expired") with the right UX.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class ApiClient {
  private config: ApiConfig;

  constructor() {
    this.config = {
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    };
  }

  /** Current Supabase access token, attached as a Bearer header when present. */
  private async getAuthToken(): Promise<string | null> {
    try {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token || null;
    } catch {
      return null;
    }
  }

  /**
   * Core Request — returns the full API envelope so callers that need list
   * metadata (pagination totals) can access it. Typed methods unwrap `data`.
   */
  private async send<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<
    ApiResponse<T> & { total?: number; page?: number; limit?: number }
  > {
    const url = `${this.config.baseURL}${endpoint}`;
    const token = await this.getAuthToken();

    const config: RequestInit = {
      ...options,
      headers: {
        ...this.config.headers,
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      signal: AbortSignal.timeout(this.config.timeout),
    };

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        let errorMessage: string;
        try {
          const errorData = await response.json();
          if (errorData.details && Array.isArray(errorData.details)) {
            const validationErrors = errorData.details.map((err: ValidationError) => err.msg).join(', ');
            errorMessage = `Validation failed: ${validationErrors}`;
          } else {
            errorMessage =
              errorData.message ||
              errorData.error ||
              `HTTP error! status: ${response.status}`;
          }
        } catch {
          const errorText = await response.text();
          errorMessage = errorText || `HTTP error! status: ${response.status}`;
        }
        throw new ApiError(errorMessage, response.status);
      }

      let data: ApiResponse<T> & { total?: number; page?: number; limit?: number };
      try {
        data = await response.json();
      } catch {
        throw new ApiError('Invalid JSON response from server', response.status);
      }

      if (!data.success) {
        throw new ApiError(data.error || 'Request failed', response.status);
      }

      return data;
    } catch (error) {
      logError('API request failed', error);
      throw error;
    }
  }

  /** Unwraps the `{ success, data }` envelope into the data payload. */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const envelope = await this.send<T>(endpoint, options);
    return envelope.data as T;
  }

  /**
   * GET that also surfaces list metadata (total/page/limit) from the
   * response envelope — used by paginated lists.
   */
  async getWithMeta<T>(
    endpoint: string
  ): Promise<{ data: T; total?: number; page?: number; limit?: number }> {
    const envelope = await this.send<T[]>(endpoint, { method: 'GET' });
    return {
      data: (envelope.data ?? []) as T,
      total: envelope.total,
      page: envelope.page,
      limit: envelope.limit,
    };
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async patch<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
}

export const apiClient = new ApiClient();

export type { ApiResponse, ApiConfig };
