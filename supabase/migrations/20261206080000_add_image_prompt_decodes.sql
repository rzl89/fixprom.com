-- ============================================================================
-- Migration: Add Image-to-Prompt Visual Decoder Cache & History Table
-- Created: 2026-12-06
-- Purpose: Deduplicate Vision LLM calls via (image_hash, analysis_depth),
--          persist 5-swatch HEX palettes + validated 6-layer JSON breakdowns,
--          and support per-user "Recent Decodes" history with strict RLS.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.image_prompt_decodes (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  image_hash text NOT NULL,
  analysis_depth text NOT NULL,
  aspect_ratio text DEFAULT '16:9'::text NOT NULL,
  dominant_colors jsonb DEFAULT '[]'::jsonb NOT NULL,
  decoded_layers jsonb NOT NULL,
  user_id uuid,
  hit_count integer DEFAULT 1 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT image_prompt_decodes_pkey PRIMARY KEY (id),
  CONSTRAINT image_prompt_decodes_depth_check CHECK (analysis_depth = ANY (ARRAY['standard'::text, 'cinema_pro'::text])),
  CONSTRAINT image_prompt_decodes_hash_depth_key UNIQUE (image_hash, analysis_depth),
  CONSTRAINT image_prompt_decodes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_image_prompt_decodes_hash
  ON public.image_prompt_decodes USING btree (image_hash);

CREATE INDEX IF NOT EXISTS idx_image_prompt_decodes_user_created
  ON public.image_prompt_decodes USING btree (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.image_prompt_decodes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own recent image decodes" ON public.image_prompt_decodes;
CREATE POLICY "Users can view their own recent image decodes"
  ON public.image_prompt_decodes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
