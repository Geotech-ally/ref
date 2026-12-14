-- Testing-only admin account.
-- Remove this migration from production deployments or replace the credentials.

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values (
  '11111111-1111-4111-8111-111111111111',
  'authenticated',
  'authenticated',
  'admin@gmail.com',
  crypt('Akoo254#', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do update set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
) values (
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  '{"sub":"11111111-1111-4111-8111-111111111111","email":"admin@gmail.com"}'::jsonb,
  'email',
  '11111111-1111-4111-8111-111111111111',
  now(),
  now(),
  now()
)
on conflict (provider_id, provider) do update set
  identity_data = excluded.identity_data,
  last_sign_in_at = excluded.last_sign_in_at,
  updated_at = now();

insert into profiles (
  id, role, full_name, professional_title, short_bio, long_bio,
  location, email, github_url, linkedin_url, is_available
) values (
  '11111111-1111-4111-8111-111111111111',
  'admin',
  'Geoffrey Akoo',
  'Full-Stack Developer & Cybersecurity Analyst',
  'I build web applications and network infrastructure, and I approach both with a security-first mindset.',
  'With over three years of experience in the technology industry, I specialize in creating comprehensive digital solutions that bridge the gap between business needs and technical implementation. My expertise spans web development, network engineering and IT consulting.',
  'Nakuru, Kenya',
  'admin@gmail.com',
  'https://github.com/Geotech-ally',
  'https://www.linkedin.com/in/geoffrey-akoo',
  true
)
on conflict (id) do update set
  role = excluded.role,
  full_name = excluded.full_name,
  professional_title = excluded.professional_title,
  short_bio = excluded.short_bio,
  long_bio = excluded.long_bio,
  location = excluded.location,
  email = excluded.email,
  github_url = excluded.github_url,
  linkedin_url = excluded.linkedin_url,
  is_available = excluded.is_available,
  updated_at = now();
