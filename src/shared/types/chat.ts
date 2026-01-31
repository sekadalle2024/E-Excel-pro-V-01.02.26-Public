/**
 * Chat message types for the conversation interface
 */

import { ExecutionResult } from './excel';

export type MessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  conversationId: string;
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  codeBlock?: CodeBlock;
  executionResult?: ExecutionResult;
  error?: ErrorInfo;
  isStreaming?: boolean;
}

export interface CodeBlock {
  language: string;
  code: string;
  isExecutable: boolean;
  executionStatus?: 'pending' | 'executing' | 'success' | 'error';
}

export interface ErrorInfo {
  code: string;
  message: string;
  details?: string;
  stack?: string;
}

export interface Message {
  id: string;
  content: string;
  role: MessageRole;
  timestamp: Date;
  codeBlock?: CodeBlock;
}

export interface Conversation {
  id: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
  userId?: string;
  title?: string;
}

export interface StreamingChunk {
  conversationId: string;
  messageId: string;
  content: string;
  isComplete: boolean;
}
