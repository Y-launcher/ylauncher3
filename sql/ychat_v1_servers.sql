-- YChat v1.0: серверы и каналы (как в Discord): роли, инвайты, буст. Запускать после ychat_full.sql.
create table if not exists public.yc_guilds(id bigserial primary key,name text not null,icon text not null default '',
  owner bigint not null references public.yc_accounts(id) on delete cascade,inv text not null unique,created timestamptz not null default now());
create table if not exists public.yc_gmem(guild bigint not null references public.yc_guilds(id) on delete cascade,
  acc bigint not null references public.yc_accounts(id) on delete cascade,role text not null default 'member' check(role in('owner','admin','member')),
  joined timestamptz not null default now(),primary key(guild,acc));
create table if not exists public.yc_chan(id bigserial primary key,guild bigint not null references public.yc_guilds(id) on delete cascade,
  name text not null,topic text not null default '',created timestamptz not null default now());
create table if not exists public.yc_gmsg(id bigserial primary key,chan bigint not null references public.yc_chan(id) on delete cascade,
  src bigint not null references public.yc_accounts(id) on delete cascade,body text not null,ts timestamptz not null default now());
create index if not exists yc_gmsg_chan on public.yc_gmsg(chan,id);
create table if not exists public.yc_gboost(guild bigint not null references public.yc_guilds(id) on delete cascade,
  acc bigint not null references public.yc_accounts(id) on delete cascade,primary key(guild,acc));
do $$ declare t text; begin foreach t in array array['yc_guilds','yc_gmem','yc_chan','yc_gmsg','yc_gboost'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on table public.%I from public, anon, authenticated',t); end loop; end$$;

do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and (p.proname like 'sv\_%' or p.proname in('yc_role','yc_lvl')) loop execute 'drop function if exists '||r.f::text||' cascade'; end loop; end$$;

create function public.yc_role(g bigint,a bigint) returns text language sql stable security definer set search_path=public as $$
  select role from yc_gmem where guild=g and acc=a $$;
create function public.yc_lvl(g bigint) returns int language sql stable security definer set search_path=public as $$
  select case when n>=14 then 3 when n>=7 then 2 when n>=2 then 1 else 0 end from (select count(*) n from yc_gboost where guild=g) x $$;

create function public.sv_list(p_token text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token);
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  return jsonb_build_object('status','ok','guilds',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'icon',g.icon,
    'role',m.role,'inv',g.inv,'members',(select count(*) from yc_gmem where guild=g.id),'boosts',(select count(*) from yc_gboost where guild=g.id),
    'lvl',yc_lvl(g.id),'mine',exists(select 1 from yc_gboost where guild=g.id and acc=v),
    'chans',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'topic',c.topic) order by c.id) from yc_chan c where c.guild=g.id),'[]'::jsonb)) order by g.id)
    from yc_gmem m join yc_guilds g on g.id=m.guild where m.acc=v),'[]'::jsonb));
end$$;

create function public.sv_create(p_token text,p_name text,p_icon text default '') returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); g bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 30 or p_name ~ '[<>&"]' or length(coalesce(p_icon,''))>8 or coalesce(p_icon,'') ~ '[<>&"]' then return jsonb_build_object('status','invalid'); end if;
  if not yc_hit('svc:'||v,5,3600) or (select count(*) from yc_gmem where acc=v)>=30 then return jsonb_build_object('status','rate'); end if;
  insert into yc_guilds(name,icon,owner,inv) values(btrim(p_name),coalesce(p_icon,''),v,encode(gen_random_bytes(5),'hex')) returning id into g;
  insert into yc_gmem(guild,acc,role) values(g,v,'owner'); insert into yc_chan(guild,name,topic) values(g,'общий','Главный канал');
  return jsonb_build_object('status','ok','id',g);
end$$;

create function public.sv_join(p_token text,p_code text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); g bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if not yc_hit('svj:'||v,20,3600) then return jsonb_build_object('status','rate'); end if;
  select id into g from yc_guilds where inv=lower(btrim(coalesce(p_code,'')));
  if g is null then return jsonb_build_object('status','not_found'); end if;
  if (select count(*) from yc_gmem where guild=g)>=200 or (select count(*) from yc_gmem where acc=v)>=30 then return jsonb_build_object('status','limit'); end if;
  insert into yc_gmem(guild,acc) values(g,v) on conflict do nothing; return jsonb_build_object('status','ok','id',g);
end$$;

create function public.sv_leave(p_token text,p_guild bigint,p_delete boolean default false) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); r text;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  r:=yc_role(p_guild,v); if r is null then return jsonb_build_object('status','not_found'); end if;
  if p_delete then if r<>'owner' then return jsonb_build_object('status','denied'); end if; delete from yc_guilds where id=p_guild;
  else if r='owner' then return jsonb_build_object('status','denied'); end if; delete from yc_gmem where guild=p_guild and acc=v; delete from yc_gboost where guild=p_guild and acc=v; end if;
  return jsonb_build_object('status','ok');
end$$;

