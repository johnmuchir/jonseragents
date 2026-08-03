-- RLS policies for tenant self-onboarding

-- 1. Allow authenticated users to insert their own tenant record
drop policy if exists "Tenant can insert own profile" on public.tenants;
create policy "Tenant can insert own profile"
  on public.tenants for insert
  with check (auth.uid() = user_id);

-- 2. Allow authenticated users to update their own tenant record
drop policy if exists "Tenant can update own profile" on public.tenants;
create policy "Tenant can update own profile"
  on public.tenants for update
  using (auth.uid() = user_id);

-- 3. Allow authenticated users to update a vacant unit to occupied
drop policy if exists "Tenant can update vacant unit for checkin" on public.units;
create policy "Tenant can update vacant unit for checkin"
  on public.units for update
  using (status = 'Vacant')
  with check (status = 'Occupied');

-- 4. Allow authenticated users to create a lease linked to their tenant record
drop policy if exists "Tenant can insert own leases" on public.leases;
create policy "Tenant can insert own leases"
  on public.leases for insert
  with check (
    exists (
      select 1 from public.tenants t
      where t.id = tenant_id and t.user_id = auth.uid()
    )
  );
