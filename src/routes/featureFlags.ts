import { Router, Request, Response } from 'express';
import { getFeatureFlags, getAllFeatureFlags } from '../middleware/featureFlags';

const router = Router();

/**
 * GET /api/feature-flags
 * Get feature flags for the current user/organization
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    // Extract user and org info from JWT token or session
    const userId = (req as any).user?.id;
    const orgId = (req as any).user?.orgId;

    // Get feature flags for this user/org
    const flags = getFeatureFlags(userId, orgId);

    res.status(200).json({
      success: true,
      flags,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Get feature flags error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch feature flags'
    });
  }
});

/**
 * GET /api/feature-flags/all
 * Get all available feature flags (admin only)
 */
router.get('/all', async (req: Request, res: Response) => {
  try {
    // TODO: Add admin authorization check
    const allFlags = getAllFeatureFlags();

    res.status(200).json({
      success: true,
      flags: allFlags
    });

  } catch (error) {
    console.error('Get all feature flags error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch all feature flags'
    });
  }
});

export default router;






