/**
 * useChat Hook - React hook for managing WebSocket chat connection
 * 
 * This hook provides:
 * 1. WebSocket connection management to backend
 * 2. sendMessage function for user input
 * 3. Incoming message handling and state updates
 * 4. Message streaming status tracking (pending, streaming, complete)
 * 5. Automatic reconnection logic on disconnect
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { ChatMessage, StreamingChunk } from '../../shared/types/chat';

export interface UseChatOptions {
  serverUrl?: string;
  autoConnect?: boolean;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
}

export interface UseChatReturn {
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  isConnected: boolean;
  isConnecting: boolean;
  connectionError: string | null;
  conversationId: string;
  streamingMessageId: string | null;
  clearMessages: () => void;
  reconnect: () => void;
  disconnect: () => void;
}

/**
 * Get API URL from environment or default
 */
function getApiUrl(): string {
  // Try to get from Vite environment variable
  try {
    // @ts-ignore - Vite injects this at build time
    return import.meta.env?.VITE_API_URL || 'http://localhost:3001';
  } catch {
    return 'http://localhost:3001';
  }
}

/**
 * Hook for managing WebSocket chat connection and messages
 */
export function useChat(options: UseChatOptions = {}): UseChatReturn {
  const {
    serverUrl = getApiUrl(),
    autoConnect = true,
    reconnectionAttempts = 5,
    reconnectionDelay = 2000,
  } = options;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [conversationId] = useState(() => generateConversationId());
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Initialize WebSocket connection
   */
  const connect = useCallback(() => {
    if (socketRef.current?.connected) {
      return;
    }

    setIsConnecting(true);
    setConnectionError(null);

    try {
      // Create Socket.io client
      const socket = io(serverUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts,
        reconnectionDelay,
        timeout: 10000,
      });

      // Connection event handlers
      socket.on('connect', () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        setIsConnecting(false);
        setConnectionError(null);
        reconnectAttemptsRef.current = 0;

        // Send initial connection message with conversation ID
        socket.emit('join', { conversationId });
      });

      socket.on('disconnect', (reason) => {
        console.log('WebSocket disconnected:', reason);
        setIsConnected(false);

        // Handle reconnection for certain disconnect reasons
        if (reason === 'io server disconnect') {
          // Server initiated disconnect, attempt manual reconnection
          handleReconnection();
        }
      });

      socket.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        setIsConnecting(false);
        setConnectionError(error.message || 'Failed to connect to server');
        handleReconnection();
      });

      // Message event handlers
      socket.on('message', (data: ChatMessage) => {
        handleIncomingMessage(data);
      });

      socket.on('message_chunk', (chunk: StreamingChunk) => {
        handleStreamingChunk(chunk);
      });

      socket.on('message_complete', (data: { messageId: string }) => {
        handleStreamingComplete(data.messageId);
      });

      socket.on('error', (error: { message: string; code?: string }) => {
        console.error('WebSocket error:', error);
        addErrorMessage(error.message);
      });

      socketRef.current = socket;

    } catch (error: any) {
      console.error('Failed to create WebSocket connection:', error);
      setIsConnecting(false);
      setConnectionError(error.message || 'Failed to initialize connection');
    }
  }, [serverUrl, reconnectionAttempts, reconnectionDelay, conversationId]);

  /**
   * Handle reconnection with exponential backoff
   */
  const handleReconnection = useCallback(() => {
    if (reconnectAttemptsRef.current >= reconnectionAttempts) {
      setConnectionError('Maximum reconnection attempts reached. Please refresh the page.');
      return;
    }

    reconnectAttemptsRef.current += 1;
    const delay = reconnectionDelay * Math.pow(2, reconnectAttemptsRef.current - 1);

    console.log(`Attempting reconnection ${reconnectAttemptsRef.current}/${reconnectionAttempts} in ${delay}ms`);

    reconnectTimeoutRef.current = setTimeout(() => {
      if (socketRef.current) {
        socketRef.current.connect();
      } else {
        connect();
      }
    }, delay);
  }, [reconnectionAttempts, reconnectionDelay, connect]);

  /**
   * Handle incoming complete message
   */
  const handleIncomingMessage = useCallback((message: ChatMessage) => {
    setMessages((prev) => {
      // Check if message already exists (avoid duplicates)
      const exists = prev.some((m) => m.id === message.id);
      if (exists) {
        return prev;
      }
      return [...prev, message];
    });
  }, []);

  /**
   * Handle streaming message chunk
   */
  const handleStreamingChunk = useCallback((chunk: StreamingChunk) => {
    setStreamingMessageId(chunk.messageId);

    setMessages((prev) => {
      const existingIndex = prev.findIndex((m) => m.id === chunk.messageId);

      if (existingIndex >= 0) {
        // Update existing streaming message
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          content: updated[existingIndex].content + chunk.content,
          metadata: {
            ...updated[existingIndex].metadata,
            isStreaming: !chunk.isComplete,
          },
        };
        return updated;
      } else {
        // Create new streaming message
        const newMessage: ChatMessage = {
          id: chunk.messageId,
          role: 'assistant',
          content: chunk.content,
          timestamp: new Date(),
          conversationId: chunk.conversationId,
          metadata: {
            isStreaming: !chunk.isComplete,
          },
        };
        return [...prev, newMessage];
      }
    });
  }, []);

  /**
   * Handle streaming completion
   */
  const handleStreamingComplete = useCallback((messageId: string) => {
    setStreamingMessageId(null);

    setMessages((prev) => {
      const updated = prev.map((m) => {
        if (m.id === messageId) {
          return {
            ...m,
            metadata: {
              ...m.metadata,
              isStreaming: false,
            },
          };
        }
        return m;
      });
      return updated;
    });
  }, []);

  /**
   * Add error message to chat
   */
  const addErrorMessage = useCallback((errorText: string) => {
    const errorMessage: ChatMessage = {
      id: generateMessageId(),
      role: 'system',
      content: `Error: ${errorText}`,
      timestamp: new Date(),
      conversationId,
      metadata: {
        error: {
          code: 'WEBSOCKET_ERROR',
          message: errorText,
        },
      },
    };
    setMessages((prev) => [...prev, errorMessage]);
  }, [conversationId]);

  /**
   * Send message to server
   */
  const sendMessage = useCallback((content: string) => {
    if (!socketRef.current?.connected) {
      setConnectionError('Not connected to server. Please wait for reconnection.');
      return;
    }

    if (!content.trim()) {
      return;
    }

    // Create user message
    const userMessage: ChatMessage = {
      id: generateMessageId(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
      conversationId,
    };

    // Add to local state immediately
    setMessages((prev) => [...prev, userMessage]);

    // Send to server
    socketRef.current.emit('message', {
      content: userMessage.content,
      conversationId,
      messageId: userMessage.id,
    });
  }, [conversationId]);

  /**
   * Clear all messages
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
    setStreamingMessageId(null);
  }, []);

  /**
   * Manually reconnect
   */
  const reconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current.connect();
    } else {
      connect();
    }
  }, [connect]);

  /**
   * Disconnect WebSocket
   */
  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setIsConnected(false);
  }, []);

  // Auto-connect on mount if enabled
  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  return {
    messages,
    sendMessage,
    isConnected,
    isConnecting,
    connectionError,
    conversationId,
    streamingMessageId,
    clearMessages,
    reconnect,
    disconnect,
  };
}

/**
 * Generate unique conversation ID
 */
function generateConversationId(): string {
  return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Generate unique message ID
 */
function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
