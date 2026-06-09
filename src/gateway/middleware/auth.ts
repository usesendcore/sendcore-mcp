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
    const key = req.headers[API_KEY_HEADER] as string;

    if (!key) {
      res.status(401).json({ error: 'Missing x-api-key header' });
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
