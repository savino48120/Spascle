
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "achievements": {
                  Row: {
                    "reward_crystals": number,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "reward_crystals": number,"slug": string,"sort_order": number
                  }
                  Update: {
                    "reward_crystals"?: number,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"course_nodes": {
                  Row: {
                    "course_slug": string,"id": string,"is_published": boolean,"module_slug": string,"node_type": string,"position": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_slug": string,"id": string,"is_published"?: boolean,"module_slug": string,"node_type": string,"position": number,"updated_at"?: string
                  }
                  Update: {
                    "course_slug"?: string,"id"?: string,"is_published"?: boolean,"module_slug"?: string,"node_type"?: string,"position"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"daily_quests": {
                  Row: {
                    "completed_at": string | null,"progress": number,"quest_date": string,"quest_kind": string,"reward_crystals": number,"slot": number,"target": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"progress"?: number,"quest_date": string,"quest_kind": string,"reward_crystals": number,"slot": number,"target": number,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"progress"?: number,"quest_date"?: string,"quest_kind"?: string,"reward_crystals"?: number,"slot"?: number,"target"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"league_cohorts": {
                  Row: {
                    "closed_at": string | null,"created_at": string,"id": number,"tier": number,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"created_at"?: string,"id"?: never,"tier": number,"week_start": string
                  }
                  Update: {
                    "closed_at"?: string | null,"created_at"?: string,"id"?: never,"tier"?: number,"week_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"league_memberships": {
                  Row: {
                    "cohort_id": number,"final_rank": number | null,"final_xp": number | null,"joined_at": string,"outcome": string | null,"user_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cohort_id": number,"final_rank"?: number | null,"final_xp"?: number | null,"joined_at"?: string,"outcome"?: string | null,"user_id": string,"week_start": string
                  }
                  Update: {
                    "cohort_id"?: number,"final_rank"?: number | null,"final_xp"?: number | null,"joined_at"?: string,"outcome"?: string | null,"user_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "league_memberships_cohort_id_fkey"
      columns: ["cohort_id"]
isOneToOne: false
      referencedRelation: "league_cohorts"
      referencedColumns: ["id"]
    }
                  ]
                },"learner_stats": {
                  Row: {
                    "crystals": number,"current_streak": number,"first_figure_at": string | null,"last_active_date": string | null,"last_code_run_at": string | null,"league_tier": number,"longest_streak": number,"streak_freezes": number,"total_xp": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "crystals"?: number,"current_streak"?: number,"first_figure_at"?: string | null,"last_active_date"?: string | null,"last_code_run_at"?: string | null,"league_tier"?: number,"longest_streak"?: number,"streak_freezes"?: number,"total_xp"?: number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "crystals"?: number,"current_streak"?: number,"first_figure_at"?: string | null,"last_active_date"?: string | null,"last_code_run_at"?: string | null,"league_tier"?: number,"longest_streak"?: number,"streak_freezes"?: number,"total_xp"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lesson_progress": {
                  Row: {
                    "completed_at": string,"node_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string,"node_id": string,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string,"node_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_progress_node_id_fkey"
      columns: ["node_id"]
isOneToOne: false
      referencedRelation: "course_nodes"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"id": string,"is_league_opt_out": boolean,"scientific_context": string,"time_zone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"id": string,"is_league_opt_out"?: boolean,"scientific_context"?: string,"time_zone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"id"?: string,"is_league_opt_out"?: boolean,"scientific_context"?: string,"time_zone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_achievements": {
                  Row: {
                    "achievement_slug": string,"unlocked_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "achievement_slug": string,"unlocked_at"?: string,"user_id": string
                  }
                  Update: {
                    "achievement_slug"?: string,"unlocked_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_achievements_achievement_slug_fkey"
      columns: ["achievement_slug"]
isOneToOne: false
      referencedRelation: "achievements"
      referencedColumns: ["slug"]
    }
                  ]
                },"xp_events": {
                  Row: {
                    "amount": number,"created_at": string,"id": number,"idempotency_key": string,"source_id": string,"source_type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: never,"idempotency_key": string,"source_id": string,"source_type": string,"user_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: never,"idempotency_key"?: string,"source_id"?: string,"source_type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "advance_daily_quests":
{ Args: { "advanced_kind": string,"amount": number,"for_date": string,"target_user_id": string }; Returns: Json
                           },
"award_xp":
{ Args: { "award_idempotency_key": string,"occurred_at"?: string,"target_user_id": string,"xp_amount": number,"xp_source_id": string,"xp_source_type": string }; Returns: Json
                           },
"buy_streak_freeze":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"close_finished_leagues":
{ Args: { "as_of"?: string }; Returns: number
                           },
"complete_node":
{ Args: { "is_knowledge_check_first_try"?: boolean,"target_node_id": string }; Returns: Json
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"ensure_daily_quests":
{ Args: { "for_date": string,"target_user_id": string }; Returns: undefined
                           },
"get_daily_quests":
{ Args: Record<PropertyKey, never>; Returns: {
              "completed_at": string | null,
"progress": number,
"quest_date": string,
"quest_kind": string,
"reward_crystals": number,
"slot": number,
"target": number,
"user_id": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "daily_quests"
        isOneToOne: false
        isSetofReturn: true
      } },
"get_my_league":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"join_league_week":
{ Args: { "occurred_at": string,"target_user_id": string }; Returns: undefined
                           },
"league_display_name":
{ Args: { "full_display_name": string }; Returns: string
                           },
"league_week_start":
{ Args: { "moment": string }; Returns: string
                           },
"learner_local_date":
{ Args: { "moment"?: string,"target_user_id": string }; Returns: string
                           },
"quest_pick":
{ Args: { "option_count": number,"quest_date": string,"slot": number,"target_user_id": string }; Returns: number
                           },
"record_code_run":
{ Args: { "has_figure"?: boolean }; Returns: Json
                           },
"sync_achievements":
{ Args: { "target_user_id": string }; Returns: Json
                           },
"sync_my_achievements":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"weekly_xp":
{ Args: { "for_week_start": string,"target_user_id": string }; Returns: number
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
