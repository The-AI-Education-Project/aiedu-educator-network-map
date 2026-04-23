export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          name: string
          role: 'admin' | 'user'
          avatar_url: string | null
          lat: number | null
          lng: number | null
          location_name: string | null
          cohort: string | null
          region: string | null
          account_owner: string | null
          type_of_work: string | null
          organization: string | null
          title: string | null
          bio: string | null
          linkedin: string | null
          public_fields: string[] | null
          cohort_fields: string[] | null
          is_onboarded: boolean | null
          updated_at: string | null
        }
        Insert: {
          id: string
          email: string
          name: string
          role?: 'admin' | 'user'
          avatar_url?: string | null
          lat?: number | null
          lng?: number | null
          location_name?: string | null
          cohort?: string | null
          region?: string | null
          account_owner?: string | null
          type_of_work?: string | null
          organization?: string | null
          title?: string | null
          bio?: string | null
          linkedin?: string | null
          public_fields?: string[] | null
          cohort_fields?: string[] | null
          is_onboarded?: boolean | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          email?: string
          name?: string
          role?: 'admin' | 'user'
          avatar_url?: string | null
          lat?: number | null
          lng?: number | null
          location_name?: string | null
          cohort?: string | null
          region?: string | null
          account_owner?: string | null
          type_of_work?: string | null
          organization?: string | null
          title?: string | null
          bio?: string | null
          linkedin?: string | null
          public_fields?: string[] | null
          cohort_fields?: string[] | null
          is_onboarded?: boolean | null
          updated_at?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
