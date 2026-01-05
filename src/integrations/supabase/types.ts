export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      estimate_templates: {
        Row: {
          base_materials: Json | null
          created_at: string
          description: string | null
          display_name: string
          id: string
          is_active: boolean | null
          labor_baseline: Json | null
          name: string
          updated_at: string
          upgrades: Json | null
          waste_percent: number | null
        }
        Insert: {
          base_materials?: Json | null
          created_at?: string
          description?: string | null
          display_name: string
          id?: string
          is_active?: boolean | null
          labor_baseline?: Json | null
          name: string
          updated_at?: string
          upgrades?: Json | null
          waste_percent?: number | null
        }
        Update: {
          base_materials?: Json | null
          created_at?: string
          description?: string | null
          display_name?: string
          id?: string
          is_active?: boolean | null
          labor_baseline?: Json | null
          name?: string
          updated_at?: string
          upgrades?: Json | null
          waste_percent?: number | null
        }
        Relationships: []
      }
      job_photos: {
        Row: {
          captured_at: string
          captured_by: string | null
          category: string
          id: string
          job_id: string
          public_url: string | null
          storage_path: string
        }
        Insert: {
          captured_at?: string
          captured_by?: string | null
          category: string
          id?: string
          job_id: string
          public_url?: string | null
          storage_path: string
        }
        Update: {
          captured_at?: string
          captured_by?: string | null
          category?: string
          id?: string
          job_id?: string
          public_url?: string | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_photos_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          assigned_rep_id: string | null
          contract_pdf_url: string | null
          contract_signed: boolean | null
          contract_signed_at: string | null
          created_at: string
          deposit_amount: number | null
          deposit_collected: boolean | null
          deposit_collected_at: string | null
          deposit_percent: number | null
          estimate_data: Json | null
          estimate_locked: boolean | null
          estimate_locked_at: string | null
          estimate_locked_by: string | null
          estimate_pdf_url: string | null
          estimate_sent_at: string | null
          estimate_sent_via: string | null
          estimate_template: string | null
          estimate_viewed_at: string | null
          final_price: number | null
          gross_profit: number | null
          handed_off: boolean | null
          handed_off_at: string | null
          id: string
          job_cost: number | null
          lead_id: string
          margin_percent: number | null
          measurement_confidence: number | null
          measurement_data: Json | null
          measurement_override_reason: string | null
          measurement_type: string | null
          measurement_verified: boolean | null
          pitch: string | null
          quickbooks_invoice_id: string | null
          quickbooks_payment_id: string | null
          roof_planes: number | null
          signature_url: string | null
          status: Database["public"]["Enums"]["job_status"]
          total_squares: number | null
          updated_at: string
        }
        Insert: {
          assigned_rep_id?: string | null
          contract_pdf_url?: string | null
          contract_signed?: boolean | null
          contract_signed_at?: string | null
          created_at?: string
          deposit_amount?: number | null
          deposit_collected?: boolean | null
          deposit_collected_at?: string | null
          deposit_percent?: number | null
          estimate_data?: Json | null
          estimate_locked?: boolean | null
          estimate_locked_at?: string | null
          estimate_locked_by?: string | null
          estimate_pdf_url?: string | null
          estimate_sent_at?: string | null
          estimate_sent_via?: string | null
          estimate_template?: string | null
          estimate_viewed_at?: string | null
          final_price?: number | null
          gross_profit?: number | null
          handed_off?: boolean | null
          handed_off_at?: string | null
          id?: string
          job_cost?: number | null
          lead_id: string
          margin_percent?: number | null
          measurement_confidence?: number | null
          measurement_data?: Json | null
          measurement_override_reason?: string | null
          measurement_type?: string | null
          measurement_verified?: boolean | null
          pitch?: string | null
          quickbooks_invoice_id?: string | null
          quickbooks_payment_id?: string | null
          roof_planes?: number | null
          signature_url?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          total_squares?: number | null
          updated_at?: string
        }
        Update: {
          assigned_rep_id?: string | null
          contract_pdf_url?: string | null
          contract_signed?: boolean | null
          contract_signed_at?: string | null
          created_at?: string
          deposit_amount?: number | null
          deposit_collected?: boolean | null
          deposit_collected_at?: string | null
          deposit_percent?: number | null
          estimate_data?: Json | null
          estimate_locked?: boolean | null
          estimate_locked_at?: string | null
          estimate_locked_by?: string | null
          estimate_pdf_url?: string | null
          estimate_sent_at?: string | null
          estimate_sent_via?: string | null
          estimate_template?: string | null
          estimate_viewed_at?: string | null
          final_price?: number | null
          gross_profit?: number | null
          handed_off?: boolean | null
          handed_off_at?: string | null
          id?: string
          job_cost?: number | null
          lead_id?: string
          margin_percent?: number | null
          measurement_confidence?: number | null
          measurement_data?: Json | null
          measurement_override_reason?: string | null
          measurement_type?: string | null
          measurement_verified?: boolean | null
          pitch?: string | null
          quickbooks_invoice_id?: string | null
          quickbooks_payment_id?: string | null
          roof_planes?: number | null
          signature_url?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          total_squares?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          address: string
          assigned_rep_id: string | null
          city: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          state: string | null
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
          zip: string | null
        }
        Insert: {
          address: string
          assigned_rep_id?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
          state?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          zip?: string | null
        }
        Update: {
          address?: string
          assigned_rep_id?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          state?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          zip?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "rep"
      job_status:
        | "inspection"
        | "measuring"
        | "estimating"
        | "estimate_sent"
        | "signing"
        | "deposit_pending"
        | "complete"
        | "cancelled"
      lead_status:
        | "new"
        | "contacted"
        | "inspecting"
        | "estimate_sent"
        | "contracted"
        | "lost"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "manager", "rep"],
      job_status: [
        "inspection",
        "measuring",
        "estimating",
        "estimate_sent",
        "signing",
        "deposit_pending",
        "complete",
        "cancelled",
      ],
      lead_status: [
        "new",
        "contacted",
        "inspecting",
        "estimate_sent",
        "contracted",
        "lost",
      ],
    },
  },
} as const
