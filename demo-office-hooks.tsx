/**
 * Demo: Office.js Hooks Usage
 * 
 * This file demonstrates how to use the three custom hooks together:
 * - useOfficeContext: Detect Office.js initialization
 * - useExcelExecutor: Execute Office.js code
 * - useChat: Manage WebSocket chat connection
 */

import React from 'react';
import { useOfficeContext, useExcelExecutor, useChat } from './src/taskpane/hooks';

function FinancialModelerApp() {
  // 1. Check if Office.js is ready
  const { isReady, isInitializing, error: officeError, context, isExcelHost } = useOfficeContext();

  // 2. Setup Excel code executor
  const {
    executeCode,
    isExecuting,
    lastResult,
    executionHistory,
    executionStats,
    clearHistory,
    error: executionError,
  } = useExcelExecutor();

  // 3. Setup chat connection
  const {
    messages,
    sendMessage,
    isConnected,
    isConnecting,
    connectionError,
    conversationId,
    streamingMessageId,
    clearMessages,
    reconnect,
  } = useChat({
    serverUrl: 'http://localhost:3001',
    autoConnect: true,
  });

  // Handle Office.js initialization
  if (isInitializing) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h2>Initializing Office.js...</h2>
        <p>Please wait while we connect to Excel.</p>
      </div>
    );
  }

  if (officeError || !isReady) {
    return (
      <div style={{ padding: '20px', color: 'red' }}>
        <h2>Office.js Error</h2>
        <p>{officeError || 'Failed to initialize Office.js'}</p>
        <p>Please ensure this add-in is running in Excel.</p>
      </div>
    );
  }

  if (!isExcelHost) {
    return (
      <div style={{ padding: '20px', color: 'orange' }}>
        <h2>Wrong Host Application</h2>
        <p>This add-in is designed for Excel only.</p>
        <p>Current host: {context?.host}</p>
      </div>
    );
  }

  // Handle sending a message
  const handleSendMessage = (content: string) => {
    if (!isConnected) {
      alert('Not connected to server. Please wait for reconnection.');
      return;
    }
    sendMessage(content);
  };

  // Handle code execution from chat
  const handleExecuteCode = async (code: string) => {
    const result = await executeCode(code);
    
    if (result.success) {
      console.log('Code executed successfully:', result);
      alert(`Success! Execution time: ${result.executionTime?.toFixed(2)}ms`);
    } else {
      console.error('Code execution failed:', result.error);
      alert(`Error: ${result.error}`);
    }
  };

  // Example: Execute a simple DCF model creation
  const handleCreateDCFModel = async () => {
    const dcfCode = `
      await Excel.run(async (context) => {
        const sheet = context.workbook.worksheets.getActiveWorksheet();
        
        // Create DCF model headers
        const headers = sheet.getRange("A1:E1");
        headers.values = [["Year", "Revenue", "EBITDA", "FCF", "PV"]];
        headers.format.font.bold = true;
        
        // Add sample data
        const data = sheet.getRange("A2:E6");
        data.values = [
          [2024, 1000000, 300000, 250000, "=E2/(1+0.1)^A2"],
          [2025, 1100000, 330000, 275000, "=E3/(1+0.1)^A3"],
          [2026, 1210000, 363000, 302500, "=E4/(1+0.1)^A4"],
          [2027, 1331000, 399300, 332750, "=E5/(1+0.1)^A5"],
          [2028, 1464100, 439230, 366025, "=E6/(1+0.1)^A6"]
        ];
        
        // Format as currency
        sheet.getRange("B2:E6").numberFormat = "$#,##0";
        
        // Add NPV calculation
        const npvLabel = sheet.getRange("A8");
        npvLabel.values = [["NPV"]];
        npvLabel.format.font.bold = true;
        
        const npvValue = sheet.getRange("B8");
        npvValue.formulas = [["=SUM(E2:E6)"]];
        npvValue.numberFormat = "$#,##0";
        
        await context.sync();
      });
    `;

    await handleExecuteCode(dcfCode);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>AI Financial Modeler</h1>

      {/* Office.js Status */}
      <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#e8f5e9', borderRadius: '5px' }}>
        <h3>Office.js Status</h3>
        <p>✅ Ready: {isReady ? 'Yes' : 'No'}</p>
        <p>📊 Host: {context?.host}</p>
        <p>💻 Platform: {context?.platform}</p>
        <p>📦 Version: {context?.version}</p>
      </div>

      {/* WebSocket Status */}
      <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: isConnected ? '#e3f2fd' : '#ffebee', borderRadius: '5px' }}>
        <h3>WebSocket Status</h3>
        <p>{isConnected ? '✅' : '❌'} Connected: {isConnected ? 'Yes' : 'No'}</p>
        {isConnecting && <p>🔄 Connecting...</p>}
        {connectionError && <p style={{ color: 'red' }}>❌ Error: {connectionError}</p>}
        <p>🆔 Conversation ID: {conversationId}</p>
        {!isConnected && (
          <button onClick={reconnect} style={{ padding: '5px 10px', cursor: 'pointer' }}>
            Reconnect
          </button>
        )}
      </div>

      {/* Execution Stats */}
      <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#fff3e0', borderRadius: '5px' }}>
        <h3>Execution Statistics</h3>
        <p>📊 Total Executions: {executionStats.totalExecutions}</p>
        <p>✅ Successful: {executionStats.successfulExecutions}</p>
        <p>❌ Failed: {executionStats.failedExecutions}</p>
        <p>⚡ Avg Time: {executionStats.averageExecutionTime.toFixed(2)}ms</p>
        <p>📈 Success Rate: {executionStats.successRate.toFixed(1)}%</p>
        {executionHistory.length > 0 && (
          <button onClick={clearHistory} style={{ padding: '5px 10px', cursor: 'pointer', marginTop: '10px' }}>
            Clear History
          </button>
        )}
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#f3e5f5', borderRadius: '5px' }}>
        <h3>Quick Actions</h3>
        <button
          onClick={handleCreateDCFModel}
          disabled={isExecuting || !isReady}
          style={{
            padding: '10px 20px',
            cursor: isExecuting ? 'not-allowed' : 'pointer',
            backgroundColor: isExecuting ? '#ccc' : '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            marginRight: '10px',
          }}
        >
          {isExecuting ? 'Executing...' : 'Create DCF Model'}
        </button>
      </div>

      {/* Chat Messages */}
      <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#fafafa', borderRadius: '5px', maxHeight: '300px', overflowY: 'auto' }}>
        <h3>Chat Messages ({messages.length})</h3>
        {messages.length === 0 ? (
          <p style={{ color: '#999' }}>No messages yet. Start a conversation!</p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                padding: '10px',
                marginBottom: '10px',
                backgroundColor: msg.role === 'user' ? '#e3f2fd' : '#f1f8e9',
                borderRadius: '5px',
                borderLeft: `4px solid ${msg.role === 'user' ? '#2196F3' : '#8BC34A'}`,
              }}
            >
              <strong>{msg.role === 'user' ? '👤 You' : '🤖 Assistant'}:</strong>
              <p style={{ margin: '5px 0' }}>{msg.content}</p>
              <small style={{ color: '#666' }}>{new Date(msg.timestamp).toLocaleTimeString()}</small>
              {msg.metadata?.isStreaming && <span style={{ marginLeft: '10px', color: '#FF9800' }}>⏳ Streaming...</span>}
            </div>
          ))
        )}
        {streamingMessageId && <p style={{ color: '#FF9800' }}>⏳ Receiving message...</p>}
        {messages.length > 0 && (
          <button onClick={clearMessages} style={{ padding: '5px 10px', cursor: 'pointer', marginTop: '10px' }}>
            Clear Messages
          </button>
        )}
      </div>

      {/* Send Message */}
      <div style={{ padding: '10px', backgroundColor: '#fff', borderRadius: '5px', border: '1px solid #ddd' }}>
        <h3>Send Message</h3>
        <input
          type="text"
          placeholder="Type your financial modeling request..."
          disabled={!isConnected || !isReady}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && e.currentTarget.value.trim()) {
              handleSendMessage(e.currentTarget.value);
              e.currentTarget.value = '';
            }
          }}
          style={{
            width: '100%',
            padding: '10px',
            fontSize: '14px',
            border: '1px solid #ddd',
            borderRadius: '5px',
          }}
        />
        <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
          Press Enter to send. Status: {isConnected ? '✅ Connected' : '❌ Disconnected'}
        </p>
      </div>

      {/* Errors */}
      {executionError && (
        <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px', color: 'red' }}>
          <h4>Execution Error</h4>
          <p>{executionError}</p>
        </div>
      )}

      {lastResult && !lastResult.success && (
        <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#fff3e0', borderRadius: '5px' }}>
          <h4>Last Execution Result</h4>
          <p>❌ Failed: {lastResult.error}</p>
          <p>⏱️ Time: {lastResult.executionTime?.toFixed(2)}ms</p>
        </div>
      )}

      {lastResult && lastResult.success && (
        <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#e8f5e9', borderRadius: '5px' }}>
          <h4>Last Execution Result</h4>
          <p>✅ Success!</p>
          <p>⏱️ Time: {lastResult.executionTime?.toFixed(2)}ms</p>
          {lastResult.affectedRanges && lastResult.affectedRanges.length > 0 && (
            <p>📊 Affected Ranges: {lastResult.affectedRanges.join(', ')}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default FinancialModelerApp;
