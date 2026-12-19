-- A verified quote UUID can reserve exactly one paid MCP render.
CREATE OR REPLACE FUNCTION public.settle_mcp_storyboard_render(
  p_user_id uuid,
  p_quote_id uuid,
  p_operation text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  bal integer;
  original public.credit_transactions%ROWTYPE;
  charge constant integer := 15;
BEGIN
  IF p_user_id IS NULL OR p_quote_id IS NULL OR p_operation IS NULL
      OR p_operation NOT IN ('reserve', 'refund') THEN
    RETURN jsonb_build_object('success', false, 'error', 'INVALID_OPERATION');
  END IF;

  SELECT credits_balance INTO bal FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF bal IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'USER_NOT_FOUND');
  END IF;

  SELECT * INTO original FROM public.credit_transactions WHERE id = p_quote_id;
  IF p_operation = 'reserve' THEN
    IF FOUND THEN
      RETURN jsonb_build_object('success', false, 'error', 'QUOTE_ALREADY_USED');
    END IF;
    IF bal < charge THEN
      RETURN jsonb_build_object('success', false, 'error', 'INSUFFICIENT_CREDITS');
    END IF;
    bal := bal - charge;
    INSERT INTO public.credit_transactions (id, user_id, amount, balance_after, action_type, description, metadata)
      VALUES (p_quote_id, p_user_id, -charge, bal, 'mcp_render_storyboard_image',
              'Render gambar storyboard MCP (15 kredit)', jsonb_build_object('source', 'mcp', 'refunded', false));
  ELSE
    IF NOT FOUND OR original.user_id <> p_user_id OR original.action_type <> 'mcp_render_storyboard_image'
        OR original.amount <> -charge THEN
      RETURN jsonb_build_object('success', false, 'error', 'RESERVATION_NOT_FOUND');
    END IF;
    IF original.metadata ->> 'refunded' = 'true' THEN
      RETURN jsonb_build_object('success', true, 'balance', bal);
    END IF;
    bal := bal + charge;
    UPDATE public.credit_transactions SET metadata = metadata || '{"refunded":true}'::jsonb WHERE id = p_quote_id;
    INSERT INTO public.credit_transactions (user_id, amount, balance_after, action_type, description, metadata)
      VALUES (p_user_id, charge, bal, 'mcp_render_storyboard_refund',
              'Pengembalian kredit render storyboard MCP', jsonb_build_object('quote_id', p_quote_id));
  END IF;
  UPDATE public.profiles SET credits_balance = bal, updated_at = now() WHERE id = p_user_id;
  RETURN jsonb_build_object('success', true, 'balance', bal);
END;
$$;

REVOKE ALL ON FUNCTION public.settle_mcp_storyboard_render(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_mcp_storyboard_render(uuid, uuid, text) TO service_role;
