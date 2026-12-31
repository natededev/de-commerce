import { supabase } from '../config/database.js';
import { ApiError } from '../utils/api-error.js';
import type { User } from '../types/index.js';

/**
 * User service — authoritative profile reads/writes against public.users
 * (the Supabase-Auth mirror). The frontend may display this data; only the
 * service role may write it.
 */
export class UserService {
  private static readonly COLUMNS = 'id, email, name, role, created_at, updated_at';

  private static mapUser(row: {
    id: string;
    email: string;
    name: string;
    role: User['role'];
    created_at: string | null;
    updated_at: string | null;
  }): User {
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
    };
  }

  static async getCurrentUser(userId: string): Promise<User> {
    const { data, error } = await supabase
      .from('users')
      .select(this.COLUMNS)
      .eq('id', userId)
      .single();

    if (error || !data) {
      if (error && (error.code === 'PGRST116' || error.code === '22P02')) {
        throw new ApiError(404, 'User not found');
      }
      if (!data) throw new ApiError(404, 'User not found');
      throw error;
    }
    return this.mapUser(data);
  }

  static async updateName(userId: string, name: string): Promise<User> {
    const { data, error } = await supabase
      .from('users')
      .update({ name })
      .eq('id', userId)
      .select(this.COLUMNS)
      .single();

    if (error || !data) {
      throw new ApiError(400, 'Failed to update profile');
    }
    return this.mapUser(data);
  }
}