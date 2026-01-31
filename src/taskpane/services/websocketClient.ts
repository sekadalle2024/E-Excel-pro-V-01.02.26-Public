/**
 * WebSocket Client Service
 * 
 * Provides typed Socket.io client for real-time communication with backend.
 * Features:
 * - Automatic reconnection with exponential backoff
 * - Typed event emitters for type safety
 * - Connection state management
 * - Error handling and logging
 * 
 * Requirements: 1.1, 8.2
 */

import { io, Socket } from 'socket.io-client';
import { ChatMessage, StreamingChunk } from '../../shared/types/chat';
import { ErrorCode } from '../../shared/constants/errors';

/**
 * WebSocket event types for type safety
 */
export interface ServerToClientEvents {
  message: (data: ChatMessage) => void;
  streamingChunk: (data: StreamingChunk) => void;
  error: (error: { code: ErrorCode; message: string }) => void;
  connected: () => void;
  disconnected: () => void;
}

export interface ClientToServerEvents {
  sendMessage: (message: ChatMessage) => void;
  authenticate: (token: string) => void;
}

/**
 * WebSocket connection state
 */
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  ERROR = 'error',
}

/**
 * WebSocket client configuration
 */
export interface WebSocketConfig {
  url: string;
  authToken?: string;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
  reconnectionDelayMax?: number;
  timeout?: number;
}

/**
 * WebSocket Client Service
 */
export class WebSocketClient {
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
  private config: Required<WebSocketConfig>;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private reconnectAttempts: number = 0;
  private eventHandlers: Map<string, Set<Function>> = new Map();

  constructor(config: WebSocketConfig) {
    this.config = {
      url: config.url,
      authToken: config.authToken || '',
      reconnectionAttempts: config.reconnectionAttempts || 5,
      reconnectionDelay: config.reconnectionDelay || 1000,
      reconnectionDelayMax: config.reconnectionDelayMax || 10000,
      timeout: config.timeout || 20000,
    };
  }

  /**
   * Initialize and connect to WebSocket server
   */
  connect(): void {
    if (this.socket?.connected) {
      console.warn('WebSocket already connected');
      return;
    }

    this.connectionState = ConnectionState.CONNECTING;

    // Initialize Socket.io client with configuration
    this.socket = io(this.config.url, {
      reconnection: true,
      reconnectionAttempts: this.config.reconnectionAttempts,
      reconnectionDelay: this.config.reconnectionDelay,
      reconnectionDelayMax: this.config.reconnectionDelayMax,
      timeout: this.config.timeout,
      transports: ['websocket', 'polling'], // Prefer WebSocket, fallback to polling
      auth: {
        token: this.config.authToken,
      },
    });

    this.setupEventHandlers();
  }

  /**
   * Setup internal event handlers for connection management
   */
  private setupEventHandlers(): void {
    if (!this.socket) return;

    // Connection established
    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.connectionState = ConnectionState.CONNECTED;
      this.reconnectAttempts = 0;
      this.emit('connected');
    });

    // Connection lost
    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
      this.connectionState = ConnectionState.DISCONNECTED;
      this.emit('disconnected', reason);
    });

    // Reconnection attempt
    this.socket.io.on('reconnect_attempt', (attempt) => {
      console.log(`WebSocket reconnection attempt ${attempt}`);
      this.connectionState = ConnectionState.RECONNECTING;
      this.reconnectAttempts = attempt;
    });

    // Reconnection successful
    this.socket.io.on('reconnect', (attempt) => {
      console.log(`WebSocket reconnected after ${attempt} attempts`);
      this.connectionState = ConnectionState.CONNECTED;
      this.reconnectAttempts = 0;
    });

    // Reconnection failed
    this.socket.io.on('reconnect_failed', () => {
      console.error('WebSocket reconnection failed');
      this.connectionState = ConnectionState.ERROR;
      this.emit('error', {
        code: ErrorCode.WEBSOCKET_ERROR,
        message: 'Failed to reconnect to server',
      });
    });

    // Connection error
    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this.connectionState = ConnectionState.ERROR;
      this.emit('error', {
        code: ErrorCode.NETWORK_ERROR,
        message: error.message,
      });
    });

    // Server error
    this.socket.on('error', (error) => {
      console.error('WebSocket server error:', error);
      this.emit('error', error);
    });
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connectionState = ConnectionState.DISCONNECTED;
    }
  }

  /**
   * Send a chat message to the server
   */
  sendMessage(message: ChatMessage): void {
    if (!this.socket?.connected) {
      throw new Error('WebSocket not connected');
    }

    this.socket.emit('sendMessage', message);
  }

  /**
   * Authenticate with the server
   */
  authenticate(token: string): void {
    if (!this.socket?.connected) {
      throw new Error('WebSocket not connected');
    }

    this.config.authToken = token;
    this.socket.emit('authenticate', token);
  }

  /**
   * Listen for incoming messages
   */
  onMessage(handler: (message: ChatMessage) => void): () => void {
    if (!this.socket) {
      throw new Error('WebSocket not initialized');
    }

    this.socket.on('message', handler);

    // Return cleanup function
    return () => {
      this.socket?.off('message', handler);
    };
  }

  /**
   * Listen for streaming chunks
   */
  onStreamingChunk(handler: (chunk: StreamingChunk) => void): () => void {
    if (!this.socket) {
      throw new Error('WebSocket not initialized');
    }

    this.socket.on('streamingChunk', handler);

    // Return cleanup function
    return () => {
      this.socket?.off('streamingChunk', handler);
    };
  }

  /**
   * Listen for errors
   */
  onError(handler: (error: { code: ErrorCode; message: string }) => void): () => void {
    if (!this.socket) {
      throw new Error('WebSocket not initialized');
    }

    this.socket.on('error', handler);

    // Return cleanup function
    return () => {
      this.socket?.off('error', handler);
    };
  }

  /**
   * Generic event listener registration
   */
  on(event: string, handler: Function): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }

    this.eventHandlers.get(event)!.add(handler);

    // Return cleanup function
    return () => {
      this.off(event, handler);
    };
  }

  /**
   * Remove event listener
   */
  off(event: string, handler: Function): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  /**
   * Emit event to registered handlers
   */
  private emit(event: string, ...args: any[]): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach((handler) => {
        try {
          handler(...args);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Get current connection state
   */
  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Get number of reconnection attempts
   */
  getReconnectAttempts(): number {
    return this.reconnectAttempts;
  }

  /**
   * Update authentication token
   */
  updateAuthToken(token: string): void {
    this.config.authToken = token;
    if (this.socket?.connected) {
      this.authenticate(token);
    }
  }
}

/**
 * Create and export a singleton instance
 */
let websocketClientInstance: WebSocketClient | null = null;

export function createWebSocketClient(config: WebSocketConfig): WebSocketClient {
  if (!websocketClientInstance) {
    websocketClientInstance = new WebSocketClient(config);
  }
  return websocketClientInstance;
}

export function getWebSocketClient(): WebSocketClient | null {
  return websocketClientInstance;
}
