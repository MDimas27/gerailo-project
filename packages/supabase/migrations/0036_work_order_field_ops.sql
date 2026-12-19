-- 0036_work_order_field_ops.sql — Fase 7 Work Order: RPC update_work_progress
-- (progress_note, transisi status non-jurnal, checklist dinamis add/rename/toggle/
-- delete, register metadata foto before/progress/after dengan validasi path/tipe).
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026) + Blueprint v2.9.
-- Additive: hanya menambah fungsi RPC; tabel/policy existing tidak disentuh.
-- Koreksi mundur completed->in_progress (dengan reversal Tj2/Tj3) di 0037.
begin;

create or replace function public.update_work_progress(
  p_work_order_id uuid,
  p_status text default null,
  p_progress_note text default null,
  p_checklist jsonb default null,
  p_photos jsonb default null,
  p_target_date date default null,
  p_target_time time default null,
  p_payment_status text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_status public.work_order_status;
  v_is_admin boolean;
  v_is_tech boolean;
  v_new_status public.work_order_status := null;
  v_new_payment public.payment_status := null;
  v_note text;
  v_op jsonb;
  v_action text;
  v_title text;
  v_item_id uuid;
  v_order integer;
  v_custom boolean;
  v_done boolean;
  v_photo jsonb;
  v_type_text text;
  v_type public.photo_type;
  v_path text;
  v_caption text;
  v_parts text[];
  v_paid bigint;
begin
  if v_uid is null then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  select business_id, status into v_business, v_status
  from public.work_orders
  where id = p_work_order_id
  for update;

  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;

  v_is_admin := public._work_is_owner_admin(v_business);
  v_is_tech := public._work_is_assigned_technician(p_work_order_id);

  if not v_is_admin and not v_is_tech then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  -- Pada 0036 work order completed terkunci; koreksi mundur ada di 0037.
  if v_status = 'completed'::public.work_order_status then
    raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
  end if;

  -- Teknisi tidak boleh mengubah target jadwal atau status pembayaran.
  if not v_is_admin then
    if p_target_date is not null or p_target_time is not null
       or p_payment_status is not null then
      raise exception 'AKSES_DITOLAK' using errcode = '42501';
    end if;
  end if;

  -- ============ Transisi status (non-jurnal) ============
  if p_status is not null then
    if p_status not in ('survey', 'scheduled', 'in_progress', 'completed') then
      raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
    end if;

    if v_is_admin then
      if p_status = 'completed' then
        raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
      end if;

      if not (
        (v_status = 'scheduled'::public.work_order_status
          and p_status in ('scheduled', 'in_progress'))
        or (v_status = 'in_progress'::public.work_order_status
          and p_status in ('scheduled', 'in_progress'))
        or (v_status = 'survey'::public.work_order_status and p_status = 'survey')
      ) then
        raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
      end if;
    else
      -- Teknisi assigned: hanya menuju/menetapkan in_progress dari scheduled/in_progress.
      if p_status <> 'in_progress' then
        raise exception 'AKSES_DITOLAK' using errcode = '42501';
      end if;
      if v_status not in ('scheduled'::public.work_order_status, 'in_progress'::public.work_order_status) then
        raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
      end if;
    end if;

    v_new_status := p_status::public.work_order_status;
  end if;

  -- ============ Progress note ============
  if p_progress_note is not null then
    v_note := nullif(btrim(p_progress_note), '');
    if char_length(coalesce(v_note, '')) > 500 then
      raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
    end if;
  end if;

  -- ============ Payment status manual owner (pending/unpaid; cache) ============
  if p_payment_status is not null then
    if p_payment_status not in ('pending', 'unpaid') then
      raise exception 'STATUS_PEMBAYARAN_TIDAK_VALID' using errcode = '22023';
    end if;
    select coalesce(sum(wp.amount), 0)::bigint into v_paid
    from public.work_payments wp
    where wp.work_order_id = p_work_order_id
      and wp.type in ('dp', 'payment');
    if v_paid <> 0 then
      raise exception 'STATUS_PEMBAYARAN_TIDAK_VALID' using errcode = '22023';
    end if;
    v_new_payment := p_payment_status::public.payment_status;
  end if;

  -- ============ Checklist ops (atomik) ============
  if p_checklist is not null and p_checklist <> 'null'::jsonb then
    if jsonb_typeof(p_checklist) <> 'array' then
      raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
    end if;

    for v_op in select value from jsonb_array_elements(p_checklist) loop
      if jsonb_typeof(v_op) <> 'object' then
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;

      v_action := v_op->>'action';
      if v_action is null then
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;

      if v_action = 'add' then
        v_title := btrim(coalesce(v_op->>'title', ''));
        if char_length(v_title) < 1 or char_length(v_title) > 160 then
          raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
        end if;

        v_custom := true;
        if v_op ? 'is_custom' and v_op->'is_custom' <> 'null'::jsonb then
          if jsonb_typeof(v_op->'is_custom') <> 'boolean' then
            raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
          end if;
          v_custom := (v_op->>'is_custom')::boolean;
        end if;

        select coalesce(max(c.order_index) + 1, 0) into v_order
        from public.work_checklists c
        where c.work_order_id = p_work_order_id;

        insert into public.work_checklists (work_order_id, title, is_custom, order_index)
        values (p_work_order_id, v_title, v_custom, v_order);

      elsif v_action in ('toggle', 'rename', 'delete') then
        if v_op->>'id' is null then
          raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
        end if;

        select c.id into v_item_id
        from public.work_checklists c
        where c.id::text = (v_op->>'id')
          and c.work_order_id = p_work_order_id;

        if v_item_id is null then
          raise exception 'CHECKLIST_TIDAK_DITEMUKAN' using errcode = '22023';
        end if;

        if v_action = 'toggle' then
          if v_op->'is_done' is null or jsonb_typeof(v_op->'is_done') <> 'boolean' then
            raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
          end if;
          v_done := (v_op->>'is_done')::boolean;
          update public.work_checklists
          set is_done = v_done,
              done_at = case when v_done then now() else null end,
              done_by = case when v_done then v_uid else null end
          where id = v_item_id;

        elsif v_action = 'rename' then
          v_title := btrim(coalesce(v_op->>'title', ''));
          if char_length(v_title) < 1 or char_length(v_title) > 160 then
            raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
          end if;
          update public.work_checklists
          set title = v_title
          where id = v_item_id;

        else
          delete from public.work_checklists where id = v_item_id;
        end if;

      else
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;
    end loop;
  end if;

  -- ============ Foto: register metadata (file sudah diunggah ke bucket privat) ============
  if p_photos is not null and p_photos <> 'null'::jsonb then
    if jsonb_typeof(p_photos) <> 'array' then
      raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
    end if;

    for v_photo in select value from jsonb_array_elements(p_photos) loop
      if jsonb_typeof(v_photo) <> 'object' then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;

      v_type_text := v_photo->>'type';
      if v_type_text is null
         or v_type_text not in ('before', 'progress', 'after') then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      v_type := v_type_text::public.photo_type;

      v_path := v_photo->>'storage_path';
      if v_path is null or char_length(v_path) > 300 then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;

      v_parts := string_to_array(v_path, '/');
      if array_length(v_parts, 1) <> 3 then
        raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      if v_parts[1] <> v_business::text or v_parts[2] <> p_work_order_id::text then
        raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      if v_parts[3] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$' then
        raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
      end if;

      v_caption := nullif(btrim(coalesce(v_photo->>'caption', '')), '');
      if v_caption is not null and char_length(v_caption) > 200 then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;

      insert into public.work_photos (
        work_order_id, type, storage_path, caption, uploaded_by
      )
      values (p_work_order_id, v_type, v_path, v_caption, v_uid);
    end loop;
  end if;

  -- ============ Update work order (trigger updated_at) ============
  update public.work_orders
  set status = coalesce(v_new_status, status),
      progress_note = case when p_progress_note is not null then v_note else progress_note end,
      target_date = case when p_target_date is not null then p_target_date else target_date end,
      target_time = case when p_target_time is not null then p_target_time else target_time end,
      payment_status = coalesce(v_new_payment, payment_status)
  where id = p_work_order_id;

  return jsonb_build_object(
    'id', p_work_order_id,
    'status', (select wo.status::text from public.work_orders wo where wo.id = p_work_order_id),
    'progress_note', (select wo.progress_note from public.work_orders wo where wo.id = p_work_order_id),
    'proof_submitted_at', (select wo.proof_submitted_at from public.work_orders wo where wo.id = p_work_order_id),
    'completed_at', (select wo.completed_at from public.work_orders wo where wo.id = p_work_order_id),
    'checklist', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'title', c.title,
          'is_custom', c.is_custom,
          'order_index', c.order_index,
          'is_done', c.is_done,
          'done_at', c.done_at,
          'done_by', c.done_by
        ) order by c.order_index, c.created_at
      )
      from public.work_checklists c
      where c.work_order_id = p_work_order_id
    ), '[]'::jsonb),
    'photos', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', ph.id,
          'type', ph.type,
          'storage_path', ph.storage_path,
          'caption', ph.caption,
          'uploaded_at', ph.uploaded_at,
          'uploaded_by', ph.uploaded_by
        ) order by ph.uploaded_at, ph.id
      )
      from public.work_photos ph
      where ph.work_order_id = p_work_order_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.update_work_progress(
  uuid, text, text, jsonb, jsonb, date, time, text
) from public, anon, service_role;
grant execute on function public.update_work_progress(
  uuid, text, text, jsonb, jsonb, date, time, text
) to authenticated;

comment on function public.update_work_progress(
  uuid, text, text, jsonb, jsonb, date, time, text
) is
  'Fase 7 Work Order: update progress_note/status non-jurnal/checklist ops/register metadata foto; guard assigned teknisi atau owner/admin.';

commit;
