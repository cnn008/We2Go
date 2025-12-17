-- Run this SQL in your Supabase SQL Editor to disable message notifications

DROP TRIGGER IF EXISTS on_message_created_notify ON public.messages;
DROP FUNCTION IF EXISTS handle_new_message_notification();
