-- ==============================================================================
-- FIXNEAR — PRESENCE, AVAILABILITY & CHAT READ RECEIPTS MIGRATION
-- Migration Version: 20261127_presence_availability_read_receipts.sql
-- ==============================================================================

-- 1. Add booking availability & last_seen_at to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_available BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMP WITH TIME ZONE;

-- 2. Add read_at timestamp to messages for Seen receipts
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;

-- Ensure Realtime broadcasts full row updates (needed for read_at / is_read sync)
ALTER TABLE public.messages REPLICA IDENTITY FULL;

-- 3. Allow conversation participants to mark incoming messages as read
DROP POLICY IF EXISTS "Participants can mark incoming messages read" ON public.messages;
CREATE POLICY "Participants can mark incoming messages read"
  ON public.messages FOR UPDATE
  USING (
    sender_id <> auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
      AND (c.customer_id = auth.uid() OR c.provider_id = auth.uid())
    )
  )
  WITH CHECK (
    sender_id <> auth.uid()
  );

-- Index for fast unread message queries
CREATE INDEX IF NOT EXISTS idx_messages_unread
  ON public.messages(conversation_id, is_read)
  WHERE is_read = FALSE;
