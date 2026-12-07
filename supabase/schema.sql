-- BDE Platinium : schéma + règles d'accès (RLS)
-- Principe : chacun lit tout (sauf trésorerie/RH), modifie seulement son pôle ; admins = tout.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null default '',
  pole_demande text,
  pole text check (pole in ('soiree','evenementiel','partenariat','communication','vie-etudiante')),
  is_admin boolean not null default false,
  valide boolean not null default false,
  created_at timestamptz not null default now()
);

-- Profil créé automatiquement à l'inscription (nom + pôle demandé)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nom, pole_demande)
  values (new.id, coalesce(new.raw_user_meta_data->>'nom',''), new.raw_user_meta_data->>'pole');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fonctions d'aide (security definer pour éviter la récursion RLS)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select valide or is_admin from public.profiles where id = auth.uid()), false) $$;
create or replace function public.my_pole() returns text
language sql stable security definer set search_path = '' as $$
  select pole from public.profiles where id = auth.uid() and valide $$;
create or replace function public.can_edit(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or (p is not null and p = public.my_pole()) $$;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null, pole text not null, date date not null, time text, place text,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null, event_id uuid references public.events(id) on delete cascade,
  pole text not null, due date not null, done boolean not null default false,
  done_at timestamptz, owner text,
  created_at timestamptz not null default now()
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  subject text not null, date date not null, time text, network text, status text not null default 'afaire',
  created_at timestamptz not null default now()
);
create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(text) <= 400), kind text not null default 'idee', pole text,
  author uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.idea_votes (
  idea_id uuid references public.ideas(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  primary key (idea_id, user_id)
);
create table public.fin_lignes (
  id uuid primary key default gen_random_uuid(),
  label text not null, type text not null check (type in ('recette','depense')),
  amount numeric(10,2) not null, date date not null, pole text,
  created_at timestamptz not null default now()
);
create table public.rh_membres (
  id uuid primary key default gen_random_uuid(),
  name text not null, pole text, role text, presence int default 100, cotisation boolean default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.tasks enable row level security;
alter table public.posts enable row level security;
alter table public.ideas enable row level security;
alter table public.idea_votes enable row level security;
alter table public.fin_lignes enable row level security;
alter table public.rh_membres enable row level security;

-- Profils : chacun voit le sien, les membres validés voient l'équipe ; seuls les admins modifient
create policy "profil lu" on public.profiles for select to authenticated using (id = auth.uid() or public.is_member());
create policy "profil admin" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Pôles : lecture pour tous les membres validés, écriture pour son pôle ou admin
create policy "events lus" on public.events for select to authenticated using (public.is_member());
create policy "events ajout" on public.events for insert to authenticated with check (public.can_edit(pole));
create policy "events modif" on public.events for update to authenticated using (public.can_edit(pole)) with check (public.can_edit(pole));
create policy "events suppr" on public.events for delete to authenticated using (public.can_edit(pole));

create policy "tasks lues" on public.tasks for select to authenticated using (public.is_member());
create or replace function public.task_ok(p text, ev uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_edit(p) and (ev is null or exists (select 1 from public.events e where e.id = ev and e.pole = p)) $$;
create policy "tasks ajout" on public.tasks for insert to authenticated with check (public.task_ok(pole, event_id));
create policy "tasks modif" on public.tasks for update to authenticated using (public.can_edit(pole)) with check (public.task_ok(pole, event_id));
create policy "tasks suppr" on public.tasks for delete to authenticated using (public.can_edit(pole));

create policy "posts lus" on public.posts for select to authenticated using (public.is_member());
create policy "posts ajout" on public.posts for insert to authenticated with check (public.can_edit('communication'));
create policy "posts modif" on public.posts for update to authenticated using (public.can_edit('communication')) with check (public.can_edit('communication'));
create policy "posts suppr" on public.posts for delete to authenticated using (public.can_edit('communication'));

-- Boîte à idées : ouverte à tous les membres validés
create policy "idees lues" on public.ideas for select to authenticated using (public.is_member());
create policy "idees ajout" on public.ideas for insert to authenticated with check (public.is_member() and author = auth.uid());
create policy "idees suppr" on public.ideas for delete to authenticated using (public.is_admin());
create policy "votes lus" on public.idea_votes for select to authenticated using (public.is_member());
create policy "votes ajout" on public.idea_votes for insert to authenticated with check (public.is_member() and user_id = auth.uid());
create policy "votes suppr" on public.idea_votes for delete to authenticated using (user_id = auth.uid());

-- Trésorerie et RH : admins uniquement
create policy "fin admin" on public.fin_lignes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "rh admin" on public.rh_membres for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Pas d'accès anonyme
revoke all on all tables in schema public from anon;

-- Avis 👍/👎 sur les idées : un avis par appareil (les comptes sont partagés)
create table public.idea_avis (
  idea_id uuid not null references public.ideas(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 64),
  avis smallint not null check (avis in (-1, 1)),
  user_id uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (idea_id, device)
);
alter table public.idea_avis enable row level security;
revoke all on public.idea_avis from anon;
grant select, insert, update, delete on public.idea_avis to authenticated;
create policy "avis lus" on public.idea_avis for select to authenticated using (public.is_member());
create policy "avis ajout" on public.idea_avis for insert to authenticated with check (public.is_member());
create policy "avis modif" on public.idea_avis for update to authenticated using (public.is_member()) with check (public.is_member());
create policy "avis suppr" on public.idea_avis for delete to authenticated using (public.is_member());

-- RDV président (tables bde_dispos / bde_rdv créées par l'app RDV) : lecture des RDV pour l'admin
create policy "rdv lisibles par admin" on public.bde_rdv for select to authenticated using (public.is_admin());

-- Sécurité (7/12) : limites de longueur et valeurs autorisées
alter table public.events add constraint events_title_len check (char_length(title) between 1 and 120),
  add constraint events_place_len check (place is null or char_length(place) <= 120),
  add constraint events_time_fmt check (time is null or time = '' or time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  add constraint events_pole_ok check (pole in ('soiree','evenementiel','partenariat','communication','vie-etudiante'));
alter table public.tasks add constraint tasks_title_len check (char_length(title) between 1 and 120),
  add constraint tasks_owner_len check (owner is null or char_length(owner) <= 60),
  add constraint tasks_pole_ok check (pole in ('soiree','evenementiel','partenariat','communication','vie-etudiante'));
alter table public.posts add constraint posts_subject_len check (char_length(subject) between 1 and 140),
  add constraint posts_network_len check (network is null or char_length(network) <= 40),
  add constraint posts_status_ok check (status is null or status in ('afaire','pret','publie')),
  add constraint posts_time_fmt check (time is null or time = '' or time ~ '^[0-2][0-9]:[0-5][0-9]$');
alter table public.ideas add constraint ideas_kind_ok check (kind is null or kind in ('idee','question')),
  add constraint ideas_pole_ok check (pole is null or pole in ('soiree','evenementiel','partenariat','communication','vie-etudiante')),
  add constraint ideas_text_min check (char_length(text) >= 1);
alter table public.fin_lignes add constraint fin_label_len check (char_length(label) between 1 and 120),
  add constraint fin_amount_ok check (amount >= 0 and amount < 1000000),
  add constraint fin_pole_ok check (pole is null or pole in ('soiree','evenementiel','partenariat','communication','vie-etudiante'));
alter table public.profiles add constraint profiles_nom_len check (char_length(nom) <= 80);

-- RDV : réservation seulement depuis un compte de la plateforme (vérifié dans la fonction bde-reserver), plus rien d'ouvert au public
alter table public.bde_rdv add column if not exists booked_by uuid references auth.users(id) on delete set null;
create index if not exists bde_rdv_booked_by_created on public.bde_rdv (booked_by, created_at);
revoke execute on function public.bde_creneaux_pris(timestamptz, timestamptz) from anon, public;
revoke select on public.bde_dispos from anon;
alter policy "dispos lisibles par tous" on public.bde_dispos to authenticated using (public.is_member());
