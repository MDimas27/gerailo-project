-- RED probe pra-migrasi 0033 (read-only terhadap data: seluruh transaksi ROLLBACK).
-- Membuktikan guard whitelist JENIS_USAHA_TIDAK_VALID BELUM ADA sebelum 0033:
-- create_business dengan p_jenis='ngawur' DITERIMA (assertion pgTAP PT8 akan MERAH).
BEGIN;

SELECT CASE
  WHEN pg_get_functiondef('public.create_business(text,text,text)'::regprocedure)
       LIKE '%''campur''%'
  THEN 'PRA_0033_CHECK: whitelist jenis 0033 (campur) SUDAH ADA (migrasi sudah terpasang)'
  ELSE 'PRA_0033_CHECK: whitelist jenis 0033 BELUM ADA (kondisi RED diharapkan)'
END AS pra_cek;

DO $$
DECLARE
  v_owner uuid;
  v_biz uuid;
  v_jenis text;
  v_ditolak boolean := false;
BEGIN
  SELECT owner_id INTO v_owner FROM public.businesses LIMIT 1;
  IF v_owner IS NULL THEN
    RAISE NOTICE 'RED_PROBE: tidak ada baris businesses untuk fixture (SKIP)';
    RETURN;
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_owner, 'role', 'authenticated')::text,
    true
  );

  BEGIN
    v_biz := public.create_business('Probe RED 0033', 'ngawur', 'TRANSFER');
    SELECT jenis INTO v_jenis FROM public.businesses WHERE id = v_biz;
    RAISE NOTICE 'RED_PROBE: create_business(p_jenis=ngawur) DITERIMA; businesses.jenis=% -> PT8 throws_ok 22023 akan GAGAL sebelum 0033', v_jenis;
  EXCEPTION WHEN OTHERS THEN
    v_ditolak := true;
    RAISE NOTICE 'RED_PROBE: create_business(p_jenis=ngawur) DITOLAK: % (%)', SQLERRM, SQLSTATE;
  END;

  IF v_ditolak THEN
    RAISE NOTICE 'RED_PROBE_TIDAK_TERBUKTI: nilai ngawur sudah ditolak sebelum 0033';
  END IF;
END $$;

ROLLBACK;
