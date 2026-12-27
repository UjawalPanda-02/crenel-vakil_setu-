begin;
create role vakil_runtime nologin;
create schema vakil;
set local search_path = vakil, pg_catalog;

create table firms (id uuid primary key default gen_random_uuid(), name text not null);
-- One active firm per provider identity for the first pilot.
create table members (
 firm uuid references firms not null, id uuid default gen_random_uuid(),
 issuer text not null, subject text not null, active boolean not null default true,
 admin boolean not null default false, primary key(firm,id), unique(issuer,subject)
);
create table sessions (
 digest text primary key, firm uuid not null, member uuid not null, expires timestamptz not null,
 foreign key(firm,member) references members(firm,id)
);
create index on sessions(expires);
create table matters (
 firm uuid not null, id uuid not null, author uuid not null, actor uuid not null,
 request_key uuid not null, fingerprint text not null,
 name text not null check(length(name) between 1 and 200),
 court text not null, stage text not null, notes text not null, hearing date,
 revision int not null default 1, updated_at timestamptz not null default now(),
 primary key(firm,id), unique(firm,author,request_key),
 foreign key(firm,author) references members(firm,id),
 foreign key(firm,actor) references members(firm,id)
);
create table grants (
 firm uuid not null, matter uuid not null, member uuid not null,
 permission text not null check(permission in ('viewer','editor','reviewer')),
 primary key(firm,member,matter),
 foreign key(firm,member) references members(firm,id),
 foreign key(firm,matter) references matters(firm,id)
);
create table audit (
 firm uuid not null, actor uuid not null, matter uuid not null, revision int not null,
 occurred_at timestamptz not null default now(), primary key(firm,matter,revision),
 foreign key(firm,actor) references members(firm,id),
 foreign key(firm,matter) references matters(firm,id)
);
create function current_firm() returns uuid language sql stable as
$$ select nullif(current_setting('vakil.firm',true),'')::uuid $$;
create function current_member() returns uuid language sql stable as
$$ select nullif(current_setting('vakil.member',true),'')::uuid $$;
alter table grants enable row level security;
create policy own_access on grants for select using(firm=current_firm() and member=current_member());
alter table matters enable row level security;
create policy assigned on matters for select using(firm=current_firm() and exists(
 select from grants g where g.firm=matters.firm and g.matter=matters.id and g.member=current_member()
));
create policy edit on matters for update using(firm=current_firm() and exists(
 select from grants g where g.firm=matters.firm and g.matter=matters.id and g.member=current_member() and permission='editor'
)) with check(firm=current_firm() and actor=current_member());
create policy add on matters for insert with check(firm=current_firm() and author=current_member() and actor=current_member());

-- Attach the first grant and audit each revision inside the write transaction.
create function record_write() returns trigger language plpgsql security definer
set search_path = pg_catalog, vakil as $$
begin
 if TG_OP='INSERT' then
   insert into grants values(new.firm,new.id,new.author,'editor');
 end if;
 insert into audit(firm,actor,matter,revision) values(new.firm,new.actor,new.id,new.revision);
 return new;
end $$;
create trigger record_write after insert or update on matters for each row execute function record_write();

-- The application cannot enumerate membership or mint grants directly.
create function sign_in(provider text, identity_key text, token_hash text) returns boolean
language plpgsql security definer set search_path=pg_catalog,vakil as $$
begin
 delete from sessions where expires<=now();
 insert into sessions select token_hash,firm,id,now()+interval '4 hours' from members
 where active and issuer=provider and subject=identity_key;
 return found;
end $$;
create function identify(token_hash text) returns table("firmId" uuid,"userId" uuid,admin boolean)
language sql security definer set search_path=pg_catalog,vakil as $$
 select m.firm,m.id,m.admin from members m join sessions s on (m.firm,m.id)=(s.firm,s.member)
 where s.digest=token_hash and s.expires>now() and m.active for share of m,s
$$;
create function sign_out(token_hash text) returns void language sql security definer
set search_path=pg_catalog,vakil as $$ delete from sessions where digest=token_hash $$;
revoke all on all functions in schema vakil from public;
grant usage on schema vakil to vakil_runtime;
grant execute on all functions in schema vakil to vakil_runtime;
grant select on matters,grants to vakil_runtime;
grant insert(firm,id,author,actor,request_key,fingerprint,name,court,stage,notes,hearing),
 update(actor,name,court,stage,notes,hearing,revision,updated_at) on matters to vakil_runtime;
commit;
