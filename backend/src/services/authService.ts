import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Config } from '../config';
import { conflict, unauthorized } from '../errors';
import { publicUser, UserRepository } from '../repositories/userRepository';
import { User } from '../types';

export interface AuthResult {
  user: User;
  token: string;
}

interface TokenPayload {
  sub: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly config: Pick<Config, 'jwtSecret' | 'jwtExpiresIn'>,
    private readonly bcryptRounds = 10,
  ) {}

  /** Public sign-up always creates a regular user; admins are provisioned out-of-band (see seed). */
  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    if (this.users.findByEmail(input.email)) {
      throw conflict('EMAIL_TAKEN', 'An account with this email already exists');
    }
    const passwordHash = await bcrypt.hash(input.password, this.bcryptRounds);
    const user = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'user',
    });
    return { user: publicUser(user), token: this.issueToken(user.id) };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const user = this.users.findByEmail(input.email);
    // Same error for unknown email and wrong password so accounts cannot be enumerated.
    const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
    if (!user || !valid) throw unauthorized('Invalid email or password');
    return { user: publicUser(user), token: this.issueToken(user.id) };
  }

  /** Resolves a bearer token to the current user record, or throws 401. */
  authenticate(token: string): User {
    let payload: TokenPayload;
    try {
      payload = jwt.verify(token, this.config.jwtSecret) as TokenPayload;
    } catch {
      throw unauthorized('Invalid or expired token');
    }
    const user = this.users.findById(Number(payload.sub));
    if (!user) throw unauthorized('Invalid or expired token');
    return publicUser(user);
  }

  private issueToken(userId: number): string {
    return jwt.sign({ sub: String(userId) }, this.config.jwtSecret, {
      expiresIn: this.config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}
