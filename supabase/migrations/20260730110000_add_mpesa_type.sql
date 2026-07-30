-- Add mpesa_type column to properties table
ALTER TABLE public.properties 
ADD COLUMN IF NOT EXISTS mpesa_type text CHECK (mpesa_type IN ('paybill', 'till', 'pochi')) DEFAULT 'paybill';
