-- 0027_saldo_akun.sql — Saldo Operasional: view saldo per akun Kas/Bank.
-- ACC founder 9 Des 2026 (GATE PREP N1-N3 + GATE PLAN: toggle SEMUA angka
-- saldo, nama COA, koreksi urutan RED anti-overtake #114-4).
-- Kontrak: plans/W4-0027-SALDO.md + rules/01 §4 + HARD-RULES #1/#4.
-- ADDITIVE: view SAJA (tanpa kolom/tabel/fungsi baru); saldo = net
-- debit − kredit atas journal_lines → reversi otomatis terhitung; T13
-- (Tambah Modal) ikut saldo Kas per SSoT v2.4 N4 (hero = arus kas
-- termasuk financing, bukan angka pendapatan).
-- security_invoker = on (RLS mengikuti; pola 0015) + left join → setiap
-- usaha SELALU 2 baris (saldo 0 bila belum ada pergerakan).
-- Rollback: drop view (view tanpa data; nol entri jurnal).

create or replace view public.v_saldo_akun
with (security_invoker = true)
as
select
  a.business_id,
  a.kode as akun_kode,
  a.nama as akun_nama,
  coalesce(sum(jl.debit - jl.kredit), 0)::bigint as saldo
from public.accounts a
left join public.journal_lines jl
  on jl.account_id = a.id and jl.business_id = a.business_id
where a.kode in ('1-1010', '1-1020')
group by a.business_id, a.kode, a.nama;

revoke all on public.v_saldo_akun from public, anon;
grant select on public.v_saldo_akun to authenticated, service_role;
