/**
 * API Client Service
 * 
 * Provides Axios-based HTTP client for REST API calls to the backend.
 * Features:
 * - Configurable base URL from environment variables
 * - Request/response interceptors for authentication
 * - Automatic retry logic for failed requests
 * - Comprehensive error handling
 * - Type-safe request/response handling
 * 
 * Requirements: 1.1, 8.2
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';
import { ErrorCode, getErrorMessage } from '../../shared/constants/errors';

/**
 * API error response structure
 */
export interface APIError {
  code: ErrorCode;
  message: string;
  details?: string;
  statusCode?: number;
}

/**
 * API client configuration
 */
export interface APIClientConfig {
  baseURL: string;
  timeout?: number;
  authToken?: string;
  maxRetries?: number;
  retryDelay?: number;
}

/**
 * Retry configuration for specific error types
 */
interface RetryConfig {
  maxRetries: number;
  retryDelay: number;
  retryableStatusCodes: number[];
}

/**
 * API Client Service
 */
export class APIClient {
  private client: AxiosInstance;
  private config: Required<APIClientConfig>;
  private retryConfig: RetryConfig;

  constructor(config: APIClientConfig) {
    this.config = {
      baseURL: config.baseURL,
      timeout: config.timeout || 30000, // 30 seconds default
      authToken: config.authToken || '',
      maxRetries: config.maxRetries || 3,
      retryDelay: config.retryDelay || 1000, // 1 second default
    };

    this.retryConfig = {
      maxRetries: this.config.maxRetries,
      retryDelay: this.config.retryDelay,
      retryableStatusCodes: [408, 429, 500, 502, 503, 504], // Timeout, rate limit, server errors
    };

    // Initialize Axios instance
    this.client = axios.create({
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  /**
   * Setup request and response interceptors
   */
  private setupInterceptors(): void {
    // Request interceptor - Add authentication token
    this.client.interceptors.request.use(
      (config) => {
        // Add authentication token if available
        if (this.config.authToken) {
          config.headers.Authorization = `Bearer ${this.config.authToken}`;
        }

        // Log request in development
        if (import.meta.env.DEV) {
          console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
        }

        return config;
      },
      (error) => {
        console.error('[API Request Error]', error);
        return Promise.reject(this.handleError(error));
      }
    );

    // Response interceptor - Handle errors and retry logic
    this.client.interceptors.response.use(
      (response) => {
        // Log response in development
        if (import.meta.env.DEV) {
          console.log(`[API Response] ${response.status} ${response.config.url}`);
        }

        return response;
      },
      async (error: AxiosError) => {
        const originalRequest = error.config as AxiosRequestConfig & { _retry?: number };

        // Check if request should be retried
        if (this.shouldRetry(error, originalRequest)) {
          originalRequest._retry = (originalRequest._retry || 0) + 1;

          // Calculate exponential backoff delay
          const delay = this.calculateRetryDelay(originalRequest._retry);

          console.log(
            `[API Retry] Attempt ${originalRequest._retry}/${this.retryConfig.maxRetries} after ${delay}ms`
          );

          // Wait before retrying
          await this.sleep(delay);

          // Retry the request
          return this.client(originalRequest);
        }

        // Handle error if retry not applicable
        return Promise.reject(this.handleError(error));
      }
    );
  }

  /**
   * Determine if request should be retried
   */
  private shouldRetry(error: AxiosError, request: AxiosRequestConfig & { _retry?: number }): boolean {
    // Don't retry if max retries reached
    if ((request._retry || 0) >= this.retryConfig.maxRetries) {
      return false;
    }

    // Don't retry if no response (network error)
    if (!error.response) {
      return true; // Retry network errors
    }

    // Retry specific status codes
    return this.retryConfig.retryableStatusCodes.includes(error.response.status);
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  private calculateRetryDelay(retryCount: number): number {
    // Exponential backoff: delay * (2 ^ retryCount)
    const exponentialDelay = this.retryConfig.retryDelay * Math.pow(2, retryCount - 1);
    
    // Add jitter to prevent thundering herd
    const jitter = Math.random() * 1000;
    
    return Math.min(exponentialDelay + jitter, 10000); // Max 10 seconds
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Handle and transform errors into APIError format
   */
  private handleError(error: any): APIError {
    // Axios error with response
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      // Server returned error response
      if (data && data.code) {
        return {
          code: data.code as ErrorCode,
          message: data.message || getErrorMessage(data.code),
          details: data.details,
          statusCode: status,
        };
      }

      // Map HTTP status to error code
      const errorCode = this.mapStatusToErrorCode(status);
      return {
        code: errorCode,
        message: getErrorMessage(errorCode),
        statusCode: status,
      };
    }

    // Network error (no response)
    if (error.request) {
      return {
        code: ErrorCode.NETWORK_ERROR,
        message: getErrorMessage(ErrorCode.NETWORK_ERROR),
        details: 'No response received from server',
      };
    }

    // Other errors
    return {
      code: ErrorCode.UNKNOWN_ERROR,
      message: error.message || getErrorMessage(ErrorCode.UNKNOWN_ERROR),
    };
  }

  /**
   * Map HTTP status code to ErrorCode
   */
  private mapStatusToErrorCode(status: number): ErrorCode {
    switch (status) {
      case 400:
        return ErrorCode.INVALID_PARAMETERS;
      case 401:
      case 403:
        return ErrorCode.SECURITY_VIOLATION;
      case 408:
        return ErrorCode.EXECUTION_TIMEOUT;
      case 429:
        return ErrorCode.RATE_LIMIT_EXCEEDED;
      case 500:
      case 502:
      case 503:
      case 504:
        return ErrorCode.INTERNAL_SERVER_ERROR;
      default:
        return ErrorCode.UNKNOWN_ERROR;
    }
  }

  /**
   * Update authentication token
   */
  setAuthToken(token: string): void {
    this.config.authToken = token;
  }

  /**
   * Clear authentication token
   */
  clearAuthToken(): void {
    this.config.authToken = '';
  }

  /**
   * GET request
   */
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  /**
   * POST request
   */
  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  /**
   * PUT request
   */
  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  /**
   * PATCH request
   */
  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.patch<T>(url, data, config);
    return response.data;
  }

  /**
   * DELETE request
   */
  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }

  /**
   * Get raw Axios instance for advanced usage
   */
  getAxiosInstance(): AxiosInstance {
    return this.client;
  }
}

/**
 * Create and export a singleton instance
 */
let apiClientInstance: APIClient | null = null;

export function createAPIClient(config: APIClientConfig): APIClient {
  if (!apiClientInstance) {
    apiClientInstance = new APIClient(config);
  }
  return apiClientInstance;
}

export function getAPIClient(): APIClient | null {
  return apiClientInstance;
}

/**
 * Initialize API client with environment variables
 */
export function initializeAPIClient(): APIClient {
  const baseURL = import.meta.env.VITE_API_URL || 'https://localhost:3001';
  
  return createAPIClient({
    baseURL,
    timeout: 30000,
    maxRetries: 3,
    retryDelay: 1000,
  });
}
