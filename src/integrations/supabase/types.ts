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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      credit_history: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      deleted_accounts: {
        Row: {
          deleted_at: string
          email: string
          id: string
          original_user_id: string
          reason: string | null
        }
        Insert: {
          deleted_at?: string
          email: string
          id?: string
          original_user_id: string
          reason?: string | null
        }
        Update: {
          deleted_at?: string
          email?: string
          id?: string
          original_user_id?: string
          reason?: string | null
        }
        Relationships: []
      }
      newsletter_subscriptions: {
        Row: {
          active: boolean
          email: string
          id: string
          subscribed_at: string
        }
        Insert: {
          active?: boolean
          email: string
          id?: string
          subscribed_at?: string
        }
        Update: {
          active?: boolean
          email?: string
          id?: string
          subscribed_at?: string
        }
        Relationships: []
      }
      post_analytics: {
        Row: {
          comments: number | null
          created_at: string
          engagement_rate: number | null
          fetched_at: string
          id: string
          likes: number | null
          platform_post_id: string | null
          saves: number | null
          scheduled_post_id: string | null
          shares: number | null
          social_account_id: string
          views: number | null
        }
        Insert: {
          comments?: number | null
          created_at?: string
          engagement_rate?: number | null
          fetched_at?: string
          id?: string
          likes?: number | null
          platform_post_id?: string | null
          saves?: number | null
          scheduled_post_id?: string | null
          shares?: number | null
          social_account_id: string
          views?: number | null
        }
        Update: {
          comments?: number | null
          created_at?: string
          engagement_rate?: number | null
          fetched_at?: string
          id?: string
          likes?: number | null
          platform_post_id?: string | null
          saves?: number | null
          scheduled_post_id?: string | null
          shares?: number | null
          social_account_id?: string
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "post_analytics_scheduled_post_id_fkey"
            columns: ["scheduled_post_id"]
            isOneToOne: false
            referencedRelation: "scheduled_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_analytics_social_account_id_fkey"
            columns: ["social_account_id"]
            isOneToOne: false
            referencedRelation: "social_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      processed_videos: {
        Row: {
          aspect_ratio: string | null
          audio_suggestions: Json | null
          bulk_session_id: string | null
          created_at: string
          description: string | null
          duration: string | null
          editor_edits: Json | null
          hashtags: string[] | null
          id: string
          niche: string | null
          original_video_path: string | null
          platform: string | null
          processed_video_path: string | null
          processed_video_url: string | null
          srt_subtitles: string | null
          status: string
          title: string
          transcription_text: string | null
          trim_end: string | null
          trim_start: string | null
          updated_at: string
          user_email: string | null
          user_id: string
        }
        Insert: {
          aspect_ratio?: string | null
          audio_suggestions?: Json | null
          bulk_session_id?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          editor_edits?: Json | null
          hashtags?: string[] | null
          id?: string
          niche?: string | null
          original_video_path?: string | null
          platform?: string | null
          processed_video_path?: string | null
          processed_video_url?: string | null
          srt_subtitles?: string | null
          status?: string
          title: string
          transcription_text?: string | null
          trim_end?: string | null
          trim_start?: string | null
          updated_at?: string
          user_email?: string | null
          user_id: string
        }
        Update: {
          aspect_ratio?: string | null
          audio_suggestions?: Json | null
          bulk_session_id?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          editor_edits?: Json | null
          hashtags?: string[] | null
          id?: string
          niche?: string | null
          original_video_path?: string | null
          platform?: string | null
          processed_video_path?: string | null
          processed_video_url?: string | null
          srt_subtitles?: string | null
          status?: string
          title?: string
          transcription_text?: string | null
          trim_end?: string | null
          trim_start?: string | null
          updated_at?: string
          user_email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          credits: number
          display_name: string | null
          id: string
          last_credits_claimed_at: string | null
          marketing_emails_enabled: boolean | null
          onboarding_completed: boolean | null
          unsubscribed_at: string | null
          updated_at: string
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          credits?: number
          display_name?: string | null
          id: string
          last_credits_claimed_at?: string | null
          marketing_emails_enabled?: boolean | null
          onboarding_completed?: boolean | null
          unsubscribed_at?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          credits?: number
          display_name?: string | null
          id?: string
          last_credits_claimed_at?: string | null
          marketing_emails_enabled?: boolean | null
          onboarding_completed?: boolean | null
          unsubscribed_at?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "video_uploads_with_emails"
            referencedColumns: ["user_id"]
          },
        ]
      }
      referral_sources: {
        Row: {
          created_at: string
          id: string
          sources: string[]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          sources: string[]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sources?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_sources_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "video_uploads_with_emails"
            referencedColumns: ["user_id"]
          },
        ]
      }
      scheduled_posts: {
        Row: {
          caption: string | null
          created_at: string
          error_message: string | null
          hashtags: string[] | null
          id: string
          platform_post_id: string | null
          posted_at: string | null
          scheduled_at: string
          social_account_id: string
          status: string
          updated_at: string
          user_id: string
          video_path: string | null
          video_url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          error_message?: string | null
          hashtags?: string[] | null
          id?: string
          platform_post_id?: string | null
          posted_at?: string | null
          scheduled_at: string
          social_account_id: string
          status?: string
          updated_at?: string
          user_id: string
          video_path?: string | null
          video_url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          error_message?: string | null
          hashtags?: string[] | null
          id?: string
          platform_post_id?: string | null
          posted_at?: string | null
          scheduled_at?: string
          social_account_id?: string
          status?: string
          updated_at?: string
          user_id?: string
          video_path?: string | null
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_posts_social_account_id_fkey"
            columns: ["social_account_id"]
            isOneToOne: false
            referencedRelation: "social_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      scripts: {
        Row: {
          created_at: string
          id: string
          niche: string | null
          script_text: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          niche?: string | null
          script_text: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          niche?: string | null
          script_text?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scripts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "video_uploads_with_emails"
            referencedColumns: ["user_id"]
          },
        ]
      }
      social_accounts: {
        Row: {
          access_token: string | null
          account_id: string
          account_name: string
          created_at: string
          followers_count: number
          following_count: number
          id: string
          is_connected: boolean | null
          platform: string
          profile_picture_url: string | null
          refresh_token: string | null
          token_expires_at: string | null
          total_likes: number
          total_posts: number
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token?: string | null
          account_id: string
          account_name: string
          created_at?: string
          followers_count?: number
          following_count?: number
          id?: string
          is_connected?: boolean | null
          platform: string
          profile_picture_url?: string | null
          refresh_token?: string | null
          token_expires_at?: string | null
          total_likes?: number
          total_posts?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string | null
          account_id?: string
          account_name?: string
          created_at?: string
          followers_count?: number
          following_count?: number
          id?: string
          is_connected?: boolean | null
          platform?: string
          profile_picture_url?: string | null
          refresh_token?: string | null
          token_expires_at?: string | null
          total_likes?: number
          total_posts?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_data: {
        Row: {
          created_at: string
          id: string
          product_id: string | null
          subscribed: boolean
          subscription_end: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id?: string | null
          subscribed?: boolean
          subscription_end?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string | null
          subscribed?: boolean
          subscription_end?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_data_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "video_uploads_with_emails"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_feedback: {
        Row: {
          created_at: string
          feedback_text: string | null
          id: string
          is_published: boolean
          rating: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback_text?: string | null
          id?: string
          is_published?: boolean
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback_text?: string | null
          id?: string
          is_published?: boolean
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_logins: {
        Row: {
          id: string
          logged_in_at: string
          user_id: string
        }
        Insert: {
          id?: string
          logged_in_at?: string
          user_id: string
        }
        Update: {
          id?: string
          logged_in_at?: string
          user_id?: string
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
          role: Database["public"]["Enums"]["app_role"]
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
      videos: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user_id: string | null
          video_url: string
          voiceover_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string | null
          video_url: string
          voiceover_id: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string | null
          video_url?: string
          voiceover_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "video_uploads_with_emails"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "videos_voiceover_id_fkey"
            columns: ["voiceover_id"]
            isOneToOne: false
            referencedRelation: "voiceovers"
            referencedColumns: ["id"]
          },
        ]
      }
      voiceovers: {
        Row: {
          audio_url: string
          created_at: string
          id: string
          script_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          audio_url: string
          created_at?: string
          id?: string
          script_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          audio_url?: string
          created_at?: string
          id?: string
          script_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "voiceovers_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voiceovers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "video_uploads_with_emails"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      video_uploads_with_emails: {
        Row: {
          bucket_id: string | null
          email: string | null
          file_id: string | null
          file_name: string | null
          uploaded_at: string | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_credits:
        | { Args: { amount: number; user_id: string }; Returns: undefined }
        | {
            Args: { amount: number; description?: string; user_id: string }
            Returns: undefined
          }
      add_subscription_credits: {
        Args: { plan_credits: number; user_id: string }
        Returns: undefined
      }
      can_receive_monthly_credits: {
        Args: { user_id: string }
        Returns: boolean
      }
      claim_monthly_credits: { Args: { user_id: string }; Returns: boolean }
      deduct_credits:
        | { Args: { amount: number; user_id: string }; Returns: boolean }
        | {
            Args: { amount: number; description?: string; user_id: string }
            Returns: boolean
          }
      get_referral_sources_with_emails: {
        Args: never
        Returns: {
          created_at: string
          email: string
          id: string
          sources: string[]
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      process_subscription_update:
        | {
            Args: {
              p_credits_to_add: number
              p_product_id: string
              p_subscribed: boolean
              p_subscription_end: string
              p_user_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_credits_to_add: number
              p_from_enterprise?: boolean
              p_is_downgrade?: boolean
              p_new_credit_limit?: number
              p_product_id: string
              p_subscribed: boolean
              p_subscription_end: string
              p_user_id: string
            }
            Returns: Json
          }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
