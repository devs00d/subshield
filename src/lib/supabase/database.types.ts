export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      certificates: {
        Row: {
          created_at: string
          extracted_json: Json | null
          extraction_error: string | null
          file_name: string | null
          file_path: string
          file_size_bytes: number | null
          id: string
          mime_type: string | null
          org_id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: Database["public"]["Enums"]["certificate_source"]
          status: Database["public"]["Enums"]["certificate_status"]
          subcontractor_id: string
          upload_request_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extracted_json?: Json | null
          extraction_error?: string | null
          file_name?: string | null
          file_path: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          org_id: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source: Database["public"]["Enums"]["certificate_source"]
          status?: Database["public"]["Enums"]["certificate_status"]
          subcontractor_id: string
          upload_request_id?: string | null
        }
        Update: {
          created_at?: string
          extracted_json?: Json | null
          extraction_error?: string | null
          file_name?: string | null
          file_path?: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          org_id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: Database["public"]["Enums"]["certificate_source"]
          status?: Database["public"]["Enums"]["certificate_status"]
          subcontractor_id?: string
          upload_request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificates_subcontractor_id_org_id_fkey"
            columns: ["subcontractor_id", "org_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "certificates_upload_request_id_fkey"
            columns: ["upload_request_id"]
            isOneToOne: false
            referencedRelation: "upload_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          org_id: string
          policy_id: string | null
          provider_message_id: string | null
          recipient_email: string
          sent_at: string
          subcontractor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          org_id: string
          policy_id?: string | null
          provider_message_id?: string | null
          recipient_email: string
          sent_at?: string
          subcontractor_id: string
        }
        Update: {
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          org_id?: string
          policy_id?: string | null
          provider_message_id?: string | null
          recipient_email?: string
          sent_at?: string
          subcontractor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "current_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_subcontractor_id_org_id_fkey"
            columns: ["subcontractor_id", "org_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      org_members: {
        Row: {
          created_at: string
          org_id: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          org_id: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          org_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          reply_to_email: string | null
          stripe_customer_id: string | null
          stripe_subscription_status: string | null
          trial_ends_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          reply_to_email?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_status?: string | null
          trial_ends_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          reply_to_email?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_status?: string | null
          trial_ends_at?: string
        }
        Relationships: []
      }
      policies: {
        Row: {
          additional_insured: boolean | null
          aggregate: number | null
          certificate_id: string
          coverage_type: Database["public"]["Enums"]["coverage_type"]
          created_at: string
          each_occurrence: number | null
          effective_date: string | null
          expiration_date: string
          id: string
          insurer_name: string | null
          org_id: string
          policy_number: string | null
          subcontractor_id: string
          waiver_of_subrogation: boolean | null
        }
        ComputedFields: never
        Insert: {
          additional_insured?: boolean | null
          aggregate?: number | null
          certificate_id: string
          coverage_type: Database["public"]["Enums"]["coverage_type"]
          created_at?: string
          each_occurrence?: number | null
          effective_date?: string | null
          expiration_date: string
          id?: string
          insurer_name?: string | null
          org_id: string
          policy_number?: string | null
          subcontractor_id: string
          waiver_of_subrogation?: boolean | null
        }
        Update: {
          additional_insured?: boolean | null
          aggregate?: number | null
          certificate_id?: string
          coverage_type?: Database["public"]["Enums"]["coverage_type"]
          created_at?: string
          each_occurrence?: number | null
          effective_date?: string | null
          expiration_date?: string
          id?: string
          insurer_name?: string | null
          org_id?: string
          policy_number?: string | null
          subcontractor_id?: string
          waiver_of_subrogation?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "policies_certificate_id_fkey"
            columns: ["certificate_id"]
            isOneToOne: false
            referencedRelation: "certificates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_subcontractor_id_org_id_fkey"
            columns: ["subcontractor_id", "org_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      requirement_templates: {
        Row: {
          additional_insured_required: boolean
          auto_combined_single_min: number | null
          created_at: string
          gl_aggregate_min: number | null
          gl_each_occurrence_min: number | null
          id: string
          is_default: boolean
          name: string
          org_id: string
          umbrella_each_occurrence_min: number | null
          waiver_of_subrogation_required: boolean
          workers_comp_required: boolean
        }
        ComputedFields: never
        Insert: {
          additional_insured_required?: boolean
          auto_combined_single_min?: number | null
          created_at?: string
          gl_aggregate_min?: number | null
          gl_each_occurrence_min?: number | null
          id?: string
          is_default?: boolean
          name: string
          org_id: string
          umbrella_each_occurrence_min?: number | null
          waiver_of_subrogation_required?: boolean
          workers_comp_required?: boolean
        }
        Update: {
          additional_insured_required?: boolean
          auto_combined_single_min?: number | null
          created_at?: string
          gl_aggregate_min?: number | null
          gl_each_occurrence_min?: number | null
          id?: string
          is_default?: boolean
          name?: string
          org_id?: string
          umbrella_each_occurrence_min?: number | null
          waiver_of_subrogation_required?: boolean
          workers_comp_required?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "requirement_templates_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subcontractors: {
        Row: {
          archived_at: string | null
          company_name: string
          contact_email: string
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          id: string
          notes: string | null
          org_id: string
          requirement_template_id: string | null
          trade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          company_name: string
          contact_email: string
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          org_id: string
          requirement_template_id?: string | null
          trade?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          company_name?: string
          contact_email?: string
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          org_id?: string
          requirement_template_id?: string | null
          trade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subcontractors_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subcontractors_requirement_template_id_fkey"
            columns: ["requirement_template_id"]
            isOneToOne: false
            referencedRelation: "requirement_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      upload_requests: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          org_id: string
          revoked_at: string | null
          subcontractor_id: string
          token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          org_id: string
          revoked_at?: string | null
          subcontractor_id: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          org_id?: string
          revoked_at?: string | null
          subcontractor_id?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "upload_requests_subcontractor_id_org_id_fkey"
            columns: ["subcontractor_id", "org_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
    }
    Views: {
      current_policies: {
        Row: {
          additional_insured: boolean | null
          aggregate: number | null
          certificate_id: string | null
          coverage_type: Database["public"]["Enums"]["coverage_type"] | null
          created_at: string | null
          each_occurrence: number | null
          effective_date: string | null
          expiration_date: string | null
          id: string | null
          insurer_name: string | null
          org_id: string | null
          policy_number: string | null
          subcontractor_id: string | null
          waiver_of_subrogation: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "policies_certificate_id_fkey"
            columns: ["certificate_id"]
            isOneToOne: false
            referencedRelation: "certificates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_subcontractor_id_org_id_fkey"
            columns: ["subcontractor_id", "org_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
    }
    Functions: {
      approve_certificate: {
        Args: { _certificate_id: string; _policies: Json }
        Returns: undefined
      }
      create_organization: { Args: { _name: string }; Returns: string }
      is_org_member: { Args: { _org: string }; Returns: boolean }
      set_default_template: {
        Args: { _template_id: string }
        Returns: undefined
      }
    }
    Enums: {
      certificate_source: "portal" | "manual"
      certificate_status:
        "processing" | "pending_review" | "approved" | "rejected"
      coverage_type:
        | "general_liability"
        | "auto_liability"
        | "umbrella"
        | "workers_comp"
        | "professional"
        | "other"
      member_role: "owner" | "admin" | "member"
      notification_kind:
        | "upload_request"
        | "expiring_30"
        | "expiring_7"
        | "expired"
        | "certificate_received"
        | "certificate_rejected"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      certificate_source: ["portal", "manual"],
      certificate_status: [
        "processing",
        "pending_review",
        "approved",
        "rejected",
      ],
      coverage_type: [
        "general_liability",
        "auto_liability",
        "umbrella",
        "workers_comp",
        "professional",
        "other",
      ],
      member_role: ["owner", "admin", "member"],
      notification_kind: [
        "upload_request",
        "expiring_30",
        "expiring_7",
        "expired",
        "certificate_received",
        "certificate_rejected",
      ],
    },
  },
} as const
