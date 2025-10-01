import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { loginUser, registerUser, getCurrentUser, authenticateToken } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const LoginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
});

const RegisterSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required'),
  orgId: z.string().optional(),
  role: z.enum(['ADMIN', 'HANDWERKER', 'DISPATCHER']).optional(),
  phone: z.string().optional(),
  specialties: z.array(z.string()).optional()
});

/**
 * POST /api/auth/login
 * Login user and return JWT token
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const loginData = LoginSchema.parse(req.body);

    // Login user
    const result = await loginUser(loginData.email, loginData.password);

    res.status(200).json({
      success: true,
      token: result.token,
      user: result.user,
      message: 'Login successful'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      });
    }

    console.error('Login error:', error);
    res.status(401).json({
      error: 'AUTHENTICATION_FAILED',
      message: error instanceof Error ? error.message : 'Login failed'
    });
  }
});

/**
 * POST /api/auth/register
 * Register new user
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const registerData = RegisterSchema.parse(req.body);

    // Set default orgId if not provided
    if (!registerData.orgId) {
      registerData.orgId = 'default-org';
    }

    // Register user
    const result = await registerUser(registerData);

    res.status(201).json({
      success: true,
      token: result.token,
      user: result.user,
      message: 'Registration successful'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      });
    }

    console.error('Registration error:', error);
    res.status(400).json({
      error: 'REGISTRATION_FAILED',
      message: error instanceof Error ? error.message : 'Registration failed'
    });
  }
});

/**
 * GET /api/auth/me
 * Get current user information
 */
router.get('/me', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    const user = await getCurrentUser(userId);

    if (!user) {
      return res.status(404).json({
        error: 'USER_NOT_FOUND',
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        specialties: user.specialties,
        isActive: user.isActive,
        orgId: user.orgId,
        org: user.org ? {
          id: user.org.id,
          name: user.org.name,
          address: user.org.address,
          phone: user.org.phone,
          email: user.org.email
        } : null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });

  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to get user information'
    });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh JWT token
 */
router.post('/refresh', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    const user = await getCurrentUser(userId);

    if (!user || !user.isActive) {
      return res.status(401).json({
        error: 'USER_NOT_FOUND',
        message: 'User not found or inactive'
      });
    }

    // Generate new token
    const { generateToken } = await import('../middleware/auth');
    const newToken = generateToken({
      userId: user.id,
      orgId: user.orgId,
      email: user.email,
      role: user.role
    });

    res.status(200).json({
      success: true,
      token: newToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        orgId: user.orgId
      },
      message: 'Token refreshed successfully'
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to refresh token'
    });
  }
});

/**
 * POST /api/auth/logout
 * Logout user (client-side token removal)
 */
router.post('/logout', authenticateToken, async (req: Request, res: Response) => {
  try {
    // In a stateless JWT system, logout is handled client-side
    // You could implement token blacklisting here if needed

    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to logout'
    });
  }
});

/**
 * GET /api/auth/organizations
 * Get available organizations (for registration)
 */
router.get('/organizations', async (req: Request, res: Response) => {
  try {
    const organizations = await prisma.org.findMany({
      select: {
        id: true,
        name: true,
        address: true,
        phone: true,
        email: true
      },
      where: {
        // Add any filtering logic here
      }
    });

    res.status(200).json({
      success: true,
      organizations
    });

  } catch (error) {
    console.error('Get organizations error:', error);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch organizations'
    });
  }
});

export default router;
