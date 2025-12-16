
-- 1. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- Receiver
    actor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- Actor (Sender)
    type TEXT CHECK (type IN ('comment', 'like', 'friend_request', 'message', 'friend_accept')),
    entity_id UUID, -- Post ID, Comment ID, or Friendship ID
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- 2. TRIGGERS

-- Trigger: New Comment
CREATE OR REPLACE FUNCTION handle_new_comment_notification()
RETURNS TRIGGER AS $$
DECLARE
    post_owner_id UUID;
BEGIN
    SELECT user_id INTO post_owner_id FROM public.forum_posts WHERE id = NEW.post_id;
    
    -- Don't notify if commenting on own post
    IF post_owner_id != NEW.user_id THEN
        INSERT INTO public.notifications (user_id, actor_id, type, entity_id)
        VALUES (post_owner_id, NEW.user_id, 'comment', NEW.post_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_comment_created_notify ON public.forum_comments;
CREATE TRIGGER on_comment_created_notify
    AFTER INSERT ON public.forum_comments
    FOR EACH ROW EXECUTE PROCEDURE handle_new_comment_notification();

-- Trigger: New Like
CREATE OR REPLACE FUNCTION handle_new_like_notification()
RETURNS TRIGGER AS $$
DECLARE
    post_owner_id UUID;
BEGIN
    SELECT user_id INTO post_owner_id FROM public.forum_posts WHERE id = NEW.post_id;
    
    -- Don't notify if liking own post
    IF post_owner_id != NEW.user_id THEN
        INSERT INTO public.notifications (user_id, actor_id, type, entity_id)
        VALUES (post_owner_id, NEW.user_id, 'like', NEW.post_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_like_created_notify ON public.forum_likes;
CREATE TRIGGER on_like_created_notify
    AFTER INSERT ON public.forum_likes
    FOR EACH ROW EXECUTE PROCEDURE handle_new_like_notification();

-- Trigger: New Friend Request
CREATE OR REPLACE FUNCTION handle_new_friend_request_notification()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id)
    VALUES (NEW.receiver_id, NEW.requester_id, 'friend_request', NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_friend_request_notify ON public.friendships;
CREATE TRIGGER on_friend_request_notify
    AFTER INSERT ON public.friendships
    FOR EACH ROW EXECUTE PROCEDURE handle_new_friend_request_notification();

-- Trigger: Friend Request Accepted
CREATE OR REPLACE FUNCTION handle_friend_accept_notification()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
        -- Notify the requester that their request was accepted
        INSERT INTO public.notifications (user_id, actor_id, type, entity_id)
        VALUES (NEW.requester_id, NEW.receiver_id, 'friend_accept', NEW.id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_friend_accept_notify ON public.friendships;
CREATE TRIGGER on_friend_accept_notify
    AFTER UPDATE ON public.friendships
    FOR EACH ROW EXECUTE PROCEDURE handle_friend_accept_notification();

-- Trigger: New Message
-- Note: Chat can be spammy, so maybe limit notifications? For now, notify on every message.
CREATE OR REPLACE FUNCTION handle_new_message_notification()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id)
    VALUES (NEW.receiver_id, NEW.sender_id, 'message', NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_message_created_notify ON public.messages;
CREATE TRIGGER on_message_created_notify
    AFTER INSERT ON public.messages
    FOR EACH ROW EXECUTE PROCEDURE handle_new_message_notification();
