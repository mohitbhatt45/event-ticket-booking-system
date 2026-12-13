import { Db } from '../db';
import { Role, User, UserWithHash } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

const toUser = (row: UserRow): UserWithHash => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  passwordHash: row.password_hash,
});

export const publicUser = ({ id, name, email, role }: User): User => ({ id, name, email, role });

export class UserRepository {
  constructor(private readonly db: Db) {}

  create(input: { name: string; email: string; passwordHash: string; role: Role }): UserWithHash {
    const result = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(input.name, input.email, input.passwordHash, input.role);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): UserWithHash | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row && toUser(row);
  }

  findByEmail(email: string): UserWithHash | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | UserRow
      | undefined;
    return row && toUser(row);
  }
}
