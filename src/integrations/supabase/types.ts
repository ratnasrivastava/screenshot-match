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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      interview_answer_history: {
        Row: {
          answer: string
          created_at: string
          id: string
          input_type: string
          mode: string
          question: string
          question_id: string
          question_index: number
          session_id: string
          star_scores: Json
          transcript: string
          user_id: string
        }
        Insert: {
          answer: string
          created_at?: string
          id?: string
          input_type?: string
          mode: string
          question: string
          question_id: string
          question_index: number
          session_id: string
          star_scores?: Json
          transcript?: string
          user_id?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          input_type?: string
          mode?: string
          question?: string
          question_id?: string
          question_index?: number
          session_id?: string
          star_scores?: Json
          transcript?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_answer_history_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "interview_answers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_answer_history_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_answers: {
        Row: {
          answer: string
          answered_at: string | null
          created_at: string
          id: string
          input_type: string
          mode: string
          question: string
          question_index: number
          resume_evidence: string
          session_id: string
          source_requirement: string
          star_scores: Json
          transcript: string
          user_id: string
        }
        Insert: {
          answer?: string
          answered_at?: string | null
          created_at?: string
          id?: string
          input_type?: string
          mode: string
          question: string
          question_index: number
          resume_evidence?: string
          session_id: string
          source_requirement?: string
          star_scores?: Json
          transcript?: string
          user_id?: string
        }
        Update: {
          answer?: string
          answered_at?: string | null
          created_at?: string
          id?: string
          input_type?: string
          mode?: string
          question?: string
          question_index?: number
          resume_evidence?: string
          session_id?: string
          source_requirement?: string
          star_scores?: Json
          transcript?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_answers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          company: string | null
          created_at: string
          gap_analysis: Json
          gap_responses: Json
          id: string
          interview_generation: Json
          job_document: Json
          job_text: string
          resume_document: Json
          resume_text: string
          tailored_document: Json
          tailored_resume: string
          title: string
          user_id: string
        }
        Insert: {
          company?: string | null
          created_at?: string
          gap_analysis: Json
          gap_responses?: Json
          id?: string
          interview_generation?: Json
          job_document?: Json
          job_text: string
          resume_document?: Json
          resume_text: string
          tailored_document?: Json
          tailored_resume?: string
          title: string
          user_id?: string
        }
        Update: {
          company?: string | null
          created_at?: string
          gap_analysis?: Json
          gap_responses?: Json
          id?: string
          interview_generation?: Json
          job_document?: Json
          job_text?: string
          resume_document?: Json
          resume_text?: string
          tailored_document?: Json
          tailored_resume?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_interview: {
        Args: { p_mode: string; p_session: string }
        Returns: Json
      }
      fail_interview_generation: {
        Args: { p_mode: string; p_session: string; p_token: string }
        Returns: undefined
      }
      finish_interview_generation: {
        Args: {
          p_mode: string
          p_questions: Json
          p_session: string
          p_token: string
        }
        Returns: undefined
      }
      redo_interview: {
        Args: { p_mode: string; p_session: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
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
    Enums: {},
  },
} as const
