import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

export { supabase };

export type AppRole = 'admin' | 'manager' | 'rep';
export type LeadStatus = 'new' | 'contacted' | 'inspecting' | 'estimate_sent' | 'contracted' | 'lost';
export type JobStatus = 'inspection' | 'measuring' | 'estimating' | 'estimate_sent' | 'signing' | 'deposit_pending' | 'complete' | 'cancelled';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  city: string | null;
  state: string | null;
  zip: string | null;
  status: LeadStatus;
  notes: string | null;
  assigned_rep_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  lead_id: string;
  status: JobStatus;
  assigned_rep_id: string | null;
  measurement_type: string | null;
  total_squares: number | null;
  pitch: string | null;
  roof_planes: number | null;
  measurement_confidence: number | null;
  measurement_data: Record<string, unknown> | null;
  measurement_verified: boolean;
  measurement_override_reason: string | null;
  estimate_template: string | null;
  estimate_data: Record<string, unknown> | null;
  job_cost: number | null;
  margin_percent: number | null;
  gross_profit: number | null;
  final_price: number | null;
  estimate_locked: boolean;
  estimate_locked_at: string | null;
  estimate_locked_by: string | null;
  estimate_sent_via: string | null;
  estimate_sent_at: string | null;
  estimate_viewed_at: string | null;
  estimate_pdf_url: string | null;
  contract_signed: boolean;
  contract_signed_at: string | null;
  contract_pdf_url: string | null;
  signature_url: string | null;
  deposit_percent: number;
  deposit_amount: number | null;
  deposit_collected: boolean;
  deposit_collected_at: string | null;
  quickbooks_invoice_id: string | null;
  quickbooks_payment_id: string | null;
  handed_off: boolean;
  handed_off_at: string | null;
  created_at: string;
  updated_at: string;
  lead?: Lead;
}

export interface JobPhoto {
  id: string;
  job_id: string;
  category: string;
  storage_path: string;
  public_url: string | null;
  captured_at: string;
  captured_by: string | null;
}

export interface EstimateTemplate {
  id: string;
  name: string;
  display_name: string;
  description: string | null;
  base_materials: Record<string, unknown>;
  labor_baseline: Record<string, unknown>;
  waste_percent: number;
  upgrades: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AppSetting {
  id: string;
  key: string;
  value: Record<string, unknown>;
  updated_at: string;
  updated_by: string | null;
}

// Auth helpers
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });
  return { data, error };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getCurrentUser(): Promise<{ user: User | null; session: Session | null }> {
  const { data: { session } } = await supabase.auth.getSession();
  return { user: session?.user ?? null, session };
}

export async function getUserRole(userId: string): Promise<AppRole | null> {
  const { data, error } = await supabase.rpc('get_user_role', { _user_id: userId });
  if (error) {
    console.error('Error fetching user role:', error);
    return null;
  }
  return data as AppRole;
}
