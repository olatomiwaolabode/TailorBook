alter table public."user"
  alter column id set default gen_random_uuid();

alter table public.session
  alter column id set default gen_random_uuid();

alter table public.account
  alter column id set default gen_random_uuid();

alter table public.verification
  alter column id set default gen_random_uuid();
