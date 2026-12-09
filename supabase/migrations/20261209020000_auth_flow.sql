-- "Continue with email" flow: tells the login form whether an email already has an account
-- and how it signs in, so it can show the password step or the sign-up step.
create or replace function public.email_status(p_email text)
returns text
language sql stable security definer set search_path = public, auth as $$
  select case
    when u.id is null then 'new'
    when coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'email'
      or coalesce(u.raw_app_meta_data ->> 'provider', '') = 'email' then 'password'
    else 'google'
  end
  from (select 1) x
  left join auth.users u on lower(u.email) = lower(trim(p_email));
$$;
revoke all on function public.email_status(text) from public;
grant execute on function public.email_status(text) to anon, authenticated;
