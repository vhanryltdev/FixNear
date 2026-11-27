-- ==============================================================================
-- FIXNEAR — NOTIFICATIONS, REVIEWS UNIQUENESS & PARTICIPANT POLICIES
-- Migration Version: 20261127_notifications_reviews_rls.sql
-- ==============================================================================

-- 1. Prevent duplicate reviews per booking & customer
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reviews_booking_customer_unique'
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_booking_customer_unique UNIQUE (booking_id, customer_id);
  END IF;
END $$;

-- 2. Allow authenticated users to insert notifications for booking/chat events
DROP POLICY IF EXISTS "Authenticated users create notifications" ON public.notifications;
CREATE POLICY "Authenticated users create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- 3. Allow participants to insert into conversation_participants
DROP POLICY IF EXISTS "Participants insert conversation_participants" ON public.conversation_participants;
CREATE POLICY "Participants insert conversation_participants"
  ON public.conversation_participants FOR INSERT
  WITH CHECK (auth.uid() = user_id);
