import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export type UserRole = 'OWNER' | 'STAFF' | 'MEMBER';

export interface AuthUser {
  user_id: string;
  phone_e164: string;
  role: UserRole;
  member_id?: string;
  gym_id?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      requestId?: string;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    if (env.MOCK_MODE) {
      req.user = {
        user_id: 'USR_OWNER_1',
        phone_e164: '+919000000001',
        role: 'OWNER',
      };
      next();
      return;
    }
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}
