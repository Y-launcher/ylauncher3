-- YChat v1.0: ответы, редактирование, удаление, реакции. Запускать ПОСЛЕ ychat_full.sql (данные не теряются).
alter table public.yc_msgs add column if not exists rp bigint;
alter table public.yc_msgs add column if not exists ed bigint not null default 0;
alter table public.yc_msgs add column if not exists del boolean not null default false;

create table if not exists public.yc_react(
  msg bigint not null references public.yc_msgs(id) on delete cascade,
  acc bigint not null references public.yc_accounts(id) on delete cascade,
  emo text not null, primary key(msg,acc,emo));
alter table public.yc_react enable row level security;
revoke all on table public.yc_react from public, anon, authenticated;

do $$ declare r record; begin
  for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in ('chat_send2','chat_edit','chat_delete','chat_react','chat_state','chat_fetch')
  loop execute 'drop function if exists '||r.f::text||' cascade'; end loop; end$$;

-- сообщения (теперь с ответом, пометкой «изменено» и удалением)
create function public.chat_fetch(p_token text,p_with text,p_after bigint default 0) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); o bigint; r jsonb;
begin
  if v is null then return jsonb_build_object('error','auth'); end if;
  o:=yc_nid(p_with);
  if o is null or not yc_isfr(v,o) then return jsonb_build_object('error','not_friends'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'mine',m.src=v,'body',case when m.del then '' else m.body end,
         'at',extract(epoch from m.ts)::bigint,'rp',m.rp,'ed',m.ed,'del',m.del) order by m.id),'[]'::jsonb)
    into r from (select * from yc_msgs
       where ((src=v and dst=o) or (src=o and dst=v)) and id>coalesce(p_after,0)
       order by case when coalesce(p_after,0)>0 then id else -id end limit 200) m;
  return jsonb_build_object('messages',r);
end$$;

create function public.chat_send2(p_token text,p_to text,p_body text,p_reply bigint default null) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); o bigint; nid bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  o:=yc_nid(p_to);
  if o is null then return jsonb_build_object('status','no_user'); end if;
  if p_body is null or length(p_body)<1 or length(p_body)>12000 then return jsonb_build_object('status','invalid'); end if;
  if not yc_isfr(v,o) or yc_isbl(o,v) then return jsonb_build_object('status','not_friends'); end if;
  if not yc_hit('msg:'||v,60,60) then return jsonb_build_object('status','rate'); end if;
  if p_reply is not null and not exists(select 1 from yc_msgs where id=p_reply and ((src=v and dst=o) or (src=o and dst=v))) then
    p_reply:=null; end if;
  insert into yc_msgs(src,dst,body,rp) values(v,o,p_body,p_reply) returning id into nid;
  return jsonb_build_object('status','ok','id',nid);
end$$;

create function public.chat_edit(p_token text,p_id bigint,p_body text) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token);
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if p_body is null or length(p_body)<1 or length(p_body)>12000 then return jsonb_build_object('status','invalid'); end if;
  if not yc_hit('edit:'||v,30,60) then return jsonb_build_object('status','rate'); end if;
  update yc_msgs set body=p_body,ed=extract(epoch from now())::bigint
   where id=p_id and src=v and not del and ts>now()-interval '48 hours';
  return jsonb_build_object('status',case when found then 'ok' else 'not_found' end);
end$$;

create function public.chat_delete(p_token text,p_id bigint) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token);
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if not yc_hit('del:'||v,60,60) then return jsonb_build_object('status','rate'); end if;
  update yc_msgs set body='',del=true where id=p_id and src=v and not del;
  if found then delete from yc_react where msg=p_id; end if;
  return jsonb_build_object('status',case when found then 'ok' else 'not_found' end);
end$$;

create function public.chat_react(p_token text,p_id bigint,p_emo text) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); m yc_msgs%rowtype; o bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if p_emo is null or length(p_emo)<1 or length(p_emo)>8 or p_emo ~ '[A-Za-z0-9<>&"'']' then return jsonb_build_object('status','invalid'); end if;
  if not yc_hit('rx:'||v,120,60) then return jsonb_build_object('status','rate'); end if;
  select * into m from yc_msgs where id=p_id and not del and (src=v or dst=v);
  if not found then return jsonb_build_object('status','not_found'); end if;
  o:=case when m.src=v then m.dst else m.src end;
  if not yc_isfr(v,o) or yc_isbl(o,v) then return jsonb_build_object('status','not_friends'); end if;
  delete from yc_react where msg=p_id and acc=v and emo=p_emo;
  if not found then
    if (select count(*) from yc_react where msg=p_id and acc=v)>=3 then return jsonb_build_object('status','rate'); end if;
    insert into yc_react(msg,acc,emo) values(p_id,v,p_emo);
  end if;
  return jsonb_build_object('status','ok');
end$$;

-- изменения за последние 200 сообщений диалога: правки, удаления, реакции (клиент опрашивает вместе с сообщениями)
create function public.chat_state(p_token text,p_with text) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); o bigint; r jsonb;
begin
  if v is null then return jsonb_build_object('error','auth'); end if;
  o:=yc_nid(p_with);
  if o is null or not yc_isfr(v,o) then return jsonb_build_object('error','not_friends'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'ed',m.ed,'del',m.del,
      'body',case when m.ed>0 and not m.del then m.body end,
      're',coalesce((select jsonb_agg(jsonb_build_object('e',x.emo,'n',x.n,'m',x.me) order by x.emo)
            from (select emo,count(*) n,bool_or(acc=v) me from yc_react where msg=m.id group by emo) x),'[]'::jsonb))),'[]'::jsonb)
   into r from (select * from yc_msgs where (src=v and dst=o) or (src=o and dst=v) order by id desc limit 200) m;
  return jsonb_build_object('items',r);
end$$;

do $$ declare r record; begin
  for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in ('chat_send2','chat_edit','chat_delete','chat_react','chat_state','chat_fetch') loop
    execute 'revoke all on function '||r.f::text||' from public';
    execute 'grant execute on function '||r.f::text||' to anon, authenticated';
  end loop; end$$;
notify pgrst,'reload schema';
