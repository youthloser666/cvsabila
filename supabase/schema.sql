-- CV. Sabila Multi Kreasindo - Cloud Schema & 2-Step Auth PIN RPCs
-- Execute this script in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User Security PINs (Step 2 of 2-Step Auth)
-- Direct table access is locked down by RLS; clients only call SECURITY DEFINER RPCs.
CREATE TABLE IF NOT EXISTS public.user_pins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  pin_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_pins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_user_pin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_pins
    WHERE user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.set_user_pin(p_username text, p_pin text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_pin text := trim(COALESCE(p_pin, ''));
  v_clean_user text := lower(trim(COALESCE(p_username, 'user')));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_clean_pin !~ '^\d{4,8}$' THEN
    RAISE EXCEPTION 'PIN must be 4 to 8 numeric digits';
  END IF;

  INSERT INTO public.user_pins (user_id, username, pin_hash, updated_at)
  VALUES (
    v_uid,
    v_clean_user,
    extensions.crypt(v_clean_pin, extensions.gen_salt('bf')),
    now()
  )
  ON CONFLICT (user_id) DO UPDATE
  SET
    username = EXCLUDED.username,
    pin_hash = EXCLUDED.pin_hash,
    updated_at = now();

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_user_pin(p_pin text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_pin text := trim(COALESCE(p_pin, ''));
  v_hash text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  SELECT pin_hash INTO v_hash
  FROM public.user_pins
  WHERE user_id = v_uid;

  IF v_hash IS NULL THEN
    RETURN false;
  END IF;

  RETURN (v_hash = extensions.crypt(v_clean_pin, v_hash));
END;
$$;

REVOKE ALL ON FUNCTION public.has_user_pin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_user_pin(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.verify_user_pin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_user_pin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_pin(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_user_pin(text) TO authenticated;

-- 2. Company Profiles
CREATE TABLE IF NOT EXISTS public.company_profiles (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.company_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "authenticated_all_company_profiles" ON public.company_profiles;
CREATE POLICY "authenticated_all_company_profiles"
  ON public.company_profiles
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 3. Master Product Catalog
CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY,
  code text NOT NULL,
  description text NOT NULL,
  colour text NOT NULL,
  dim_dia numeric,
  dim_l numeric,
  dim_w numeric,
  dim_h numeric,
  price_idr numeric NOT NULL DEFAULT 0,
  price_usd numeric,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "authenticated_all_products" ON public.products;
CREATE POLICY "authenticated_all_products"
  ON public.products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 4. Invoice History
CREATE TABLE IF NOT EXISTS public.invoices (
  id text PRIMARY KEY,
  invoice_number text NOT NULL,
  issue_date text,
  consignee_name text,
  grand_total numeric,
  currency text DEFAULT 'IDR',
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "authenticated_all_invoices" ON public.invoices;
CREATE POLICY "authenticated_all_invoices"
  ON public.invoices
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 5. Purchase Order (PO) History
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id text PRIMARY KEY,
  po_number text NOT NULL,
  date_of_issued text,
  vendor_name text,
  total_order numeric,
  currency text DEFAULT 'IDR',
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "authenticated_all_purchase_orders" ON public.purchase_orders;
CREATE POLICY "authenticated_all_purchase_orders"
  ON public.purchase_orders
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
