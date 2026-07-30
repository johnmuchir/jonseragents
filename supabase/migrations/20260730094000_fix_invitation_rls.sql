-- Drop existing select policy on invitations
DROP POLICY IF EXISTS "Public view pending invitations by email/token" ON public.invitations;

-- Create updated select policy that allows viewing pending invitations OR own accepted invitation
CREATE POLICY "Public view pending invitations or own invitation"
  ON public.invitations FOR SELECT
  USING (
    status = 'pending' 
    OR email = auth.jwt() ->> 'email' 
    OR email = coalesce(auth.jwt() -> 'user_metadata' ->> 'email', '')
  );

-- Create update policy that allows a user to mark their own invitation as accepted
CREATE POLICY "Allow users to accept own invitation"
  ON public.invitations FOR UPDATE
  USING (
    status = 'pending' 
    AND (
      email = auth.jwt() ->> 'email' 
      OR email = coalesce(auth.jwt() -> 'user_metadata' ->> 'email', '')
    )
  )
  WITH CHECK (status = 'accepted');
