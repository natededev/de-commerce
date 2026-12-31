import { User, LoginCredentials, RegisterCredentials } from '@/types';
import { supabase } from '@/lib/supabaseClient';
import { apiClient } from '@/lib/api';

/** Restore the session from an existing Supabase session, if any. */
export async function validateToken(): Promise<User | null> {
  const session = supabase.auth.getSession ? (await supabase.auth.getSession()).data.session : null;
  if (session && session.user) {
    return {
      id: session.user.id,
      email: session.user.email || '',
      name: session.user.user_metadata?.name || '',
      role: session.user.user_metadata?.role || 'USER',
      createdAt: session.user.created_at,
      updatedAt: session.user.updated_at || session.user.created_at,
    };
  }
  return null;
}

export async function login(credentials: LoginCredentials): Promise<{ user: User; token: string }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: credentials.email,
    password: credentials.password,
  });
  if (error || !data.session || !data.user) {
    throw new Error(error?.message || 'Login failed');
  }
  const user: User = {
    id: data.user.id,
    email: data.user.email || '',
    name: data.user.user_metadata?.name || '',
    role: data.user.user_metadata?.role || 'USER',
    createdAt: data.user.created_at,
    updatedAt: data.user.updated_at || data.user.created_at,
  };
  return { user, token: data.session.access_token };
}

export async function register(credentials: RegisterCredentials): Promise<{ user: User; token: string }> {
  const { data, error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: {
      data: { name: credentials.name, role: 'USER' },
    },
  });
  if (error || !data.user) {
    throw new Error(error?.message || 'Registration failed');
  }
  
  // No session means email confirmation is still pending; an empty token
  // signals that to callers.
  if (!data.session) {
    const user: User = {
      id: data.user.id,
      email: data.user.email || '',
      name: data.user.user_metadata?.name || '',
      role: data.user.user_metadata?.role || 'USER',
      createdAt: data.user.created_at,
      updatedAt: data.user.updated_at || data.user.created_at,
    };
    return { user, token: '' };
  }
  
  const user: User = {
    id: data.user.id,
    email: data.user.email || '',
    name: data.user.user_metadata?.name || '',
    role: data.user.user_metadata?.role || 'USER',
    createdAt: data.user.created_at,
    updatedAt: data.user.updated_at || data.user.created_at,
  };
  return { user, token: data.session.access_token };
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut();
}

/**
 * Fetch the authoritative profile from the backend (public.users mirror).
 */
export async function fetchCurrentUser(): Promise<User> {
  return apiClient.get<User>('/users/me');
}

/**
 * Update the display name via the backend (service-role protected).
 */
export async function updateProfileName(name: string): Promise<User> {
  return apiClient.patch<User>('/users/me', { name });
}
