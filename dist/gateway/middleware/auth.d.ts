import { Request, Response, NextFunction } from 'express';
export interface AuthResult {
    apiKey: string;
}
declare global {
    namespace Express {
        interface Request {
            auth?: AuthResult;
        }
    }
}
export declare function authMiddleware(apiUrl: string): (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=auth.d.ts.map