create function public.sv_chan_add(p_token text,p_guild bigint,p_name text,p_topic text default '') returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); n int;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if coalesce(yc_role(p_guild,v),'member')='member' then return jsonb_build_object('status','denied'); end if;
  if p_name is null or p_name !~ '^[^\s<>&"]{1,24}$' or length(coalesce(p_topic,''))>80 or coalesce(p_topic,'') ~ '[<>]' then return jsonb_build_object('status','invalid'); end if;
  select count(*) into n from yc_chan where guild=p_guild;
  if n>=5+5*yc_lvl(p_guild) then return jsonb_build_object('status','limit'); end if;   -- буст открывает больше каналов
  insert into yc_chan(guild,name,topic) values(p_guild,lower(p_name),coalesce(p_topic,'')); return jsonb_build_object('status','ok');
end$$;

create function public.sv_chan_del(p_token text,p_chan bigint) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); g bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  select guild into g from yc_chan where id=p_chan; if g is null then return jsonb_build_object('status','not_found'); end if;
  if coalesce(yc_role(g,v),'member')='member' or (select count(*) from yc_chan where guild=g)<=1 then return jsonb_build_object('status','denied'); end if;
  delete from yc_chan where id=p_chan; return jsonb_build_object('status','ok');
end$$;

create function public.sv_send(p_token text,p_chan bigint,p_body text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); g bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  select guild into g from yc_chan where id=p_chan;
  if g is null or yc_role(g,v) is null then return jsonb_build_object('status','not_found'); end if;
  if p_body is null or length(btrim(p_body)) not between 1 and 4000 then return jsonb_build_object('status','invalid'); end if;
  if not yc_hit('svm:'||v,40,60) then return jsonb_build_object('status','rate'); end if;
  insert into yc_gmsg(chan,src,body) values(p_chan,v,p_body); return jsonb_build_object('status','ok');
end$$;

create function public.sv_fetch(p_token text,p_chan bigint,p_after bigint default 0) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); g bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  select guild into g from yc_chan where id=p_chan;
  if g is null or yc_role(g,v) is null then return jsonb_build_object('status','not_found'); end if;
  return jsonb_build_object('status','ok','messages',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'nick',a.nick,'body',m.body,'at',extract(epoch from m.ts)::bigint) order by m.id)
    from (select * from yc_gmsg where chan=p_chan and id>coalesce(p_after,0) order by case when coalesce(p_after,0)>0 then id else -id end limit 100) m
    join yc_accounts a on a.id=m.src),'[]'::jsonb));
end$$;

create function public.sv_msg_del(p_token text,p_msg bigint) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); m yc_gmsg%rowtype; g bigint;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  select * into m from yc_gmsg where id=p_msg; select guild into g from yc_chan where id=m.chan;
  if m.id is null or (m.src<>v and coalesce(yc_role(g,v),'member')='member') then return jsonb_build_object('status','denied'); end if;
  delete from yc_gmsg where id=p_msg; return jsonb_build_object('status','ok');
end$$;

create function public.sv_members(p_token text,p_guild bigint) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token);
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if yc_role(p_guild,v) is null then return jsonb_build_object('status','not_found'); end if;
  return jsonb_build_object('status','ok','members',coalesce((select jsonb_agg(jsonb_build_object('nick',a.nick,'role',m.role,
    'boost',exists(select 1 from yc_gboost b where b.guild=p_guild and b.acc=a.id)) order by (m.role='owner') desc,(m.role='admin') desc,a.nick)
    from yc_gmem m join yc_accounts a on a.id=m.acc where m.guild=p_guild),'[]'::jsonb));
end$$;

create function public.sv_member_set(p_token text,p_guild bigint,p_nick text,p_action text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token); o bigint:=yc_nid(p_nick); mr text; tr text;
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  mr:=yc_role(p_guild,v); tr:=yc_role(p_guild,o);
  if o is null or tr is null or o=v or mr is null or mr='member' or tr='owner' then return jsonb_build_object('status','denied'); end if;
  if p_action='kick' then if tr='admin' and mr<>'owner' then return jsonb_build_object('status','denied'); end if;
    delete from yc_gmem where guild=p_guild and acc=o; delete from yc_gboost where guild=p_guild and acc=o;
  elsif p_action in('admin','member') and mr='owner' then update yc_gmem set role=p_action where guild=p_guild and acc=o;
  else return jsonb_build_object('status','denied'); end if;
  return jsonb_build_object('status','ok');
end$$;

create function public.sv_boost(p_token text,p_guild bigint,p_on boolean) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v bigint:=yc_auth(p_token);
begin
  if v is null then return jsonb_build_object('status','auth'); end if;
  if yc_role(p_guild,v) is null then return jsonb_build_object('status','not_found'); end if;
  if p_on then if (select count(*) from yc_gboost where acc=v)>=3 then return jsonb_build_object('status','limit'); end if;   -- 3 буста на аккаунт, бесплатно
    insert into yc_gboost(guild,acc) values(p_guild,v) on conflict do nothing;
  else delete from yc_gboost where guild=p_guild and acc=v; end if;
  return jsonb_build_object('status','ok');
end$$;

do $$ declare r record; begin for r in select p.oid::regprocedure f,p.proname n from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and (p.proname like 'sv\_%' or p.proname in('yc_role','yc_lvl')) loop
  execute 'revoke all on function '||r.f::text||' from public, anon, authenticated';
  if r.n like 'sv\_%' then execute 'grant execute on function '||r.f::text||' to anon, authenticated'; end if; end loop; end$$;
notify pgrst,'reload schema';
