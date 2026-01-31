/**
 * ChatContainer Component - Main chat interface orchestrator
 * 
 * Responsibilities:
 * - Orchestrate chat layout with MessageList, InputBox, and CodePreview
 * - Integrate useChat and useExcelExecutor hooks
 * - Manage message list state and WebSocket connection
 * - Handle code execution approval workflow
 * - Coordinate between chat messages and code execution
 * 
 * Requirements: 1.1, 6.1, 6.2
 */

import React, { useState, useCallback, useEffect } from 'react';
import { makeStyles, tokens, shorthands } from '@fluentui/react-components';
import { MessageList } from './MessageList';
import { InputBox } from './InputBox';
import { CodePreview } from './CodePreview';
import { useChat } from '../../hooks/useChat';
import { useExcelExecutor } from '../../hooks/useExcelExecutor';
import { useOfficeContext } from '../../hooks/useOfficeContext';
import { ExecutionResult } from '../../../shared/types/excel';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    backgroundColor: tokens.colorNeutralBackground1,
  },
  messagesContainer: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  codePreviewContainer: {
    ...shorthands.padding('16px'),
    ...shorthands.borderTop('1px', 'solid', tokens.colorNeutralStroke2),
    backgroundColor: tokens.colorNeutralBackground2,
  },
  inputContainer: {
    flexShrink: 0,
  },
});

export interface ChatContainerProps {
  /**
   * Optional callback when a message is sent
   */
  onMessageSent?: (message: string) => void;
  
  /**
   * Optional callback when code is executed
   */
  onCodeExecuted?: (result: ExecutionResult) => void;
}

/**
 * ChatContainer - Main container for the chat interface
 */
export const ChatContainer: React.FC<ChatContainerProps> = ({
  onMessageSent,
  onCodeExecuted,
}) => {
  const styles = useStyles();
  
  // Office.js context
  const { isReady: isOfficeReady } = useOfficeContext();
  
  // Chat hook for WebSocket communication
  const {
    messages,
    sendMessage,
    isConnected,
    isConnecting,
  } = useChat({
    autoConnect: true,
  });
  
  // Excel executor hook for code execution
  const {
    executeCode,
    isExecuting,
  } = useExcelExecutor();
  
  // State for pending code execution
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [executionStatus, setExecutionStatus] = useState<'pending' | 'executing' | 'success' | 'error'>('pending');
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  
  /**
   * Handle sending a message
   */
  const handleSendMessage = useCallback(async (message: string) => {
    try {
      await sendMessage(message);
      
      if (onMessageSent) {
        onMessageSent(message);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  }, [sendMessage, onMessageSent]);
  
  /**
   * Handle code execution approval
   */
  const handleExecuteCode = useCallback(async () => {
    if (!pendingCode) return;
    
    try {
      setExecutionStatus('executing');
      
      const result = await executeCode(pendingCode);
      
      if (result.success) {
        setExecutionStatus('success');
        setExecutionResult(result);
        
        if (onCodeExecuted) {
          onCodeExecuted(result);
        }
        
        // Clear pending code after successful execution
        setTimeout(() => {
          setPendingCode(null);
          setExecutionResult(null);
          setExecutionStatus('pending');
        }, 5000);
      } else {
        setExecutionStatus('error');
        setExecutionResult(result);
      }
    } catch (error: any) {
      console.error('Code execution failed:', error);
      setExecutionStatus('error');
      setExecutionResult({
        success: false,
        error: error.message || 'Unknown execution error',
      });
    }
  }, [pendingCode, executeCode, onCodeExecuted]);
  
  /**
   * Handle code execution cancellation
   */
  const handleCancelExecution = useCallback(() => {
    setPendingCode(null);
    setExecutionResult(null);
    setExecutionStatus('pending');
  }, []);
  
  /**
   * Extract code from assistant messages
   * When the assistant sends code, show it in the CodePreview
   */
  useEffect(() => {
    if (messages.length === 0) return;
    
    const lastMessage = messages[messages.length - 1];
    
    // Check if the last message is from assistant and contains code
    if (lastMessage.role === 'assistant' && lastMessage.content) {
      // Simple code extraction - look for code blocks
      const codeBlockRegex = /```(?:javascript|js)?\n([\s\S]*?)```/;
      const match = lastMessage.content.match(codeBlockRegex);
      
      if (match && match[1]) {
        const extractedCode = match[1].trim();
        
        // Only set pending code if it's different from current
        if (extractedCode !== pendingCode) {
          setPendingCode(extractedCode);
          setExecutionStatus('pending');
          setExecutionResult(null);
        }
      }
    }
  }, [messages, pendingCode]);
  
  // Calculate container height for MessageList
  const [containerHeight, setContainerHeight] = useState(600);
  
  useEffect(() => {
    const updateHeight = () => {
      // Calculate available height
      const windowHeight = window.innerHeight;
      const inputHeight = 120; // Approximate input box height
      const codePreviewHeight = pendingCode ? 300 : 0;
      const availableHeight = windowHeight - inputHeight - codePreviewHeight - 40;
      
      setContainerHeight(Math.max(300, availableHeight));
    };
    
    updateHeight();
    window.addEventListener('resize', updateHeight);
    
    return () => window.removeEventListener('resize', updateHeight);
  }, [pendingCode]);
  
  return (
    <div className={styles.container}>
      {/* Messages List */}
      <div className={styles.messagesContainer}>
        <MessageList
          messages={messages}
          isLoading={isConnecting}
          height={containerHeight}
          autoScrollToBottom={true}
        />
      </div>
      
      {/* Code Preview (shown when there's pending code) */}
      {pendingCode && (
        <div className={styles.codePreviewContainer}>
          <CodePreview
            code={pendingCode}
            executionStatus={executionStatus}
            executionResult={executionResult || undefined}
            onExecute={handleExecuteCode}
            onCancel={handleCancelExecution}
            showActions={executionStatus === 'pending'}
          />
        </div>
      )}
      
      {/* Input Box */}
      <div className={styles.inputContainer}>
        <InputBox
          onSend={handleSendMessage}
          isLoading={isConnecting || isExecuting}
          isDisabled={!isOfficeReady || !isConnected}
          placeholder={
            !isOfficeReady
              ? 'Waiting for Office.js...'
              : !isConnected
              ? 'Connecting to server...'
              : 'Ask me to create a financial model...'
          }
        />
      </div>
    </div>
  );
};

export default ChatContainer;
