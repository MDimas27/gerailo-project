-- 0038_wib_revoke.sql — Cycle B-1: view laporan berbasis WIB + REVOKE bank_accounts.
-- ACC: plans/W4-TRACK-B-DB.md (GATE PLAN 23 Des 2026, Cycle B-1).
-- Additive, forward-only; nol tabel/kolom/enum/RPC/trigger baru; nol sentuh jurnal.
-- 1) 3 view M7 (v_rekap_harian, v_arus_kas, v_pnl_bulan) mengelompokkan tanggal/bulan
--    berdasarkan WIB (Asia/Jakarta), bukan UTC sesi DB. Bentuk kolom/tipe/agregat/pin
--    akun IDENTIK dengan 0011:639 + 0015:8/37; security_invoker=true ditulis ulang
--    eksplisit (LESSONS #115-3) + REVOKE/GRANT diulang (postur sama).
--    Koreksi baca historis 00:00-07:00 WIB dinyatakan jujur di evidence/docs (LESSONS #92).
-- 2) REVOKE bank_accounts dari public/anon/service_role — celah default privileges
--    Supabase (LESSONS #74/#89); authenticated tetap select/insert/update RLS owner-only;
--    baca anon buyer tetap hanya via RPC SECURITY DEFINER get_public_order (0017).

-- ============ 1. v_rekap_harian berbasis WIB (menggantikan 0011:639) ============
create or replace view public.v_rekap_harian
with (security_invoker = true)
as
select
  jl.business_id,
  timezone('Asia/Jakarta', jl.tanggal)::date as tanggal,
  coalesce(sum(
    case when a.kode in ('4-4010', '4-4020') then jl.kredit - jl.debit else 0 end
  ), 0)::bigint as pendapatan,
  coalesce(sum(
    case when a.kode = '5-5010' then jl.debit - jl.kredit else 0 end
  ), 0)::bigint as hpp,
  (coalesce(sum(
    case when a.kode in ('4-4010', '4-4020') then jl.kredit - jl.debit else 0 end
  ), 0) - coalesce(sum(
    case when a.kode = '5-5010' then jl.debit - jl.kredit else 0 end
  ), 0))::bigint as laba_kotor,
  coalesce(sum(
    case when a.kode in ('1-1010', '1-1020') then jl.debit - jl.kredit else 0 end
  ), 0)::bigint as kas_masuk,
  coalesce(sum(
    case when a.kode = '1-1030' then jl.debit - jl.kredit else 0 end
  ), 0)::bigint as piutang,
  coalesce(sum(
    case when a.kode = '2-2010' then jl.kredit - jl.debit else 0 end
  ), 0)::bigint as uang_muka,
  coalesce(sum(
    case when a.kode in ('6-6010', '6-6020', '6-6030', '6-6040', '6-6050')
      then jl.debit - jl.kredit else 0 end
  ), 0)::bigint as beban
from public.journal_lines jl
join public.accounts a on a.id = jl.account_id
group by jl.business_id, timezone('Asia/Jakarta', jl.tanggal)::date;

revoke all on public.v_rekap_harian from public, anon;
grant select on public.v_rekap_harian to authenticated, service_role;

-- ============ 2. v_pnl_bulan berbasis WIB (menggantikan 0015:8 + edit 4-4030 di 0026:384) ============
create or replace view public.v_pnl_bulan
with (security_invoker = true)
as
select
  s.business_id,
  s.bulan,
  s.pendapatan,
  s.hpp,
  s.beban,
  (s.pendapatan - s.hpp)::bigint as laba_kotor
from (
  select
    jl.business_id,
    date_trunc('month', timezone('Asia/Jakarta', jl.tanggal))::date as bulan,
    coalesce(sum(
      case when a.kode in ('4-4010', '4-4020', '4-4030') then jl.kredit - jl.debit else 0 end
    ), 0)::bigint as pendapatan,
    coalesce(sum(
      case when a.kode = '5-5010' then jl.debit - jl.kredit else 0 end
    ), 0)::bigint as hpp,
    coalesce(sum(
      case when a.kode like '6-%' then jl.debit - jl.kredit else 0 end
    ), 0)::bigint as beban
  from public.journal_lines jl
  join public.accounts a on a.id = jl.account_id
  group by jl.business_id, date_trunc('month', timezone('Asia/Jakarta', jl.tanggal))::date
) s;

revoke all on public.v_pnl_bulan from public, anon;
grant select on public.v_pnl_bulan to authenticated, service_role;

-- ============ 3. v_arus_kas berbasis WIB (menggantikan 0015:37) ============
create or replace view public.v_arus_kas
with (security_invoker = true)
as
select
  jl.business_id,
  timezone('Asia/Jakarta', jl.tanggal)::date as tanggal,
  a.kode as akun_kode,
  a.nama as akun_nama,
  coalesce(sum(
    case when jl.debit > jl.kredit then jl.debit - jl.kredit else 0 end
  ), 0)::bigint as masuk,
  coalesce(sum(
    case when jl.kredit > jl.debit then jl.kredit - jl.debit else 0 end
  ), 0)::bigint as keluar
from public.journal_lines jl
join public.accounts a on a.id = jl.account_id
where a.kode in ('1-1010', '1-1020')
group by jl.business_id, timezone('Asia/Jakarta', jl.tanggal)::date, a.kode, a.nama;

revoke all on public.v_arus_kas from public, anon;
grant select on public.v_arus_kas to authenticated, service_role;

-- ============ 4. REVOKE bank_accounts (celah default privileges #74/#89) ============
-- 0017 hanya memberi grant ke authenticated, tetapi default privileges Supabase
-- membuat anon/service_role (dan DELETE untuk authenticated) ikut mendapat akses.
-- RED proof: has_table_privilege anon/service_role SELECT = true + throws_ok tidak
-- melempar + authenticated DELETE = true sebelum blok ini
-- (docs/evidence/bank-accounts-revoke/red-run/T1-0038-red.log).
revoke all on public.bank_accounts from public, anon, service_role, authenticated;
grant select, insert, update on public.bank_accounts to authenticated;
