import { Request, Response, NextFunction } from 'express';

interface FeatureFlags {
  [key: string]: boolean;
}

interface UserContext {
  id?: string;
  orgId?: string;
  role?: string;
}

/**
 * Default feature flags configuration
 */
const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  WHATSAPP_INTEGRATION: process.env.FEATURE_WHATSAPP_INTEGRATION === 'true',
  AUTOMATIC_APPOINTMENT_SUGGESTIONS: process.env.FEATURE_AUTO_APPOINTMENTS === 'true',
  PDF_OFFER_GENERATION: process.env.FEATURE_PDF_OFFERS === 'true',
  EMAIL_NOTIFICATIONS: process.env.FEATURE_EMAIL_NOTIFICATIONS === 'true',
  ADVANCED_ANALYTICS: process.env.FEATURE_ADVANCED_ANALYTICS === 'true',
  MULTI_LANGUAGE_SUPPORT: process.env.FEATURE_MULTI_LANGUAGE_SUPPORT === 'true',
  CALENDAR_INTEGRATION: process.env.FEATURE_CALENDAR_INTEGRATION === 'true',
  CUSTOMER_PORTAL: process.env.FEATURE_CUSTOMER_PORTAL === 'true',
  AUDIT_LOGGING: true,
  REAL_TIME_NOTIFICATIONS: true,
  MOBILE_APP_SUPPORT: false,
  AI_PRIORITY_SCORING: false,
  AUTOMATIC_INVOICING: false,
  CUSTOMER_FEEDBACK_SYSTEM: false
};

/**
 * Organization-specific feature flag overrides
 */
const ORG_FEATURE_OVERRIDES: Record<string, Partial<FeatureFlags>> = {
  'default-org': {
    WHATSAPP_INTEGRATION: true,
    AUTOMATIC_APPOINTMENT_SUGGESTIONS: true,
    PDF_OFFER_GENERATION: true,
    EMAIL_NOTIFICATIONS: true,
    CALENDAR_INTEGRATION: true
  },
  'premium-org': {
    ...DEFAULT_FEATURE_FLAGS,
    ADVANCED_ANALYTICS: true,
    AI_PRIORITY_SCORING: true,
    AUTOMATIC_INVOICING: true,
    CUSTOMER_FEEDBACK_SYSTEM: true
  }
};

/**
 * User role-based feature flag restrictions
 */
const ROLE_FEATURE_RESTRICTIONS: Record<string, string[]> = {
  'HANDWERKER': [
    'ADVANCED_ANALYTICS',
    'AUDIT_LOGGING',
    'ORG_MANAGEMENT'
  ],
  'DISPATCHER': [
    'ORG_MANAGEMENT'
  ]
};

/**
 * Get feature flags for a specific user and organization
 */
export function getFeatureFlags(userId?: string, orgId?: string): FeatureFlags {
  // Start with default flags
  let flags = { ...DEFAULT_FEATURE_FLAGS };

  // Apply organization-specific overrides
  if (orgId && ORG_FEATURE_OVERRIDES[orgId]) {
    flags = { ...flags, ...ORG_FEATURE_OVERRIDES[orgId] };
  }

  // TODO: Apply user-specific overrides from database
  // This would typically fetch from a user_preferences or feature_flags table

  return flags;
}

/**
 * Get all available feature flags (for admin interface)
 */
export function getAllFeatureFlags(): {
  flags: FeatureFlags;
  categories: Record<string, string[]>;
  descriptions: Record<string, string>;
} {
  const categories = {
    'Communication': [
      'WHATSAPP_INTEGRATION',
      'EMAIL_NOTIFICATIONS',
      'REAL_TIME_NOTIFICATIONS'
    ],
    'Scheduling': [
      'AUTOMATIC_APPOINTMENT_SUGGESTIONS',
      'CALENDAR_INTEGRATION'
    ],
    'Documentation': [
      'PDF_OFFER_GENERATION',
      'AUDIT_LOGGING'
    ],
    'Analytics': [
      'ADVANCED_ANALYTICS',
      'AI_PRIORITY_SCORING'
    ],
    'Customer Experience': [
      'CUSTOMER_PORTAL',
      'CUSTOMER_FEEDBACK_SYSTEM',
      'MULTI_LANGUAGE_SUPPORT'
    ],
    'Business': [
      'AUTOMATIC_INVOICING',
      'MOBILE_APP_SUPPORT'
    ]
  };

  const descriptions = {
    'WHATSAPP_INTEGRATION': 'Enable WhatsApp Business API integration for customer communication',
    'AUTOMATIC_APPOINTMENT_SUGGESTIONS': 'Automatically suggest available appointment slots',
    'PDF_OFFER_GENERATION': 'Generate professional PDF offers automatically',
    'EMAIL_NOTIFICATIONS': 'Send email notifications for status updates',
    'ADVANCED_ANALYTICS': 'Advanced reporting and analytics dashboard',
    'MULTI_LANGUAGE_SUPPORT': 'Support for multiple languages in the interface',
    'CALENDAR_INTEGRATION': 'Integration with Google Calendar and Outlook',
    'CUSTOMER_PORTAL': 'Customer self-service portal',
    'AUDIT_LOGGING': 'Comprehensive audit logging for all actions',
    'REAL_TIME_NOTIFICATIONS': 'Real-time notifications and updates',
    'MOBILE_APP_SUPPORT': 'Mobile app for handwerkers',
    'AI_PRIORITY_SCORING': 'AI-powered priority scoring for tickets',
    'AUTOMATIC_INVOICING': 'Automatic invoice generation and sending',
    'CUSTOMER_FEEDBACK_SYSTEM': 'Customer feedback collection and management'
  };

  return {
    flags: DEFAULT_FEATURE_FLAGS,
    categories,
    descriptions
  };
}

/**
 * Check if a specific feature flag is enabled for a user/org
 */
export function isFeatureEnabled(
  flagName: string, 
  userId?: string, 
  orgId?: string
): boolean {
  const flags = getFeatureFlags(userId, orgId);
  return flags[flagName] === true;
}

/**
 * Middleware to add feature flags to request object
 */
export function featureFlagsMiddleware(req: Request, res: Response, next: NextFunction) {
  const userId = (req as any).user?.id;
  const orgId = (req as any).user?.orgId;
  
  (req as any).featureFlags = getFeatureFlags(userId, orgId);
  (req as any).isFeatureEnabled = (flagName: string) => isFeatureEnabled(flagName, userId, orgId);
  
  next();
}

/**
 * Middleware to check if a feature is enabled before proceeding
 */
export function requireFeature(flagName: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).user?.id;
    const orgId = (req as any).user?.orgId;
    
    if (!isFeatureEnabled(flagName, userId, orgId)) {
      return res.status(403).json({
        error: 'FEATURE_DISABLED',
        message: `Feature '${flagName}' is not enabled for this organization`,
        flag: flagName
      });
    }
    
    next();
  };
}

/**
 * Get feature flag configuration for frontend
 */
export function getFrontendFeatureFlags(userId?: string, orgId?: string): {
  flags: FeatureFlags;
  timestamp: string;
} {
  return {
    flags: getFeatureFlags(userId, orgId),
    timestamp: new Date().toISOString()
  };
}

export default {
  getFeatureFlags,
  getAllFeatureFlags,
  isFeatureEnabled,
  featureFlagsMiddleware,
  requireFeature,
  getFrontendFeatureFlags
};
