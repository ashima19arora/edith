-- The charges read off a bill, for the bill decoder. Run in the Supabase SQL editor after 0003_shared_bill.sql.
-- Only the numbers and dates printed on the bill go here; the photo is never stored.
alter table bills add column details jsonb;
