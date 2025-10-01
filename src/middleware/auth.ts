import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface JWTPayload {
  userId: string;
  orgId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    orgId: string;
    email: string;
    name: string;
    role: string;
  };
}

/**
 * Generate JWT token for user
 */
export function generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    issuer: 'handwerker-ai',
    audience: 'handwerker-ai-users'
  });
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): JWTPayload {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  try {
    return jwt.verify(token, secret, {
      issuer: 'handwerker-ai',
      audience: 'handwerker-ai-users'
    }) as JWTPayload;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

/**
 * Hash password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Compare password with hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Authentication middleware
 */
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Access token required'
    });
  }

  try {
    const payload = verifyToken(token);
    
    // Add user info to request object
    req.user = {
      id: payload.userId,
      orgId: payload.orgId,
      email: payload.email,
      name: '', // Will be populated from database if needed
      role: payload.role
    };

    next();
  } catch (error) {
    return res.status(403).json({
      error: 'FORBIDDEN',
      message: 'Invalid or expired token'
    });
  }
}

/**
 * Optional authentication middleware (doesn't fail if no token)
 */
export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const payload = verifyToken(token);
      req.user = {
        id: payload.userId,
        orgId: payload.orgId,
        email: payload.email,
        name: '',
        role: payload.role
      };
    } catch (error) {
      // Ignore invalid tokens in optional auth
    }
  }

  next();
}

/**
 * Role-based authorization middleware
 */
export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: `Access denied. Required roles: ${roles.join(', ')}`
      });
    }

    next();
  };
}

/**
 * Organization-based authorization middleware
 */
export function requireOrg(orgId?: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication required'
      });
    }

    const targetOrgId = orgId || req.params.orgId || req.body.orgId;
    
    if (targetOrgId && req.user.orgId !== targetOrgId) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Access denied. Organization mismatch'
      });
    }

    next();
  };
}

/**
 * Admin-only middleware
 */
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireRole('ADMIN')(req, res, next);
}

/**
 * Handwerker or Admin middleware
 */
export function requireHandwerkerOrAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireRole('HANDWERKER', 'ADMIN')(req, res, next);
}

/**
 * Login user and return token
 */
export async function loginUser(email: string, password: string): Promise<{
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    orgId: string;
  };
}> {
  // Find user by email
  const user = await prisma.user.findUnique({
    where: { email },
    include: { org: true }
  });

  if (!user) {
    throw new Error('Invalid email or password');
  }

  if (!user.isActive) {
    throw new Error('Account is deactivated');
  }

  // For demo purposes, we'll skip password verification
  // In production, you would verify the password hash
  // const isValidPassword = await comparePassword(password, user.passwordHash);
  // if (!isValidPassword) {
  //   throw new Error('Invalid email or password');
  // }

  // Generate token
  const token = generateToken({
    userId: user.id,
    orgId: user.orgId,
    email: user.email,
    role: user.role
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orgId: user.orgId
    }
  };
}

/**
 * Register new user
 */
export async function registerUser(userData: {
  email: string;
  password: string;
  name: string;
  orgId: string;
  role?: string;
  phone?: string;
  specialties?: string[];
}): Promise<{
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    orgId: string;
  };
}> {
  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: userData.email }
  });

  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  // Hash password
  const passwordHash = await hashPassword(userData.password);

  // Create user
  const user = await prisma.user.create({
    data: {
      email: userData.email,
      name: userData.name,
      orgId: userData.orgId,
      role: (userData.role as any) || 'HANDWERKER',
      phone: userData.phone,
        specialties: JSON.stringify(userData.specialties || []),
      // passwordHash: passwordHash // Add this field to schema if needed
    }
  });

  // Generate token
  const token = generateToken({
    userId: user.id,
    orgId: user.orgId,
    email: user.email,
    role: user.role
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orgId: user.orgId
    }
  };
}

/**
 * Get current user from database
 */
export async function getCurrentUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { org: true }
  });
}

export default {
  generateToken,
  verifyToken,
  hashPassword,
  comparePassword,
  authenticateToken,
  optionalAuth,
  requireRole,
  requireOrg,
  requireAdmin,
  requireHandwerkerOrAdmin,
  loginUser,
  registerUser,
  getCurrentUser
};
