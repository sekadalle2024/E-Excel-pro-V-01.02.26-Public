/**
 * useOfficeContext Hook - React hook for Office.js initialization
 * 
 * This hook provides:
 * 1. Office.js initialization detection using Office.onReady
 * 2. Excel host detection
 * 3. isReady flag for conditional rendering
 * 4. Excel context object access
 * 5. Graceful error handling for initialization failures
 */

import { useState, useEffect } from 'react';

// Declare Office.js globals for TypeScript
declare const Office: any;
declare const Excel: any;

export interface OfficeContextInfo {
  host: string;
  platform: string;
  version: string;
}

export interface UseOfficeContextReturn {
  isReady: boolean;
  isInitializing: boolean;
  error: string | null;
  context: OfficeContextInfo | null;
  isExcelHost: boolean;
  officeVersion: string | null;
}

/**
 * Hook for detecting and managing Office.js initialization
 */
export function useOfficeContext(): UseOfficeContextReturn {
  const [isReady, setIsReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [context, setContext] = useState<OfficeContextInfo | null>(null);
  const [isExcelHost, setIsExcelHost] = useState(false);
  const [officeVersion, setOfficeVersion] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    /**
     * Initialize Office.js and detect host
     */
    const initializeOffice = async () => {
      try {
        // Check if Office is available
        if (typeof Office === 'undefined') {
          throw new Error('Office.js is not loaded. Please ensure the add-in is running in Excel.');
        }

        // Wait for Office.js to be ready
        const info = await Office.onReady();

        if (!mounted) {
          return;
        }

        // Check if running in Excel host
        const isExcel = info.host === Office.HostType.Excel;
        setIsExcelHost(isExcel);

        if (!isExcel) {
          throw new Error(
            `This add-in is designed for Excel. Current host: ${getHostName(info.host)}`
          );
        }

        // Check if Excel API is available
        if (typeof Excel === 'undefined') {
          throw new Error('Excel API is not available. Please ensure you are running in Excel.');
        }

        // Extract context information
        const contextInfo: OfficeContextInfo = {
          host: getHostName(info.host),
          platform: getPlatformName(info.platform),
          version: Office.context?.diagnostics?.version || 'Unknown',
        };

        setContext(contextInfo);
        setOfficeVersion(contextInfo.version);
        setIsReady(true);
        setError(null);

        console.log('Office.js initialized successfully', contextInfo);

      } catch (err: any) {
        console.error('Office.js initialization error:', err);
        
        if (mounted) {
          setError(err.message || 'Failed to initialize Office.js');
          setIsReady(false);
        }
      } finally {
        if (mounted) {
          setIsInitializing(false);
        }
      }
    };

    // Start initialization
    initializeOffice();

    // Cleanup
    return () => {
      mounted = false;
    };
  }, []);

  return {
    isReady,
    isInitializing,
    error,
    context,
    isExcelHost,
    officeVersion,
  };
}

/**
 * Get human-readable host name
 */
function getHostName(hostType: any): string {
  if (typeof Office === 'undefined') {
    return 'Unknown';
  }

  const hostMap: Record<string, string> = {
    [Office.HostType.Excel]: 'Excel',
    [Office.HostType.Word]: 'Word',
    [Office.HostType.PowerPoint]: 'PowerPoint',
    [Office.HostType.Outlook]: 'Outlook',
    [Office.HostType.OneNote]: 'OneNote',
    [Office.HostType.Project]: 'Project',
    [Office.HostType.Access]: 'Access',
  };

  return hostMap[hostType] || 'Unknown';
}

/**
 * Get human-readable platform name
 */
function getPlatformName(platformType: any): string {
  if (typeof Office === 'undefined') {
    return 'Unknown';
  }

  const platformMap: Record<string, string> = {
    [Office.PlatformType.PC]: 'Windows',
    [Office.PlatformType.Mac]: 'macOS',
    [Office.PlatformType.iOS]: 'iOS',
    [Office.PlatformType.Android]: 'Android',
    [Office.PlatformType.Universal]: 'Universal',
    [Office.PlatformType.OfficeOnline]: 'Office Online',
  };

  return platformMap[platformType] || 'Unknown';
}
