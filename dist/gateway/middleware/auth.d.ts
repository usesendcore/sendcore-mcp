import { Request, Response, NextFunction } from 'express';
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
export declare function authMiddleware(apiKey: string): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map