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
      contracts: {
        Row: {
          auto_release_at: string
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          contractor_finished_at: string | null
          contractor_id: string
          created_at: string
          dispute_opened_at: string | null
          dispute_opened_by: string | null
          dispute_reason: string | null
          dispute_resolution_notes: string | null
          dispute_resolved_at: string | null
          gateway_transaction_id: string | null
          id: string
          job_id: string
          negotiation_id: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          payment_status: Database["public"]["Enums"]["payment_status_type"]
          platform_fee: number
          provider_finished_at: string | null
          provider_id: string
          provider_net_amount: number | null
          service_date: string
          status: Database["public"]["Enums"]["contract_status"]
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_release_at: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          contractor_finished_at?: string | null
          contractor_id: string
          created_at?: string
          dispute_opened_at?: string | null
          dispute_opened_by?: string | null
          dispute_reason?: string | null
          dispute_resolution_notes?: string | null
          dispute_resolved_at?: string | null
          gateway_transaction_id?: string | null
          id?: string
          job_id: string
          negotiation_id: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          payment_status?: Database["public"]["Enums"]["payment_status_type"]
          platform_fee?: number
          provider_finished_at?: string | null
          provider_id: string
          provider_net_amount?: never
          service_date: string
          status?: Database["public"]["Enums"]["contract_status"]
          total_amount: number
          updated_at?: string
        }
        Update: {
          auto_release_at?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          contractor_finished_at?: string | null
          contractor_id?: string
          created_at?: string
          dispute_opened_at?: string | null
          dispute_opened_by?: string | null
          dispute_reason?: string | null
          dispute_resolution_notes?: string | null
          dispute_resolved_at?: string | null
          gateway_transaction_id?: string | null
          id?: string
          job_id?: string
          negotiation_id?: string
          payment_method?: Database["public"]["Enums"]["payment_method_type"]
          payment_status?: Database["public"]["Enums"]["payment_status_type"]
          platform_fee?: number
          provider_finished_at?: string | null
          provider_id?: string
          provider_net_amount?: never
          service_date?: string
          status?: Database["public"]["Enums"]["contract_status"]
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_dispute_opened_by_fkey"
            columns: ["dispute_opened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_feed_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_negotiation_id_fkey"
            columns: ["negotiation_id"]
            isOneToOne: true
            referencedRelation: "negotiations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_addresses: {
        Row: {
          complement: string | null
          created_at: string
          job_id: string
          number: string
          street: string
          updated_at: string
          zip_code: string
        }
        ComputedFields: never
        Insert: {
          complement?: string | null
          created_at?: string
          job_id: string
          number: string
          street: string
          updated_at?: string
          zip_code: string
        }
        Update: {
          complement?: string | null
          created_at?: string
          job_id?: string
          number?: string
          street?: string
          updated_at?: string
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_addresses_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "job_feed_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_addresses_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_media: {
        Row: {
          created_at: string
          id: string
          job_id: string
          media_type: Database["public"]["Enums"]["media_type"]
          order_index: number
          storage_path: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          media_type: Database["public"]["Enums"]["media_type"]
          order_index?: number
          storage_path: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          media_type?: Database["public"]["Enums"]["media_type"]
          order_index?: number
          storage_path?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_media_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_feed_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_media_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          city: string
          contractor_id: string
          created_at: string
          description: string
          estimated_end_at: string
          id: string
          neighborhood: string
          published_at: string | null
          start_at: string
          state: string
          status: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city: string
          contractor_id: string
          created_at?: string
          description: string
          estimated_end_at: string
          id?: string
          neighborhood: string
          published_at?: string | null
          start_at: string
          state: string
          status?: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at?: string
        }
        Update: {
          city?: string
          contractor_id?: string
          created_at?: string
          description?: string
          estimated_end_at?: string
          id?: string
          neighborhood?: string
          published_at?: string | null
          start_at?: string
          state?: string
          status?: Database["public"]["Enums"]["job_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          contract_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          contract_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          content?: string
          contract_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      negotiation_offers: {
        Row: {
          amount: number
          created_at: string
          id: string
          negotiation_id: string
          round_number: number
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          negotiation_id: string
          round_number: number
          sender_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          negotiation_id?: string
          round_number?: number
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "negotiation_offers_negotiation_id_fkey"
            columns: ["negotiation_id"]
            isOneToOne: false
            referencedRelation: "negotiations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_offers_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      negotiations: {
        Row: {
          agreed_amount: number | null
          contractor_bids_count: number
          created_at: string
          id: string
          job_id: string
          last_offer_amount: number | null
          last_offer_by: string | null
          provider_bids_count: number
          provider_id: string
          status: Database["public"]["Enums"]["negotiation_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agreed_amount?: number | null
          contractor_bids_count?: number
          created_at?: string
          id?: string
          job_id: string
          last_offer_amount?: number | null
          last_offer_by?: string | null
          provider_bids_count?: number
          provider_id: string
          status?: Database["public"]["Enums"]["negotiation_status"]
          updated_at?: string
        }
        Update: {
          agreed_amount?: number | null
          contractor_bids_count?: number
          created_at?: string
          id?: string
          job_id?: string
          last_offer_amount?: number | null
          last_offer_by?: string | null
          provider_bids_count?: number
          provider_id?: string
          status?: Database["public"]["Enums"]["negotiation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "negotiations_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_feed_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiations_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiations_last_offer_by_fkey"
            columns: ["last_offer_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiations_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          email_sent_at: string | null
          id: string
          is_read: boolean
          link_url: string | null
          metadata: NonNullable<Json>
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          email_sent_at?: string | null
          id?: string
          is_read?: boolean
          link_url?: string | null
          metadata?: NonNullable<Json>
          read_at?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          email_sent_at?: string | null
          id?: string
          is_read?: boolean
          link_url?: string | null
          metadata?: NonNullable<Json>
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          brand: string
          created_at: string
          gateway_card_token: string
          gateway_customer_id: string
          gateway_provider: string
          id: string
          is_default: boolean
          last4: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand: string
          created_at?: string
          gateway_card_token: string
          gateway_customer_id: string
          gateway_provider?: string
          id?: string
          is_default?: boolean
          last4: string
          user_id: string
        }
        Update: {
          brand?: string
          created_at?: string
          gateway_card_token?: string
          gateway_customer_id?: string
          gateway_provider?: string
          id?: string
          is_default?: boolean
          last4?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          birth_date: string
          city: string
          complement: string | null
          cpf: string
          created_at: string
          email: string
          gender: Database["public"]["Enums"]["gender_type"]
          neighborhood: string
          number: string
          phone: string
          pix_key: string | null
          pix_key_type: Database["public"]["Enums"]["pix_key_type"] | null
          state: string
          street: string
          updated_at: string
          user_id: string
          zip_code: string
        }
        ComputedFields: never
        Insert: {
          birth_date: string
          city: string
          complement?: string | null
          cpf: string
          created_at?: string
          email: string
          gender: Database["public"]["Enums"]["gender_type"]
          neighborhood: string
          number: string
          phone: string
          pix_key?: string | null
          pix_key_type?: Database["public"]["Enums"]["pix_key_type"] | null
          state: string
          street: string
          updated_at?: string
          user_id: string
          zip_code: string
        }
        Update: {
          birth_date?: string
          city?: string
          complement?: string | null
          cpf?: string
          created_at?: string
          email?: string
          gender?: Database["public"]["Enums"]["gender_type"]
          neighborhood?: string
          number?: string
          phone?: string
          pix_key?: string | null
          pix_key_type?: Database["public"]["Enums"]["pix_key_type"] | null
          state?: string
          street?: string
          updated_at?: string
          user_id?: string
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          city: string
          created_at: string
          full_name: string
          has_pix_key: boolean
          id: string
          rating_avg: number
          rating_count: number
          skills: string[]
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          city: string
          created_at?: string
          full_name: string
          has_pix_key?: boolean
          id: string
          rating_avg?: number
          rating_count?: number
          skills?: string[]
          state: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          city?: string
          created_at?: string
          full_name?: string
          has_pix_key?: boolean
          id?: string
          rating_avg?: number
          rating_count?: number
          skills?: string[]
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          contract_id: string
          created_at: string
          id: string
          reviewed_id: string
          reviewer_id: string
          stars: number
        }
        ComputedFields: never
        Insert: {
          contract_id: string
          created_at?: string
          id?: string
          reviewed_id: string
          reviewer_id: string
          stars: number
        }
        Update: {
          contract_id?: string
          created_at?: string
          id?: string
          reviewed_id?: string
          reviewer_id?: string
          stars?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewed_id_fkey"
            columns: ["reviewed_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      job_feed_view: {
        Row: {
          city: string | null
          contractor_avatar_url: string | null
          contractor_id: string | null
          contractor_name: string | null
          contractor_rating_avg: number | null
          contractor_rating_count: number | null
          created_at: string | null
          description: string | null
          estimated_end_at: string | null
          id: string | null
          media: Json | null
          neighborhood: string | null
          published_at: string | null
          start_at: string | null
          state: string | null
          status: Database["public"]["Enums"]["job_status"] | null
          title: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "jobs_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_negotiation: {
        Args: {
          p_negotiation_id: string
          p_payment_method?: Database["public"]["Enums"]["payment_method_type"]
        }
        Returns: {
          auto_release_at: string
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          contractor_finished_at: string | null
          contractor_id: string
          created_at: string
          dispute_opened_at: string | null
          dispute_opened_by: string | null
          dispute_reason: string | null
          dispute_resolution_notes: string | null
          dispute_resolved_at: string | null
          gateway_transaction_id: string | null
          id: string
          job_id: string
          negotiation_id: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          payment_status: Database["public"]["Enums"]["payment_status_type"]
          platform_fee: number
          provider_finished_at: string | null
          provider_id: string
          provider_net_amount: number | null
          service_date: string
          status: Database["public"]["Enums"]["contract_status"]
          total_amount: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "contracts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_contract_before_start: {
        Args: { p_contract_id: string; p_reason?: string }
        Returns: {
          auto_release_at: string
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          contractor_finished_at: string | null
          contractor_id: string
          created_at: string
          dispute_opened_at: string | null
          dispute_opened_by: string | null
          dispute_reason: string | null
          dispute_resolution_notes: string | null
          dispute_resolved_at: string | null
          gateway_transaction_id: string | null
          id: string
          job_id: string
          negotiation_id: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          payment_status: Database["public"]["Enums"]["payment_status_type"]
          platform_fee: number
          provider_finished_at: string | null
          provider_id: string
          provider_net_amount: number | null
          service_date: string
          status: Database["public"]["Enums"]["contract_status"]
          total_amount: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "contracts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_job_eligibility: {
        Args: { p_job_id: string }
        Returns: {
          eligible: boolean
          reason_code: string
          reason_message: string
        }[]
      }
      complete_user_registration: {
        Args: {
          p_birth_date: string
          p_city: string
          p_complement: string
          p_cpf: string
          p_full_name: string
          p_gender: Database["public"]["Enums"]["gender_type"]
          p_neighborhood: string
          p_number: string
          p_phone: string
          p_state: string
          p_street: string
          p_zip_code: string
        }
        Returns: {
          avatar_url: string | null
          bio: string | null
          city: string
          created_at: string
          full_name: string
          has_pix_key: boolean
          id: string
          rating_avg: number
          rating_count: number
          skills: string[]
          state: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      confirm_contract_completion: {
        Args: { p_contract_id: string }
        Returns: {
          both_confirmed: boolean
          contract_id: string
          contractor_finished_at: string
          provider_finished_at: string
        }[]
      }
      open_contract_dispute: {
        Args: { p_contract_id: string; p_reason: string }
        Returns: {
          auto_release_at: string
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          contractor_finished_at: string | null
          contractor_id: string
          created_at: string
          dispute_opened_at: string | null
          dispute_opened_by: string | null
          dispute_reason: string | null
          dispute_resolution_notes: string | null
          dispute_resolved_at: string | null
          gateway_transaction_id: string | null
          id: string
          job_id: string
          negotiation_id: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          payment_status: Database["public"]["Enums"]["payment_status_type"]
          platform_fee: number
          provider_finished_at: string | null
          provider_id: string
          provider_net_amount: number | null
          service_date: string
          status: Database["public"]["Enums"]["contract_status"]
          total_amount: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "contracts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      publish_job: {
        Args: { p_job_id: string }
        Returns: {
          city: string
          contractor_id: string
          created_at: string
          description: string
          estimated_end_at: string
          id: string
          neighborhood: string
          published_at: string | null
          start_at: string
          state: string
          status: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_counter_offer: {
        Args: { p_amount: number; p_negotiation_id: string }
        Returns: {
          agreed_amount: number | null
          contractor_bids_count: number
          created_at: string
          id: string
          job_id: string
          last_offer_amount: number | null
          last_offer_by: string | null
          provider_bids_count: number
          provider_id: string
          status: Database["public"]["Enums"]["negotiation_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "negotiations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_initial_proposal: {
        Args: { p_amount: number; p_job_id: string }
        Returns: {
          agreed_amount: number | null
          contractor_bids_count: number
          created_at: string
          id: string
          job_id: string
          last_offer_amount: number | null
          last_offer_by: string | null
          provider_bids_count: number
          provider_id: string
          status: Database["public"]["Enums"]["negotiation_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "negotiations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      withdraw_negotiation: {
        Args: { p_negotiation_id: string }
        Returns: {
          agreed_amount: number | null
          contractor_bids_count: number
          created_at: string
          id: string
          job_id: string
          last_offer_amount: number | null
          last_offer_by: string | null
          provider_bids_count: number
          provider_id: string
          status: Database["public"]["Enums"]["negotiation_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "negotiations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      contract_status:
        | "AGUARDANDO_PAGAMENTO"
        | "CONTRATADO"
        | "FINALIZADO"
        | "CANCELADO"
        | "EM_DISPUTA"
      gender_type: "MASCULINO" | "FEMININO" | "OUTRO" | "PREFIRO_NAO_INFORMAR"
      job_status:
        | "RASCUNHO"
        | "ABERTO"
        | "AGUARDANDO_PAGAMENTO"
        | "CONTRATADO"
        | "FINALIZADO"
        | "CANCELADO"
        | "EM_DISPUTA"
      media_type: "IMAGE" | "VIDEO"
      negotiation_status:
        | "EM_NEGOCIACAO"
        | "ACEITA"
        | "RECUSADA"
        | "DESISTENCIA"
      notification_type:
        | "NEW_PROPOSAL"
        | "COUNTER_OFFER"
        | "NEGOTIATION_ACCEPTED"
        | "NEGOTIATION_DECLINED"
        | "PAYMENT_CONFIRMED"
        | "NEW_MESSAGE"
        | "COMPLETION_REQUESTED"
        | "SERVICE_COMPLETED"
        | "SERVICE_CANCELLED"
        | "DISPUTE_OPENED"
        | "NEW_REVIEW"
      payment_method_type: "CREDIT_CARD" | "PIX"
      payment_status_type:
        | "PENDENTE"
        | "RESERVADO"
        | "LIBERADO"
        | "ESTORNADO"
        | "BLOQUEADO_DISPUTA"
      pix_key_type: "CPF" | "EMAIL" | "PHONE" | "RANDOM"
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
    Enums: {
      contract_status: [
        "AGUARDANDO_PAGAMENTO",
        "CONTRATADO",
        "FINALIZADO",
        "CANCELADO",
        "EM_DISPUTA",
      ],
      gender_type: ["MASCULINO", "FEMININO", "OUTRO", "PREFIRO_NAO_INFORMAR"],
      job_status: [
        "RASCUNHO",
        "ABERTO",
        "AGUARDANDO_PAGAMENTO",
        "CONTRATADO",
        "FINALIZADO",
        "CANCELADO",
        "EM_DISPUTA",
      ],
      media_type: ["IMAGE", "VIDEO"],
      negotiation_status: [
        "EM_NEGOCIACAO",
        "ACEITA",
        "RECUSADA",
        "DESISTENCIA",
      ],
      notification_type: [
        "NEW_PROPOSAL",
        "COUNTER_OFFER",
        "NEGOTIATION_ACCEPTED",
        "NEGOTIATION_DECLINED",
        "PAYMENT_CONFIRMED",
        "NEW_MESSAGE",
        "COMPLETION_REQUESTED",
        "SERVICE_COMPLETED",
        "SERVICE_CANCELLED",
        "DISPUTE_OPENED",
        "NEW_REVIEW",
      ],
      payment_method_type: ["CREDIT_CARD", "PIX"],
      payment_status_type: [
        "PENDENTE",
        "RESERVADO",
        "LIBERADO",
        "ESTORNADO",
        "BLOQUEADO_DISPUTA",
      ],
      pix_key_type: ["CPF", "EMAIL", "PHONE", "RANDOM"],
    },
  },
} as const
