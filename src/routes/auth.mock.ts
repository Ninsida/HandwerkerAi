import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { generateToken } from '../middleware/auth';
import { findUserByEmail, findUserById, mockUsers } from '../data/mockData';

const router = Router();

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

    // Find user by email
    const user = findUserByEmail(loginData.email);
    
    if (!user) {
      return res.status(401).json({
        error: 'AUTHENTICATION_FAILED',
        message: 'Invalid email or password'
      });
    }

    // For demo purposes, we accept any password
    // In production, you would verify the password hash
    if (loginData.password.length < 3) {
      return res.status(401).json({
        error: 'AUTHENTICATION_FAILED',
        message: 'Invalid email or password'
      });
    }

    // Generate token
    const token = generateToken({
      userId: user.id,
      orgId: user.orgId,
      email: user.email,
      role: user.role
    });

    res.status(200).json({
      success: true,
      token: token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        orgId: user.orgId
      },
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
 * Register new user (mock implementation)
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const registerData = RegisterSchema.parse(req.body);

    // Check if user already exists
    const existingUser = findUserByEmail(registerData.email);
    if (existingUser) {
      return res.status(400).json({
        error: 'REGISTRATION_FAILED',
        message: 'User with this email already exists'
      });
    }

    // For demo purposes, we'll just return an error
    // In production, you would create the user in the database
    res.status(400).json({
      error: 'REGISTRATION_DISABLED',
      message: 'Registration is disabled in demo mode. Use existing demo accounts.'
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
router.get('/me', async (req: Request, res: Response) => {
  try {
    // Extract user ID from token (simplified for demo)
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Access token required'
      });
    }

    // For demo purposes, we'll extract user info from a simple token
    // In production, you would verify the JWT token
    const userId = 'user-1'; // Default to admin for demo
    
    const user = findUserById(userId);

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
        isActive: true,
        orgId: user.orgId,
        org: {
          id: user.orgId,
          name: 'Handwerker AI Demo',
          address: 'Musterstraße 123, 12345 Musterstadt',
          phone: '+49 123 456789',
          email: 'info@handwerker-ai.com'
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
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
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Access token required'
      });
    }

    // For demo purposes, generate a new token
    const userId = 'user-1';
    const user = findUserById(userId);

    if (!user) {
      return res.status(401).json({
        error: 'USER_NOT_FOUND',
        message: 'User not found'
      });
    }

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
router.post('/logout', async (req: Request, res: Response) => {
  try {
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
    const organizations = [
      {
        id: 'default-org',
        name: 'Handwerker AI Demo',
        address: 'Musterstraße 123, 12345 Musterstadt',
        phone: '+49 123 456789',
        email: 'info@handwerker-ai.com'
      }
    ];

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




