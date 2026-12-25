import { Injectable, computed, signal } from '@angular/core';
import { AuthResponse, SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { UserProfile } from '../models/user-profile.model';

const DEFAULT_ROLE = 'user';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient = createClient(environment.supabaseUrl, environment.supabaseKey);

  readonly userRole = signal(DEFAULT_ROLE);
  readonly isAdmin = computed(() => this.userRole() === 'admin');
  readonly userEmail = signal('');
  readonly userProfile = signal<UserProfile | null>(null);

  private loadedUserId: string | null = null;

  /** Role of the signed-in user, read from the database once per user. */
  async ensureUserRole(): Promise<string> {
    const { data } = await this.client.auth.getSession();
    const userId = data.session?.user.id;
    if (userId && userId === this.loadedUserId) return this.userRole();
    return this.loadUserRole();
  }

  async loadUserRole(): Promise<string> {
    const { data } = await this.client.auth.getUser();
    const user = data.user;
    if (!user) {
      this.resetUser();
      return DEFAULT_ROLE;
    }

    const { data: profile, error } = await this.client
      .from('users')
      .select('*')
      .eq('id', user.id)
      .maybeSingle<UserProfile>();
    if (error) console.error('SupabaseService.loadUserRole:', error);

    this.userEmail.set(user.email ?? '');
    this.userRole.set(profile?.role ?? DEFAULT_ROLE);
    this.userProfile.set({
      ...profile,
      id: user.id,
      first_name: profile?.first_name ?? '',
      last_name: profile?.last_name ?? '',
      email: profile?.email ?? user.email ?? '',
      role: this.userRole(),
    });
    this.loadedUserId = error ? null : user.id;
    return this.userRole();
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) {
      console.error('SupabaseService.signOut:', error);
      await this.client.auth.signOut({ scope: 'local' });
    }
    this.resetUser();
  }

  /** Uses a second client so that signing the new user up does not replace the admin's session. */
  async createAuthUser(email: string, password: string): Promise<AuthResponse> {
    const client = createClient(environment.supabaseUrl, environment.supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false, storageKey: 'create-user' },
    });
    return client.auth.signUp({ email, password });
  }

  private resetUser(): void {
    this.loadedUserId = null;
    this.userRole.set(DEFAULT_ROLE);
    this.userEmail.set('');
    this.userProfile.set(null);
  }
}
