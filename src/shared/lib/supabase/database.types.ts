/**
 * Tipos de la base de datos para el cliente de Supabase.
 *
 * Escrito a mano siguiendo las migraciones, con el MISMO formato que genera la CLI.
 * Cuando el proyecto de Supabase exista, se regenera con `npm run db:types`.
 * Así, si alguien cambia una columna en SQL y no en el código, TypeScript lo detecta.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type FaseEvento = 'borrador' | 'registro' | 'evaluacion' | 'cerrado';

export interface Database {
  public: {
    Tables: {
      administradores: {
        Row: {
          id: string;
          user_id: string | null;
          correo: string;
          carnet: string;
          nombre: string | null;
          es_dueno: boolean;
          agregado_por: string | null;
          creado_en: string;
        };
        Insert: { correo: string; carnet: string; es_dueno?: boolean; nombre?: string | null };
        Update: never; // se agrega o se quita; no se edita
        Relationships: [];
      };
      eventos: {
        Row: {
          id: string;
          nombre: string;
          descripcion: string | null;
          fase: FaseEvento;
          fecha_limite: string | null;
          fecha_limite_pdf: string | null;
          recordatorio_24h_enviado_en: string | null;
          cerrado_en: string | null;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          descripcion?: string | null;
          fase?: FaseEvento;
          fecha_limite?: string | null;
          fecha_limite_pdf?: string | null;
        };
        Update: Partial<Database['public']['Tables']['eventos']['Insert']>;
        Relationships: [];
      };
      grupos: {
        Row: { id: string; evento_id: string; numero: number; lider_id: string | null };
        Insert: { id?: string; evento_id: string; numero: number; lider_id?: string | null };
        Update: Partial<Database['public']['Tables']['grupos']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'grupos_evento_id_fkey';
            columns: ['evento_id'];
            isOneToOne: false;
            referencedRelation: 'eventos';
            referencedColumns: ['id'];
          },
        ];
      };
      participantes: {
        Row: {
          id: string;
          evento_id: string;
          grupo_id: string;
          carnet: string;
          nombre: string;
          user_id: string | null;
          vinculado_en: string | null;
          aviso_aceptado_en: string | null;
          creado_en: string;
        };
        Insert: never; // solo por RPC (importar_participantes, guardar_participante)
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'participantes_evento_id_fkey';
            columns: ['evento_id'];
            isOneToOne: false;
            referencedRelation: 'eventos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'participantes_grupo_id_evento_id_fkey';
            columns: ['grupo_id'];
            isOneToOne: false;
            referencedRelation: 'grupos';
            referencedColumns: ['id'];
          },
        ];
      };
      evaluaciones: {
        Row: {
          id: string;
          evento_id: string;
          evaluador_id: string;
          evaluado_id: string;
          comunicacion: number;
          trabajo_equipo: number;
          responsabilidad: number;
          iniciativa: number;
          empatia: number;
          fortalezas: string;
          mejoras: string;
          enviado_en: string;
        };
        Insert: never; // solo por la RPC enviar_evaluacion
        Update: never; // inmutables (RF-13)
        Relationships: [];
      };
      entregas_grupo: {
        Row: {
          id: string;
          evento_id: string;
          grupo_id: string;
          subido_por: string | null;
          storage_path: string | null;
          nombre_original: string;
          tamano_bytes: number;
          vigente: boolean;
          creado_en: string;
        };
        Insert: never; // solo por la RPC registrar_entrega
        Update: never;
        Relationships: [];
      };
      historial_acciones: {
        Row: {
          id: number;
          actor_id: string | null;
          actor_correo: string | null;
          evento_id: string | null;
          accion: string;
          detalle: Json;
          creado_en: string;
        };
        Insert: { evento_id?: string | null; accion: string; detalle?: Json };
        Update: never;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      vista_previa_carnet: {
        Args: { p_evento: string; p_carnet: string };
        Returns: { nombre: string; grupo: number; ya_vinculado: boolean }[];
      };
      vincular_carnet: { Args: { p_evento: string; p_carnet: string }; Returns: string };
      aceptar_aviso_privacidad: { Args: { p_evento: string }; Returns: undefined };
      mis_companeros: {
        Args: { p_evento: string };
        Returns: {
          participante_id: string;
          nombre: string;
          soy_yo: boolean;
          ya_evaluado: boolean;
        }[];
      };
      enviar_evaluacion: {
        Args: {
          p_evento: string;
          p_evaluado: string;
          p_comunicacion: number;
          p_trabajo_equipo: number;
          p_responsabilidad: number;
          p_iniciativa: number;
          p_empatia: number;
          p_fortalezas: string;
          p_mejoras: string;
        };
        Returns: string;
      };
      importar_participantes: { Args: { p_evento: string; p_filas: Json }; Returns: number };
      registrar_ingreso_admin: { Args: { p_nombre: string }; Returns: undefined };
      cambiar_rol_dueno: { Args: { p_id: string; p_es_dueno: boolean }; Returns: undefined };
      guardar_participante: {
        Args: {
          p_evento: string;
          p_id: string | null;
          p_carnet: string;
          p_nombre: string;
          p_grupo: number;
        };
        Returns: string;
      };
      eliminar_participante: { Args: { p_id: string }; Returns: undefined };
      asignar_lider: { Args: { p_participante: string }; Returns: undefined };
      listar_participantes_admin: {
        Args: { p_evento: string };
        Returns: {
          id: string;
          carnet: string;
          nombre: string;
          grupo: number;
          vinculado: boolean;
          es_lider: boolean;
          tiene_envios: boolean;
        }[];
      };
      destinatarios_correo: {
        Args: { p_evento: string; p_solo_pendientes: boolean };
        Returns: { nombre: string; correo: string; pendientes: number }[];
      };
      // Solo con la secret key (cron): sin sesión de admin. Ver migración 20261210000000.
      destinatarios_de_evento: {
        Args: { p_evento: string; p_solo_pendientes: boolean };
        Returns: { nombre: string; correo: string; pendientes: number }[];
      };
      reclamar_eventos_por_cerrar: { Args: Record<string, never>; Returns: string[] };
      reclamar_avisos_registro_tardio: {
        Args: Record<string, never>;
        Returns: {
          evento_id: string;
          nombre: string;
          correo: string;
          nuevos: number;
          pendientes: number;
        }[];
      };
      // NUEVO-09: líder elegido por el grupo y entrega del PDF. Ver migraciones 20261213 y 20261214.
      reclamar_liderazgo: { Args: { p_evento: string }; Returns: undefined };
      ceder_liderazgo: { Args: { p_evento: string; p_nuevo: string }; Returns: undefined };
      registrar_entrega: {
        Args: { p_evento: string; p_ruta: string; p_nombre_original: string };
        Returns: string | null;
      };
      mi_equipo_entrega: {
        Args: { p_evento: string };
        Returns: {
          participante_id: string;
          grupo_id: string;
          nombre: string;
          soy_yo: boolean;
          es_lider: boolean;
          vinculado: boolean;
        }[];
      };
      mis_entregas: {
        Args: { p_evento: string };
        Returns: {
          id: string;
          nombre_original: string;
          tamano_bytes: number;
          vigente: boolean;
          creado_en: string;
          subido_por_nombre: string | null;
        }[];
      };
      listar_entregas_admin: {
        Args: { p_evento: string };
        Returns: {
          grupo: number;
          lider_nombre: string | null;
          entrega_id: string | null;
          nombre_original: string | null;
          tamano_bytes: number | null;
          subido_por_nombre: string | null;
          subido_en: string | null;
        }[];
      };
      es_admin: { Args: Record<string, never>; Returns: boolean };
      es_dueno: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: { fase_evento: FaseEvento };
    CompositeTypes: { [_ in never]: never };
  };
}
