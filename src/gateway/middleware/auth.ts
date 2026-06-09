import { Request, Response, NextFunction } from 'express';

const API_KEY_HEADER = 'x-api-key';

export interface AuthResult {
  organizationId: string;
  scopes: string[];
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthResult;
    }
  }
}

export function authMiddleware(apiKey: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    let key = req.headers['x-api-key'] as string;

    if (!key) {
      const authHeader = req.headers['authorization'] as string;
      if (authHeader?.startsWith('Bearer ')) {
        key = authHeader.slice(7);
      }
    }

    if (!key) {
      key = req.query.api_key as string;
    }

    if (!key) {
      res.status(401).json({ error: 'Missing API key — send via x-api-key header, Authorization: Bearer <key>, or ?api_key=<key>' });
      return;
    }

    if (key !== apiKey) {
      res.status(401).json({ error: 'Invalid API key' });
      return;
    }

    req.auth = {
      organizationId: 'gateway', // The gateway validates via the SendCore API
      scopes: ['email:send', 'email:logs', 'domain:*', 'campaign:*', 'audience:*', 'workflow:*'],
    } as AuthResult;

    next();
  };
}
