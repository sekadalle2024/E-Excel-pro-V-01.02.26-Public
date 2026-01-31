import React, { lazy, Suspense } from 'react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import ErrorBoundary from './components/Shared/ErrorBoundary';
import LoadingSpinner from './components/Shared/LoadingSpinner';

/**
 * Lazy load components for code splitting and performance optimization
 * This reduces initial bundle size and improves load times
 */
const ChatContainer = lazy(() => import('./components/Chat/ChatContainer'));
const ModelViewer = lazy(() => import('./components/Financial/ModelViewer'));

/**
 * Main App Component
 * 
 * Responsibilities:
 * - Initialize Fluent UI theme provider for consistent Office design
 * - Wrap application in ErrorBoundary for graceful error handling
 * - Implement lazy loading with Suspense for performance
 * - Provide routing structure (if needed in future)
 * 
 * Requirements: 6.1, 10.3
 */
const App: React.FC = () => {
  return (
    <FluentProvider theme={webLightTheme}>
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner label="Loading application..." />}>
          <AppContent />
        </Suspense>
      </ErrorBoundary>
    </FluentProvider>
  );
};

/**
 * App Content Component
 * 
 * Currently renders ChatContainer as the main interface
 * Can be extended with React Router for multiple views:
 * - Chat interface (default)
 * - Model viewer
 * - Settings
 * - Help/Documentation
 */
const AppContent: React.FC = () => {
  // For now, we render ChatContainer directly
  // In future, this can be replaced with React Router:
  // 
  // <BrowserRouter>
  //   <Routes>
  //     <Route path="/" element={<ChatContainer />} />
  //     <Route path="/models" element={<ModelViewer />} />
  //   </Routes>
  // </BrowserRouter>
  
  return <ChatContainer />;
};

export default App;
