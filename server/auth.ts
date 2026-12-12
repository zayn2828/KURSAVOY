import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

if (!AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Auth storage path must remain inside data directory');
}

interface StoredAdminCredential {
  username: string;
  salt: string;
  hash: string;
  createdAt: string;
}

interface AdminSession {
  token: string;
  username: string;
  createdAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

export class LocalAdminAuthService {
  private sessions = new Map<string, AdminSession>();
  private credential: StoredAdminCredential | null = null;

  constructor() {
    this.loadCredential();
  }

  private loadCredential(): void {
    try {
      if (fs.existsSync(AUTH_FILE)) {
        const raw = fs.readFileSync(AUTH_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
        if (parsed.username && parsed.salt && parsed.hash) {
          this.credential = parsed as StoredAdminCredential;
        }
      }
    } catch {
      this.credential = null;
    }
  }

  private saveCredential(cred: StoredAdminCredential): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(AUTH_FILE, JSON.stringify(cred, null, 2), { mode: 0o600 });
    this.credential = cred;
  }

  private getEnvPasscode(): string | null {
    const val = process.env.ADMIN_PASSCODE?.trim();
    return val && val.length > 0 ? val : null;
  }

  public isSetupRequired(): boolean {
    if (this.getEnvPasscode()) return false;
    return this.credential === null;
  }

  public getConfiguredUsername(): string {
    return this.credential?.username || 'admin';
  }

  private hashPassword(password: string, salt: string): string {
    return crypto.scryptSync(password, salt, 64).toString('hex');
  }

  private safeEqualStrings(a: string, b: string): boolean {
    const hashA = crypto.createHash('sha256').update(a).digest();
    const hashB = crypto.createHash('sha256').update(b).digest();
    return crypto.timingSafeEqual(hashA, hashB);
  }

  public setupFirstAdmin(username: string, password: string): AdminSession {
    if (!this.isSetupRequired()) {
      throw new Error('Local admin credentials are already configured.');
    }
    const cleanUser = username.trim() || 'admin';
    if (cleanUser.length < 3 || cleanUser.length > 32) {
      throw new Error('Username must be between 3 and 32 characters.');
    }
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = this.hashPassword(password, salt);
    this.saveCredential({
      username: cleanUser,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });

    return this.issueSession(cleanUser);
  }

  public login(username: string, password: string): AdminSession | null {
    const cleanUser = username.trim();
    const envPasscode = this.getEnvPasscode();

    if (envPasscode) {
      if (this.safeEqualStrings(password, envPasscode)) {
        return this.issueSession(cleanUser || 'admin');
      }
      return null;
    }

    if (!this.credential) {
      return null;
    }

    const userMatch = this.safeEqualStrings(cleanUser.toLowerCase(), this.credential.username.toLowerCase());
    const computedHash = this.hashPassword(password, this.credential.salt);
    const passMatch = this.safeEqualStrings(computedHash, this.credential.hash);

    if (userMatch && passMatch) {
      return this.issueSession(this.credential.username);
    }
    return null;
  }

  private issueSession(username: string): AdminSession {
    const token = crypto.randomBytes(32).toString('hex');
    const session: AdminSession = {
      token,
      username,
      createdAt: Date.now(),
    };
    this.sessions.set(token, session);
    return session;
  }

  public verifyToken(token: string | undefined): AdminSession | null {
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() - session.createdAt > SESSION_TTL_MS) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  public revokeToken(token: string | undefined): void {
    if (token) {
      this.sessions.delete(token);
    }
  }
}

export function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
}

export function requireLoopback(req: Request, res: Response, next: NextFunction): void {
  if (process.env.ALLOW_DOCKER_BRIDGE_ADMIN === 'true') {
    next();
    return;
  }
  const addr = req.socket.remoteAddress || '';
  const isLoopback =
    addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';

  if (!isLoopback) {
    res.status(403).json({
      error: 'Access denied. The Titanz Ambalaj Admin Panel is restricted to localhost only.',
    });
    return;
  }
  next();
}
