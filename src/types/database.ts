export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type KbItemType = 'project' | 'achievement' | 'context_note' | 'file' | 'link'
export type MentorTopic = 'weakness_reframing' | 'gap_analysis' | 'confidence_coaching' | 'interview_prep' | 'general_advice'
export type LlmProvider = 'claude' | 'gpt4' | 'gemini' | 'perplexity'
export type DocumentType = 'resume' | 'cover_letter' | 'personal_statement'
export type ParsingStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type EmbeddingStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type GenerationStatus = 'queued' | 'validating' | 'analyzing_gap' | 'generating' | 'finalizing' | 'completed' | 'failed'

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          name: string
          personality_type: string | null
          career_objective: string | null
          strengths: string[]
          weaknesses: string[]
          fears: string[]
          communication_style: string | null
          preferred_llm: LlmProvider
          user_api_keys: Json
          onboarding_completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: Partial<Database['public']['Tables']['user_profiles']['Row']> & { id: string }
        Update: Partial<Database['public']['Tables']['user_profiles']['Row']>
      }
      cvs: {
        Row: {
          id: string
          user_id: string
          original_file_url: string
          file_name: string
          file_type: string
          raw_text: string | null
          parsed_content: Json | null
          is_active: boolean
          uploaded_at: string
          parsing_status: ParsingStatus
          parsing_error: string | null
        }
        Insert: Omit<Database['public']['Tables']['cvs']['Row'], 'id' | 'uploaded_at'>
        Update: Partial<Database['public']['Tables']['cvs']['Row']>
      }
      knowledge_base_items: {
        Row: {
          id: string
          user_id: string
          type: KbItemType
          title: string
          description: string
          attachment_url: string | null
          embedding_vector: number[] | null
          metadata: Json
          created_at: string
          updated_at: string
          embedding_status: EmbeddingStatus
        }
        Insert: Omit<Database['public']['Tables']['knowledge_base_items']['Row'], 'id' | 'created_at' | 'updated_at' | 'embedding_vector'>
        Update: Partial<Database['public']['Tables']['knowledge_base_items']['Row']>
      }
      job_targets: {
        Row: {
          id: string
          user_id: string
          job_title: string
          company_name: string
          job_url: string | null
          job_description_text: string
          parsed_requirements: Json | null
          created_at: string
          parsing_status: ParsingStatus
          parsing_error: string | null
        }
        Insert: Omit<Database['public']['Tables']['job_targets']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['job_targets']['Row']>
      }
      generated_resumes: {
        Row: {
          id: string
          user_id: string
          cv_id: string | null
          job_target_id: string
          llm_used: string
          resume_content: Json
          explanation_of_choices: Json | null
          section_confidence_scores: Json | null
          honesty_check_flags: Json | null
          overall_confidence_score: number | null
          kb_items_used: string[]
          generated_at: string
          generation_status: GenerationStatus
          failure_reason: string | null
          retry_count: number
          page_length_mode: string
          document_type: DocumentType
          document_title: string | null
        }
        Insert: Omit<Database['public']['Tables']['generated_resumes']['Row'], 'id' | 'generated_at'>
        Update: Partial<Database['public']['Tables']['generated_resumes']['Row']>
      }
      gap_analyses: {
        Row: {
          id: string
          generated_resume_id: string
          identified_gaps: Json
          reframing_suggestions: Json
          actionable_advice: Json
          clarifying_questions: Json
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['gap_analyses']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['gap_analyses']['Row']>
      }
      mentor_conversations: {
        Row: {
          id: string
          user_id: string
          topic: MentorTopic
          title: string | null
          messages: Json
          related_resume_id: string | null
          job_target_id: string | null
          job_context_snapshot: Json | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['mentor_conversations']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['mentor_conversations']['Row']>
      }
      onboarding_responses: {
        Row: {
          id: string
          user_id: string
          question_key: string
          question_text: string
          response_text: string
          answered_at: string
        }
        Insert: Omit<Database['public']['Tables']['onboarding_responses']['Row'], 'id' | 'answered_at'>
        Update: Partial<Database['public']['Tables']['onboarding_responses']['Row']>
      }
    }
  }
}

// Convenience type aliases
export type UserProfile = Database['public']['Tables']['user_profiles']['Row']
export type CV = Database['public']['Tables']['cvs']['Row']
export type KnowledgeBaseItem = Database['public']['Tables']['knowledge_base_items']['Row']
export type JobTarget = Database['public']['Tables']['job_targets']['Row']
export type GeneratedResume = Database['public']['Tables']['generated_resumes']['Row']
export type GapAnalysis = Database['public']['Tables']['gap_analyses']['Row']
export type MentorConversation = Database['public']['Tables']['mentor_conversations']['Row']
export type OnboardingResponse = Database['public']['Tables']['onboarding_responses']['Row']
