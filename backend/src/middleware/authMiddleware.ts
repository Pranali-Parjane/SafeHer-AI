import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config';
import { UserRole } from '../models/db';

export interface AuthenticatedUserPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUserPayload;
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Missing Bearer token.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as Partial<AuthenticatedUserPayload>;
    if (!decoded || !decoded.userId || !decoded.role) {
      return res.status(401).json({ message: 'Invalid authentication token payload.' });
    }
    req.user = {
      userId: decoded.userId,
      email: decoded.email || '',
      role: decoded.role
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient role permissions.' });
    }
    next();
  };
}
