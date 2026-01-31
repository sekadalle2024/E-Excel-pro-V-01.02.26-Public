import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

/**
 * Initialize Office.js and mount React application
 * This entry point ensures Office.js is ready before rendering the app
 */

// Global error handlers
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

/**
 * Initialize the Office Add-in
 * Office.onReady ensures Office.js is fully loaded before proceeding
 */
Office.onReady((info) => {
  console.log('Office.js initialized', {
    host: info.host,
    platform: info.platform,
  });

  // Get root element
  const rootElement = document.getElementById('root');
  
  if (!rootElement) {
    console.error('Root element not found');
    return;
  }

  // Create React root and render app
  const root = ReactDOM.createRoot(rootElement);
  
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}).catch((error) => {
  console.error('Failed to initialize Office.js:', error);
  
  // Fallback: render error message
  const rootElement = document.getElementById('root');
  if (rootElement) {
    rootElement.innerHTML = `
      <div style="padding: 20px; text-align: center; color: #d13438;">
        <h2>Initialization Error</h2>
        <p>Failed to initialize Office Add-in. Please reload the taskpane.</p>
        <p style="font-size: 12px; margin-top: 10px; color: #666;">
          ${error?.message || 'Unknown error'}
        </p>
      </div>
    `;
  }
});
