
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
            "accounts": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"kode": string,"nama": string,"tipe": Database["public"]['Enums']["account_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"kode": string,"nama": string,"tipe": Database["public"]['Enums']["account_type"],"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"kode"?: string,"nama"?: string,"tipe"?: Database["public"]['Enums']["account_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "accounts_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_usage_logs": {
                  Row: {
                    "business_id": string,"created_at": string,"dikoreksi": boolean,"id": string,"model": string | null,"simpan_teks": boolean,"skor": number,"sumber": string,"teks_asli": string | null,"token": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"dikoreksi"?: boolean,"id"?: string,"model"?: string | null,"simpan_teks"?: boolean,"skor": number,"sumber": string,"teks_asli"?: string | null,"token"?: number
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"dikoreksi"?: boolean,"id"?: string,"model"?: string | null,"simpan_teks"?: boolean,"skor"?: number,"sumber"?: string,"teks_asli"?: string | null,"token"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_logs_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"app_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"app_settings": {
                  Row: {
                    "ai_quota_daily": number,"business_id": string,"created_at": string,"feature_flags": NonNullable<Json>,"kuota_ai_periode": string,"kuota_ai_terpakai": number,"preferensi_export": NonNullable<Json>,"retensi_log_hari": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_quota_daily"?: number,"business_id": string,"created_at"?: string,"feature_flags"?: NonNullable<Json>,"kuota_ai_periode"?: string,"kuota_ai_terpakai"?: number,"preferensi_export"?: NonNullable<Json>,"retensi_log_hari"?: number,"updated_at"?: string
                  }
                  Update: {
                    "ai_quota_daily"?: number,"business_id"?: string,"created_at"?: string,"feature_flags"?: NonNullable<Json>,"kuota_ai_periode"?: string,"kuota_ai_terpakai"?: number,"preferensi_export"?: NonNullable<Json>,"retensi_log_hari"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "app_settings_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"bank_accounts": {
                  Row: {
                    "aktif": boolean,"atas_nama": string,"bank": string,"business_id": string,"created_at": string,"id": string,"nomor_rekening": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"atas_nama": string,"bank": string,"business_id": string,"created_at"?: string,"id"?: string,"nomor_rekening": string,"updated_at"?: string
                  }
                  Update: {
                    "aktif"?: boolean,"atas_nama"?: string,"bank"?: string,"business_id"?: string,"created_at"?: string,"id"?: string,"nomor_rekening"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bank_accounts_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"business_members": {
                  Row: {
                    "accepted_at": string | null,"business_id": string,"created_at": string,"id": string,"invited_at": string | null,"nama": string | null,"role": Database["public"]['Enums']["work_role"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"business_id": string,"created_at"?: string,"id"?: string,"invited_at"?: string | null,"nama"?: string | null,"role"?: Database["public"]['Enums']["work_role"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"business_id"?: string,"created_at"?: string,"id"?: string,"invited_at"?: string | null,"nama"?: string | null,"role"?: Database["public"]['Enums']["work_role"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_members_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "created_at": string,"id": string,"jenis": string,"metode_bayar": string,"nama": string,"onboarding_selesai": boolean,"onboarding_step": number,"owner_id": string,"pdpr_consent_at": string | null,"plan": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"jenis": string,"metode_bayar"?: string,"nama": string,"onboarding_selesai"?: boolean,"onboarding_step"?: number,"owner_id": string,"pdpr_consent_at"?: string | null,"plan"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"jenis"?: string,"metode_bayar"?: string,"nama"?: string,"onboarding_selesai"?: boolean,"onboarding_step"?: number,"owner_id"?: string,"pdpr_consent_at"?: string | null,"plan"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customers": {
                  Row: {
                    "aktif": boolean,"alamat": string | null,"business_id": string,"catatan": string | null,"created_at": string,"id": string,"nama": string,"telepon": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"alamat"?: string | null,"business_id": string,"catatan"?: string | null,"created_at"?: string,"id"?: string,"nama": string,"telepon": string,"updated_at"?: string
                  }
                  Update: {
                    "aktif"?: boolean,"alamat"?: string | null,"business_id"?: string,"catatan"?: string | null,"created_at"?: string,"id"?: string,"nama"?: string,"telepon"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"journal_bukti": {
                  Row: {
                    "bukti_path": string,"business_id": string,"dibuat_pada": string,"entry_id": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bukti_path": string,"business_id": string,"dibuat_pada"?: string,"entry_id": string,"id"?: string
                  }
                  Update: {
                    "bukti_path"?: string,"business_id"?: string,"dibuat_pada"?: string,"entry_id"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_bukti_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_bukti_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: true
      referencedRelation: "journal_entries"
      referencedColumns: ["id"]
    }
                  ]
                },"journal_entries": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"kejadian": string,"keterangan": string | null,"order_id": string | null,"reversi_dari_id": string | null,"tanggal": string,"work_order_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"kejadian": string,"keterangan"?: string | null,"order_id"?: string | null,"reversi_dari_id"?: string | null,"tanggal"?: string,"work_order_id"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"kejadian"?: string,"keterangan"?: string | null,"order_id"?: string | null,"reversi_dari_id"?: string | null,"tanggal"?: string,"work_order_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_entries_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_entries_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_entries_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "v_piutang_ump"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "journal_entries_reversi_dari_id_fkey"
      columns: ["reversi_dari_id"]
isOneToOne: false
      referencedRelation: "journal_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_entries_work_order_id_fkey"
      columns: ["work_order_id"]
isOneToOne: false
      referencedRelation: "work_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"journal_lines": {
                  Row: {
                    "account_id": string,"business_id": string,"debit": number,"entry_id": string,"id": string,"kredit": number,"tanggal": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"business_id": string,"debit"?: number,"entry_id": string,"id"?: string,"kredit"?: number,"tanggal"?: string
                  }
                  Update: {
                    "account_id"?: string,"business_id"?: string,"debit"?: number,"entry_id"?: string,"id"?: string,"kredit"?: number,"tanggal"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_lines_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_lines_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_lines_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "journal_entries"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "business_id": string,"created_at": string,"harga_satuan": number,"id": string,"order_id": string,"product_id": string,"qty": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"harga_satuan": number,"id"?: string,"order_id": string,"product_id": string,"qty": number,"variant_id"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"harga_satuan"?: number,"id"?: string,"order_id"?: string,"product_id"?: string,"qty"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "order_items_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "v_piutang_ump"
      referencedColumns: ["order_id","business_id"]
    },{
      foreignKeyName: "order_items_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "order_items_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "v_stock_balance"
      referencedColumns: ["product_id","business_id"]
    },{
      foreignKeyName: "order_items_variant_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "business_id": string,"created_at": string,"customer_id": string,"dp": number,"due_date": string | null,"id": string,"kurir_nama": string | null,"metode_bayar": (string)[],"nomor": string,"nomor_resi": string | null,"ongkir": number,"share_token": string,"status": Database["public"]['Enums']["order_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"customer_id": string,"dp"?: number,"due_date"?: string | null,"id"?: string,"kurir_nama"?: string | null,"metode_bayar"?: (string)[],"nomor": string,"nomor_resi"?: string | null,"ongkir"?: number,"share_token": string,"status"?: Database["public"]['Enums']["order_status"],"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"customer_id"?: string,"dp"?: number,"due_date"?: string | null,"id"?: string,"kurir_nama"?: string | null,"metode_bayar"?: (string)[],"nomor"?: string,"nomor_resi"?: string | null,"ongkir"?: number,"share_token"?: string,"status"?: Database["public"]['Enums']["order_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_fkey"
      columns: ["customer_id","business_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"payment_event_outcomes": {
                  Row: {
                    "business_id": string,"created_at": string,"detail": string | null,"event_id": string,"id": string,"order_id": string,"outcome": string,"payment_id": string | null,"provider": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"detail"?: string | null,"event_id": string,"id"?: string,"order_id": string,"outcome": string,"payment_id"?: string | null,"provider": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"detail"?: string | null,"event_id"?: string,"id"?: string,"order_id"?: string,"outcome"?: string,"payment_id"?: string | null,"provider"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_event_outcomes_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_event_outcomes_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "payment_event_outcomes_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "v_piutang_ump"
      referencedColumns: ["order_id","business_id"]
    },{
      foreignKeyName: "payment_event_outcomes_payment_fkey"
      columns: ["payment_id","business_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"payment_event_verifications": {
                  Row: {
                    "diverifikasi_pada": string,"event_id": string,"id": string,"signature_status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "diverifikasi_pada"?: string,"event_id": string,"id"?: string,"signature_status": string
                  }
                  Update: {
                    "diverifikasi_pada"?: string,"event_id"?: string,"id"?: string,"signature_status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_event_verifications_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "payment_events"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_events": {
                  Row: {
                    "event_id": string,"id": string,"payload": NonNullable<Json>,"provider": string,"received_at": string,"signature_status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "event_id": string,"id"?: string,"payload": NonNullable<Json>,"provider": string,"received_at"?: string,"signature_status": string
                  }
                  Update: {
                    "event_id"?: string,"id"?: string,"payload"?: NonNullable<Json>,"provider"?: string,"received_at"?: string,"signature_status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payment_intents": {
                  Row: {
                    "amount": number,"business_id": string,"created_at": string,"expiry": string,"id": string,"jenis": string,"order_id": string,"provider": string,"provider_order_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"business_id": string,"created_at"?: string,"expiry": string,"id"?: string,"jenis": string,"order_id": string,"provider": string,"provider_order_id": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"created_at"?: string,"expiry"?: string,"id"?: string,"jenis"?: string,"order_id"?: string,"provider"?: string,"provider_order_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_intents_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_intents_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "payment_intents_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "v_piutang_ump"
      referencedColumns: ["order_id","business_id"]
    }
                  ]
                },"payment_qris": {
                  Row: {
                    "aktif": boolean,"business_id": string,"created_at": string,"id": string,"image_path": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"business_id": string,"created_at"?: string,"id"?: string,"image_path": string,"updated_at"?: string
                  }
                  Update: {
                    "aktif"?: boolean,"business_id"?: string,"created_at"?: string,"id"?: string,"image_path"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_qris_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_reports": {
                  Row: {
                    "business_id": string,"catatan": string,"created_at": string,"id": string,"jumlah": number,"order_id": string,"status": string,"tanggal": string,"updated_at": string,"url_bukti": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"catatan": string,"created_at"?: string,"id"?: string,"jumlah": number,"order_id": string,"status"?: string,"tanggal"?: string,"updated_at"?: string,"url_bukti"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"catatan"?: string,"created_at"?: string,"id"?: string,"jumlah"?: number,"order_id"?: string,"status"?: string,"tanggal"?: string,"updated_at"?: string,"url_bukti"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_reports_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_reports_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "payment_reports_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "v_piutang_ump"
      referencedColumns: ["order_id","business_id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "bukti_path": string | null,"business_id": string,"catatan": string | null,"created_at": string,"id": string,"jenis": string,"jumlah": number,"kanal": string,"order_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bukti_path"?: string | null,"business_id": string,"catatan"?: string | null,"created_at"?: string,"id"?: string,"jenis": string,"jumlah": number,"kanal": string,"order_id": string,"updated_at"?: string
                  }
                  Update: {
                    "bukti_path"?: string | null,"business_id"?: string,"catatan"?: string | null,"created_at"?: string,"id"?: string,"jenis"?: string,"jumlah"?: number,"kanal"?: string,"order_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "payments_order_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "v_piutang_ump"
      referencedColumns: ["order_id","business_id"]
    }
                  ]
                },"product_aliases": {
                  Row: {
                    "alias": string,"business_id": string,"created_at": string,"id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alias": string,"business_id": string,"created_at"?: string,"id"?: string,"product_id": string
                  }
                  Update: {
                    "alias"?: string,"business_id"?: string,"created_at"?: string,"id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_aliases_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "product_aliases_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "v_stock_balance"
      referencedColumns: ["product_id","business_id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "aktif": boolean,"business_id": string,"created_at": string,"id": string,"nama": string,"product_id": string,"selisih_harga": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"business_id": string,"created_at"?: string,"id"?: string,"nama": string,"product_id": string,"selisih_harga"?: number,"updated_at"?: string
                  }
                  Update: {
                    "aktif"?: boolean,"business_id"?: string,"created_at"?: string,"id"?: string,"nama"?: string,"product_id"?: string,"selisih_harga"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "product_variants_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "v_stock_balance"
      referencedColumns: ["product_id","business_id"]
    }
                  ]
                },"products": {
                  Row: {
                    "aktif": boolean,"business_id": string,"created_at": string,"deskripsi_singkat": string | null,"foto_paths": (string)[],"harga_jual": number,"harga_promo": number | null,"hpp_rata_rata": number,"id": string,"kategori": string | null,"nama": string,"stok_min": number,"tampil_katalog": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"business_id": string,"created_at"?: string,"deskripsi_singkat"?: string | null,"foto_paths"?: (string)[],"harga_jual": number,"harga_promo"?: number | null,"hpp_rata_rata"?: number,"id"?: string,"kategori"?: string | null,"nama": string,"stok_min"?: number,"tampil_katalog"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "aktif"?: boolean,"business_id"?: string,"created_at"?: string,"deskripsi_singkat"?: string | null,"foto_paths"?: (string)[],"harga_jual"?: number,"harga_promo"?: number | null,"hpp_rata_rata"?: number,"id"?: string,"kategori"?: string | null,"nama"?: string,"stok_min"?: number,"tampil_katalog"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_movements": {
                  Row: {
                    "alasan": string,"business_id": string,"created_at": string,"harga_beli": number | null,"id": string,"jenis": Database["public"]['Enums']["stock_movement_type"],"order_id": string | null,"product_id": string,"qty": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alasan": string,"business_id": string,"created_at"?: string,"harga_beli"?: number | null,"id"?: string,"jenis": Database["public"]['Enums']["stock_movement_type"],"order_id"?: string | null,"product_id": string,"qty": number
                  }
                  Update: {
                    "alasan"?: string,"business_id"?: string,"created_at"?: string,"harga_beli"?: number | null,"id"?: string,"jenis"?: Database["public"]['Enums']["stock_movement_type"],"order_id"?: string | null,"product_id"?: string,"qty"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_order_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_order_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "v_piutang_ump"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "stock_movements_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "stock_movements_product_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "v_stock_balance"
      referencedColumns: ["product_id","business_id"]
    }
                  ]
                },"store_profiles": {
                  Row: {
                    "alamat_singkat": string | null,"business_id": string,"created_at": string,"deskripsi_singkat": string | null,"katalog_aktif": boolean,"kontak": string | null,"logo_path": string | null,"nama_toko": string,"slug": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alamat_singkat"?: string | null,"business_id": string,"created_at"?: string,"deskripsi_singkat"?: string | null,"katalog_aktif"?: boolean,"kontak"?: string | null,"logo_path"?: string | null,"nama_toko": string,"slug"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "alamat_singkat"?: string | null,"business_id"?: string,"created_at"?: string,"deskripsi_singkat"?: string | null,"katalog_aktif"?: boolean,"kontak"?: string | null,"logo_path"?: string | null,"nama_toko"?: string,"slug"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_profiles_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "berakhir": string,"business_id": string,"catatan": string | null,"created_at": string,"dibuat_oleh": string | null,"id": string,"metadata": NonNullable<Json>,"mulai": string,"paket": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "berakhir": string,"business_id": string,"catatan"?: string | null,"created_at"?: string,"dibuat_oleh"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"mulai"?: string,"paket"?: string,"status": string
                  }
                  Update: {
                    "berakhir"?: string,"business_id"?: string,"catatan"?: string | null,"created_at"?: string,"dibuat_oleh"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"mulai"?: string,"paket"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"work_checklists": {
                  Row: {
                    "created_at": string,"done_at": string | null,"done_by": string | null,"id": string,"is_custom": boolean,"is_done": boolean,"order_index": number,"title": string,"updated_at": string,"work_order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"done_at"?: string | null,"done_by"?: string | null,"id"?: string,"is_custom"?: boolean,"is_done"?: boolean,"order_index"?: number,"title": string,"updated_at"?: string,"work_order_id": string
                  }
                  Update: {
                    "created_at"?: string,"done_at"?: string | null,"done_by"?: string | null,"id"?: string,"is_custom"?: boolean,"is_done"?: boolean,"order_index"?: number,"title"?: string,"updated_at"?: string,"work_order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_checklists_work_order_id_fkey"
      columns: ["work_order_id"]
isOneToOne: false
      referencedRelation: "work_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"work_orders": {
                  Row: {
                    "assigned_technician_id": string | null,"business_id": string,"completed_at": string | null,"completed_by": string | null,"created_at": string,"created_by": string,"customer_id": string | null,"description": string | null,"dp_received": number,"estimated_total": number,"id": string,"location": string | null,"material_cost": number,"nomor": string,"payment_status": Database["public"]['Enums']["payment_status"],"pic_name": string,"pic_phone": string,"progress_note": string | null,"proof_submitted_at": string | null,"proof_submitted_by": string | null,"received_at": string | null,"received_by": string | null,"share_token": string,"status": Database["public"]['Enums']["work_order_status"],"target_date": string | null,"target_time": string | null,"technician_fee": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_technician_id"?: string | null,"business_id": string,"completed_at"?: string | null,"completed_by"?: string | null,"created_at"?: string,"created_by": string,"customer_id"?: string | null,"description"?: string | null,"dp_received"?: number,"estimated_total": number,"id"?: string,"location"?: string | null,"material_cost"?: number,"nomor": string,"payment_status"?: Database["public"]['Enums']["payment_status"],"pic_name": string,"pic_phone": string,"progress_note"?: string | null,"proof_submitted_at"?: string | null,"proof_submitted_by"?: string | null,"received_at"?: string | null,"received_by"?: string | null,"share_token": string,"status"?: Database["public"]['Enums']["work_order_status"],"target_date"?: string | null,"target_time"?: string | null,"technician_fee"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_technician_id"?: string | null,"business_id"?: string,"completed_at"?: string | null,"completed_by"?: string | null,"created_at"?: string,"created_by"?: string,"customer_id"?: string | null,"description"?: string | null,"dp_received"?: number,"estimated_total"?: number,"id"?: string,"location"?: string | null,"material_cost"?: number,"nomor"?: string,"payment_status"?: Database["public"]['Enums']["payment_status"],"pic_name"?: string,"pic_phone"?: string,"progress_note"?: string | null,"proof_submitted_at"?: string | null,"proof_submitted_by"?: string | null,"received_at"?: string | null,"received_by"?: string | null,"share_token"?: string,"status"?: Database["public"]['Enums']["work_order_status"],"target_date"?: string | null,"target_time"?: string | null,"technician_fee"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_orders_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_customer_fkey"
      columns: ["customer_id","business_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "work_orders_technician_fkey"
      columns: ["assigned_technician_id","business_id"]
isOneToOne: false
      referencedRelation: "business_members"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"work_payments": {
                  Row: {
                    "amount": number,"beban_kode": string | null,"created_at": string,"id": string,"keterangan": string | null,"method": string | null,"received_at": string,"recorded_by": string,"sumber": string,"type": string,"work_order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"beban_kode"?: string | null,"created_at"?: string,"id"?: string,"keterangan"?: string | null,"method"?: string | null,"received_at"?: string,"recorded_by": string,"sumber": string,"type": string,"work_order_id": string
                  }
                  Update: {
                    "amount"?: number,"beban_kode"?: string | null,"created_at"?: string,"id"?: string,"keterangan"?: string | null,"method"?: string | null,"received_at"?: string,"recorded_by"?: string,"sumber"?: string,"type"?: string,"work_order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_payments_work_order_id_fkey"
      columns: ["work_order_id"]
isOneToOne: false
      referencedRelation: "work_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"work_photos": {
                  Row: {
                    "caption": string | null,"created_at": string,"id": string,"storage_path": string,"type": Database["public"]['Enums']["photo_type"],"uploaded_at": string,"uploaded_by": string,"work_order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"created_at"?: string,"id"?: string,"storage_path": string,"type": Database["public"]['Enums']["photo_type"],"uploaded_at"?: string,"uploaded_by": string,"work_order_id": string
                  }
                  Update: {
                    "caption"?: string | null,"created_at"?: string,"id"?: string,"storage_path"?: string,"type"?: Database["public"]['Enums']["photo_type"],"uploaded_at"?: string,"uploaded_by"?: string,"work_order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_photos_work_order_id_fkey"
      columns: ["work_order_id"]
isOneToOne: false
      referencedRelation: "work_orders"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "v_arus_kas": {
                  Row: {
                    "akun_kode": string | null,"akun_nama": string | null,"business_id": string | null,"keluar": number | null,"masuk": number | null,"tanggal": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "journal_lines_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_laba_produk_bulan": {
                  Row: {
                    "bulan": string | null,"business_id": string | null,"hpp": number | null,"laba": number | null,"nama_produk": string | null,"pendapatan": number | null,"product_id": string | null,"qty": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_piutang_ump": {
                  Row: {
                    "business_id": string | null,"created_at": string | null,"customer_nama": string | null,"customer_telepon": string | null,"nomor": string | null,"order_id": string | null,"piutang": number | null,"status": Database["public"]['Enums']["order_status"] | null,"total": number | null,"uang_muka": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_pnl_bulan": {
                  Row: {
                    "beban": number | null,"bulan": string | null,"business_id": string | null,"hpp": number | null,"laba_kotor": number | null,"pendapatan": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "journal_lines_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_rekap_harian": {
                  Row: {
                    "beban": number | null,"business_id": string | null,"hpp": number | null,"kas_masuk": number | null,"laba_kotor": number | null,"pendapatan": number | null,"piutang": number | null,"tanggal": string | null,"uang_muka": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "journal_lines_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_saldo_akun": {
                  Row: {
                    "akun_kode": string | null,"akun_nama": string | null,"business_id": string | null,"saldo": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "accounts_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_stock_balance": {
                  Row: {
                    "business_id": string | null,"product_id": string | null,"saldo": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "products_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "_assert_order_owner":
{ Args: { "p_order_id": string }; Returns: string
                           },
"_journal_event":
{ Args: { "p_biaya": number,"p_business_id": string,"p_dp": number,"p_hpp": number,"p_kejadian": string,"p_ongkir": number,"p_order_id": string,"p_tanggal": string,"p_total": number }; Returns: string
                           },
"_journal_work_event":
{ Args: { "p_business_id": string,"p_kejadian": string,"p_keterangan"?: string,"p_konteks": Json,"p_reversi_dari_id"?: string,"p_tanggal": string,"p_work_order_id": string }; Returns: string
                           },
"_mask_telepon":
{ Args: { "p_telepon": string }; Returns: string
                           },
"_order_total":
{ Args: { "p_order_id": string }; Returns: number
                           },
"_pelanggan_business_owner":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"_post_payment":
{ Args: { "p_biaya_gateway"?: number,"p_bukti_path"?: string,"p_jenis": string,"p_jumlah": number,"p_kanal": string,"p_order_id": string }; Returns: string
                           },
"_reverse_journal":
{ Args: { "p_entry_id": string }; Returns: string
                           },
"_work_can_read_order":
{ Args: { "p_work_order_id": string }; Returns: boolean
                           },
"_work_insert_expense":
{ Args: { "p_beban_kode": string,"p_business_id": string,"p_jumlah": number,"p_keterangan": string,"p_recorded_by": string,"p_sumber": string,"p_tanggal": string,"p_work_order_id": string }; Returns: Json
                           },
"_work_is_assigned_technician":
{ Args: { "p_work_order_id": string }; Returns: boolean
                           },
"_work_is_owner_admin":
{ Args: { "p_business_id": string }; Returns: boolean
                           },
"_work_member_id":
{ Args: { "p_business_id": string }; Returns: string
                           },
"_work_refresh_payment_cache":
{ Args: { "p_work_order_id": string }; Returns: Json
                           },
"_work_reverse_completion":
{ Args: { "p_work_order_id": string }; Returns: Json
                           },
"_work_reverse_entry":
{ Args: { "p_entry_id": string,"p_keterangan"?: string,"p_tanggal": string,"p_work_order_id": string }; Returns: string
                           },
"add_payment_report":
{ Args: { "p_catatan": string,"p_jumlah": number,"p_tanggal"?: string,"p_token": string,"p_url_bukti"?: string }; Returns: string
                           },
"admin_aktifkan_langganan":
{ Args: { "p_business_id": string,"p_catatan"?: string,"p_durasi_hari": number,"p_feature_flags"?: Json,"p_kuota_ai_daily"?: number,"p_status": string }; Returns: {
              "berakhir": string,
"business_id": string,
"catatan": string | null,
"created_at": string,
"dibuat_oleh": string | null,
"id": string,
"metadata": NonNullable<Json>,
"mulai": string,
"paket": string,
"status": string
            }
                          SetofOptions: {
        from: "*"
        to: "subscriptions"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_daftar_pelanggan":
{ Args: Record<PropertyKey, never>; Returns: {
              "business_id": string,"jenis": string,"langganan_berakhir": string,"langganan_status": string,"nama": string
            }[]
                           },
"apply_payment_event":
{ Args: { "p_event_id": string,"p_fraud_status"?: string,"p_gross_amount": number,"p_provider_order_id": string,"p_status_code": string,"p_transaction_status": string }; Returns: string
                           },
"assign_technician":
{ Args: { "p_target_date": string,"p_target_time": string,"p_technician_member_id": string,"p_work_order_id": string }; Returns: Json
                           },
"cancel_order":
{ Args: { "p_order_id": string }; Returns: undefined
                           },
"catat_pemasukan":
{ Args: { "p_jumlah": number,"p_kategori": string,"p_keterangan"?: string,"p_sumber": string,"p_tanggal": string }; Returns: string
                           },
"catat_pengeluaran":
{ Args: { "p_beban_kode": string,"p_jumlah": number,"p_keterangan"?: string,"p_sumber": string,"p_tanggal": string }; Returns: string
                           },
"claim_ai_quota":
{ Args: { "p_model": string,"p_skor": number,"p_teks_asli"?: string,"p_tokens": number }; Returns: string
                           },
"confirm_draft_order":
{ Args: { "p_alamat"?: string,"p_catatan"?: string,"p_dp": number,"p_due_date"?: string,"p_items": Json,"p_metode_bayar"?: (string)[],"p_nama": string,"p_ongkir": number,"p_telepon": string }; Returns: string
                           },
"confirm_order":
{ Args: { "p_order_id": string }; Returns: string
                           },
"create_business":
{ Args: { "p_jenis": string,"p_metode_bayar"?: string,"p_nama": string }; Returns: string
                           },
"create_manual_order":
{ Args: { "p_alamat"?: string,"p_catatan"?: string,"p_dp": number,"p_due_date"?: string,"p_items": Json,"p_metode_bayar"?: (string)[],"p_nama": string,"p_ongkir": number,"p_telepon": string }; Returns: string
                           },
"create_payment_intent":
{ Args: { "p_expiry_minutes"?: number,"p_jenis"?: string,"p_order_id": string }; Returns: Json
                           },
"create_product":
{ Args: { "p_aliases"?: (string)[],"p_business_id": string,"p_harga_beli"?: number,"p_harga_jual": number,"p_nama": string,"p_stok_awal"?: number,"p_stok_min"?: number }; Returns: string
                           },
"create_sample_order":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"create_work_order":
{ Args: { "p_business_id": string,"p_checklist"?: Json,"p_customer_id": string,"p_description": string,"p_estimated_total": number,"p_location": string,"p_material_cost"?: number,"p_pic_name": string,"p_pic_phone": string,"p_target_date": string,"p_target_time": string,"p_technician_fee"?: number,"p_title": string }; Returns: Json
                           },
"gagal_kirim":
{ Args: { "p_order_id": string }; Returns: undefined
                           },
"get_public_catalog":
{ Args: { "p_slug": string }; Returns: Json
                           },
"get_public_order":
{ Args: { "p_token": string }; Returns: Json
                           },
"get_public_qris":
{ Args: { "p_token": string }; Returns: {
              "image_path": string
            }[]
                           },
"get_public_work_order":
{ Args: { "p_token": string }; Returns: Json
                           },
"hapus_customer":
{ Args: { "p_customer_id": string }; Returns: undefined
                           },
"hapus_sample_order":
{ Args: { "p_order_id": string }; Returns: undefined
                           },
"is_app_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"log_parser_extraction":
{ Args: { "p_skor": number,"p_teks_asli"?: string }; Returns: string
                           },
"log_payment_event":
{ Args: { "p_event_id": string,"p_payload": Json,"p_provider": string,"p_signature_status": string }; Returns: string
                           },
"mark_completed":
{ Args: { "p_work_order_id": string }; Returns: Json
                           },
"mark_extraction_corrected":
{ Args: { "p_log_id": string }; Returns: undefined
                           },
"mark_payment_event_verified":
{ Args: { "p_event_id": string,"p_signature_status": string }; Returns: undefined
                           },
"mark_ready":
{ Args: { "p_order_id": string }; Returns: undefined
                           },
"normalize_telepon":
{ Args: { "p_telepon": string }; Returns: string
                           },
"post_journal":
{ Args: { "p_business_id": string,"p_kejadian": string,"p_keterangan"?: string,"p_lines": Json,"p_order_id": string,"p_reversi_dari_id": string,"p_tanggal": string,"p_work_order_id"?: string }; Returns: string
                           },
"receive_order":
{ Args: { "p_order_id": string }; Returns: undefined
                           },
"record_payment":
{ Args: { "p_biaya_gateway"?: number,"p_bukti_path"?: string,"p_jenis": string,"p_jumlah": number,"p_kanal": string,"p_order_id": string }; Returns: string
                           },
"record_stock_move":
{ Args: { "p_order_id"?: string,"p_product_id": string,"p_qty": number,"p_reason"?: string,"p_type": string,"p_unit_price"?: number }; Returns: string
                           },
"record_work_payment":
{ Args: { "p_beban_kode"?: string,"p_jumlah": number,"p_keterangan"?: string,"p_metode"?: string,"p_sumber"?: string,"p_tipe": string,"p_work_order_id": string }; Returns: Json
                           },
"resolve_payment_report":
{ Args: { "p_report_id": string,"p_status": string }; Returns: undefined
                           },
"reversi_pengeluaran":
{ Args: { "p_entry_id": string }; Returns: string
                           },
"rotate_share_token":
{ Args: { "p_order_id": string }; Returns: string
                           },
"rotate_work_share_token":
{ Args: { "p_work_order_id": string }; Returns: string
                           },
"set_customer_aktif":
{ Args: { "p_aktif": boolean,"p_customer_id": string }; Returns: undefined
                           },
"set_onboarding_step":
{ Args: { "p_business_id": string,"p_step": number }; Returns: undefined
                           },
"set_shipping":
{ Args: { "p_kurir": string,"p_order_id": string,"p_resi": string }; Returns: undefined
                           },
"ship_order":
{ Args: { "p_biaya_kurir"?: number,"p_kurir_nama"?: string,"p_nomor_resi"?: string,"p_order_id": string }; Returns: undefined
                           },
"submit_completion_proof":
{ Args: { "p_biaya_tambahan"?: Json,"p_received_by": string,"p_work_order_id": string }; Returns: Json
                           },
"trial_start":
{ Args: Record<PropertyKey, never>; Returns: {
              "berakhir": string,
"business_id": string,
"catatan": string | null,
"created_at": string,
"dibuat_oleh": string | null,
"id": string,
"metadata": NonNullable<Json>,
"mulai": string,
"paket": string,
"status": string
            }
                          SetofOptions: {
        from: "*"
        to: "subscriptions"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_customer":
{ Args: { "p_alamat"?: string,"p_catatan"?: string,"p_customer_id": string,"p_nama": string,"p_telepon": string }; Returns: undefined
                           },
"update_work_progress":
{ Args: { "p_checklist"?: Json,"p_payment_status"?: string,"p_photos"?: Json,"p_progress_note"?: string,"p_status"?: string,"p_target_date"?: string,"p_target_time"?: string,"p_work_order_id": string }; Returns: Json
                           },
"upsert_customer":
{ Args: { "p_alamat"?: string,"p_catatan"?: string,"p_nama": string,"p_telepon": string }; Returns: string
                           }
          }
          Enums: {
            "account_type": "ASET"|"LIABILITAS"|"EKUITAS"|"PENDAPATAN"|"HPP"|"BEBAN","order_status": "DRAFT"|"DIKONFIRMASI"|"DP_DITERIMA"|"SIAP_DIKIRIM"|"DIKIRIM"|"SELESAI"|"BATAL","payment_status": "unpaid"|"dp_received"|"pending"|"paid","photo_type": "before"|"progress"|"after","stock_movement_type": "MASUK"|"KELUAR"|"PENYESUAIAN","work_order_status": "survey"|"scheduled"|"in_progress"|"completed","work_role": "owner"|"admin"|"technician"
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
            "account_type": ["ASET", "LIABILITAS", "EKUITAS", "PENDAPATAN", "HPP", "BEBAN"],"order_status": ["DRAFT", "DIKONFIRMASI", "DP_DITERIMA", "SIAP_DIKIRIM", "DIKIRIM", "SELESAI", "BATAL"],"payment_status": ["unpaid", "dp_received", "pending", "paid"],"photo_type": ["before", "progress", "after"],"stock_movement_type": ["MASUK", "KELUAR", "PENYESUAIAN"],"work_order_status": ["survey", "scheduled", "in_progress", "completed"],"work_role": ["owner", "admin", "technician"]
          }
        }
} as const
