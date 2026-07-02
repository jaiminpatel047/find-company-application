import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {

  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );
  }

  get client(): SupabaseClient {
    return this.supabase;
  }

  // ================= AUTH =================

  async login(email: string, password: string) {
    return await this.supabase.auth.signInWithPassword({email,password});
  }

  async register(email: string, password: string) {
    return await this.supabase.auth.signUp({email, password});
  }

  async logout() {
    return await this.supabase.auth.signOut();
  }

  async getUser() {
    return await this.supabase.auth.getUser();
  }

  // Admin user creation using a secondary client so it doesn't overwrite the admin's session
  async adminCreateAuthUser(email: string, password: string): Promise<{ data: any, error: any }> {
    const adminAuthClient = createClient(
      environment.supabaseUrl,
      environment.supabaseKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );
    return await adminAuthClient.auth.signUp({ email, password });
  }

  // ================= COMPANIES =================

  async getCompanies() {
    return await this.supabase.from('companies').select('*').order('created_at', { ascending: false });
  }

  async addCompany(company: any) {
    return await this.supabase.from('companies').insert([company]);
  }

  async updateCompany(id: string, company: any) {
    return await this.supabase.from('companies').update(company).eq('id', id);
  }

  async deleteCompany(id: string) {
    return await this.supabase.from('companies').delete().eq('id', id);
  }

  // ================= LOCATIONS =================

  async getLocations() {
    return await this.supabase.from('locations').select('*').order('name');
  }

  async addLocation(location: any) {
    return await this.supabase.from('locations').insert([location]);
  }

  async updateLocation(id: string, location: any) {
    return await this.supabase.from('locations').update(location).eq('id', id);
  }

  async deleteLocation(id: string) {
    return await this.supabase.from('locations').delete().eq('id', id);
  }

  // ================= TECHNOLOGIES =================

  async getTechnologies() {
    return await this.supabase.from('technologies').select('*').order('name');
  }

  async addTechnology(technology: any) {
    return await this.supabase.from('technologies').insert([technology]);
  }

  async updateTechnology(id: string, technology: any) {
    return await this.supabase.from('technologies').update(technology).eq('id', id);
  }

  async deleteTechnology(id: string) {
    return await this.supabase.from('technologies').delete().eq('id', id);
  }
}