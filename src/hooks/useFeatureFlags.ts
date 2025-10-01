import { useState, useEffect } from 'react';

interface FeatureFlags {
  [key: string]: boolean;
}

interface FeatureFlagResponse {
  flags: FeatureFlags;
  timestamp: string;
}

/**
 * React hook for accessing feature flags
 */
export function useFeatureFlags(): {
  flags: FeatureFlags;
  loading: boolean;
  error: string | null;
  isEnabled: (flagName: string) => boolean;
  refresh: () => Promise<void>;
} {
  const [flags, setFlags] = useState<FeatureFlags>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeatureFlags = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/feature-flags', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch feature flags');
      }

      const data: FeatureFlagResponse = await response.json();
      setFlags(data.flags);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      // Fallback to default flags if fetch fails
      setFlags(getDefaultFeatureFlags());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeatureFlags();
  }, []);

  const isEnabled = (flagName: string): boolean => {
    return flags[flagName] === true;
  };

  const refresh = async () => {
    await fetchFeatureFlags();
  };

  return {
    flags,
    loading,
    error,
    isEnabled,
    refresh
  };
}

/**
 * Hook for checking a single feature flag
 */
export function useFeatureFlag(flagName: string): {
  enabled: boolean;
  loading: boolean;
  error: string | null;
} {
  const { flags, loading, error, isEnabled } = useFeatureFlags();

  return {
    enabled: isEnabled(flagName),
    loading,
    error
  };
}

/**
 * Component wrapper that conditionally renders children based on feature flag
 */
interface FeatureFlagProps {
  flag: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function FeatureFlag({ flag, children, fallback = null }: FeatureFlagProps) {
  const { enabled, loading } = useFeatureFlag(flag);

  if (loading) {
    return <div>Loading...</div>;
  }

  return enabled ? <>{children}</> : <>{fallback}</>;
}

/**
 * Higher-order component for feature flag protection
 */
export function withFeatureFlag<T extends object>(
  flagName: string,
  fallbackComponent?: React.ComponentType<T>
) {
  return function FeatureFlagHOC(Component: React.ComponentType<T>) {
    return function WrappedComponent(props: T) {
      const { enabled, loading } = useFeatureFlag(flagName);

      if (loading) {
        return <div>Loading...</div>;
      }

      if (!enabled) {
        return fallbackComponent ? <fallbackComponent {...props} /> : null;
      }

      return <Component {...props} />;
    };
  };
}

/**
 * Default feature flags for fallback
 */
function getDefaultFeatureFlags(): FeatureFlags {
  return {
    WHATSAPP_INTEGRATION: process.env.REACT_APP_FEATURE_WHATSAPP_INTEGRATION === 'true',
    AUTOMATIC_APPOINTMENT_SUGGESTIONS: process.env.REACT_APP_FEATURE_AUTO_APPOINTMENTS === 'true',
    PDF_OFFER_GENERATION: process.env.REACT_APP_FEATURE_PDF_OFFERS === 'true',
    EMAIL_NOTIFICATIONS: process.env.REACT_APP_FEATURE_EMAIL_NOTIFICATIONS === 'true',
    ADVANCED_ANALYTICS: process.env.REACT_APP_FEATURE_ADVANCED_ANALYTICS === 'true',
    MULTI_LANGUAGE_SUPPORT: process.env.REACT_APP_FEATURE_MULTI_LANGUAGE === 'true',
    CALENDAR_INTEGRATION: process.env.REACT_APP_FEATURE_CALENDAR_INTEGRATION === 'true',
    CUSTOMER_PORTAL: process.env.REACT_APP_FEATURE_CUSTOMER_PORTAL === 'true'
  };
}

export default {
  useFeatureFlags,
  useFeatureFlag,
  FeatureFlag,
  withFeatureFlag
};






