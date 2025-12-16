
-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. UPDATE PROFILES TABLE
-- Add avatar_url, level, and xp columns if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'avatar_url') THEN
        ALTER TABLE public.profiles ADD COLUMN avatar_url TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'level') THEN
        ALTER TABLE public.profiles ADD COLUMN level INTEGER DEFAULT 1;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'xp') THEN
        ALTER TABLE public.profiles ADD COLUMN xp INTEGER DEFAULT 0;
    END IF;
END $$;

-- Enable RLS for profiles (SAFEGUARD)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Allow everyone to view profiles (Fixes 'Unknown User' issue)
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT 
USING (true);

-- Allow users to update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id);

-- Allow users to insert their own profile
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

-- 2. FORUM POSTS TABLE
CREATE TABLE IF NOT EXISTS public.forum_posts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT,
    content TEXT NOT NULL,
    tags TEXT[],
    image_url TEXT,
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add title, tags, likes_count, and comments_count columns if they don't exist (for existing tables)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'forum_posts' AND column_name = 'title') THEN
        ALTER TABLE public.forum_posts ADD COLUMN title TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'forum_posts' AND column_name = 'tags') THEN
        ALTER TABLE public.forum_posts ADD COLUMN tags TEXT[];
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'forum_posts' AND column_name = 'likes_count') THEN
        ALTER TABLE public.forum_posts ADD COLUMN likes_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'forum_posts' AND column_name = 'comments_count') THEN
        ALTER TABLE public.forum_posts ADD COLUMN comments_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- Enable RLS for posts
ALTER TABLE public.forum_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view posts" ON public.forum_posts;
CREATE POLICY "Anyone can view posts" ON public.forum_posts
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can create posts" ON public.forum_posts;
CREATE POLICY "Authenticated users can create posts" ON public.forum_posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own posts" ON public.forum_posts;
CREATE POLICY "Users can delete their own posts" ON public.forum_posts
    FOR DELETE USING (auth.uid() = user_id);

-- 3. FORUM LIKES TABLE
CREATE TABLE IF NOT EXISTS public.forum_likes (
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    post_id UUID REFERENCES public.forum_posts(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (user_id, post_id)
);

-- Enable RLS for likes
ALTER TABLE public.forum_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view likes" ON public.forum_likes;
CREATE POLICY "Anyone can view likes" ON public.forum_likes
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can like posts" ON public.forum_likes;
CREATE POLICY "Authenticated users can like posts" ON public.forum_likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can unlike posts" ON public.forum_likes;
CREATE POLICY "Authenticated users can unlike posts" ON public.forum_likes
    FOR DELETE USING (auth.uid() = user_id);

-- 4. FORUM COMMENTS TABLE (NEW)
CREATE TABLE IF NOT EXISTS public.forum_comments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    post_id UUID REFERENCES public.forum_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for comments
ALTER TABLE public.forum_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view comments" ON public.forum_comments;
CREATE POLICY "Anyone can view comments" ON public.forum_comments
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can create comments" ON public.forum_comments;
CREATE POLICY "Authenticated users can create comments" ON public.forum_comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own comments" ON public.forum_comments;
CREATE POLICY "Users can delete their own comments" ON public.forum_comments
    FOR DELETE USING (auth.uid() = user_id);

-- 5. FRIENDSHIPS TABLE
CREATE TABLE IF NOT EXISTS public.friendships (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    requester_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('pending', 'accepted', 'rejected')) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(requester_id, receiver_id)
);

-- Enable RLS for friendships
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own friendships" ON public.friendships;
CREATE POLICY "Users can view their own friendships" ON public.friendships
    FOR SELECT USING (auth.uid() = requester_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Authenticated users can send friend requests" ON public.friendships;
CREATE POLICY "Authenticated users can send friend requests" ON public.friendships
    FOR INSERT WITH CHECK (auth.uid() = requester_id);

DROP POLICY IF EXISTS "Users can update their own friendships" ON public.friendships;
CREATE POLICY "Users can update their own friendships" ON public.friendships
    FOR UPDATE USING (auth.uid() = receiver_id OR auth.uid() = requester_id);

-- 6. MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT,
    image_url TEXT,
    file_url TEXT,
    file_name TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their conversation messages" ON public.messages;
CREATE POLICY "Users can view their conversation messages" ON public.messages
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Authenticated users can send messages" ON public.messages;
CREATE POLICY "Authenticated users can send messages" ON public.messages
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- 7. TRIGGERS & FUNCTIONS

-- Function to handle likes count and XP
CREATE OR REPLACE FUNCTION handle_new_like()
RETURNS TRIGGER AS $$
BEGIN
    -- Increment likes count
    UPDATE public.forum_posts
    SET likes_count = likes_count + 1
    WHERE id = NEW.post_id;

    -- Increment XP for the post owner (10 XP per like)
    UPDATE public.profiles
    SET xp = xp + 10
    WHERE id = (SELECT user_id FROM public.forum_posts WHERE id = NEW.post_id);

    -- Check for Level Up (Simple logic: Level = 1 + XP / 100)
    UPDATE public.profiles
    SET level = 1 + (xp / 100)
    WHERE id = (SELECT user_id FROM public.forum_posts WHERE id = NEW.post_id);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new like
DROP TRIGGER IF EXISTS on_like_created ON public.forum_likes;
CREATE TRIGGER on_like_created
    AFTER INSERT ON public.forum_likes
    FOR EACH ROW EXECUTE FUNCTION handle_new_like();

-- Function to handle unlike
CREATE OR REPLACE FUNCTION handle_unlike()
RETURNS TRIGGER AS $$
BEGIN
    -- Decrement likes count
    UPDATE public.forum_posts
    SET likes_count = likes_count - 1
    WHERE id = OLD.post_id;

    -- Decrement XP (optional, but fair)
    UPDATE public.profiles
    SET xp = GREATEST(0, xp - 10)
    WHERE id = (SELECT user_id FROM public.forum_posts WHERE id = OLD.post_id);
    
    -- Recalculate Level
    UPDATE public.profiles
    SET level = 1 + (xp / 100)
    WHERE id = (SELECT user_id FROM public.forum_posts WHERE id = OLD.post_id);

    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for unlike
DROP TRIGGER IF EXISTS on_like_deleted ON public.forum_likes;
CREATE TRIGGER on_like_deleted
    AFTER DELETE ON public.forum_likes
    FOR EACH ROW EXECUTE FUNCTION handle_unlike();

-- Function to handle new comment (update comments count)
CREATE OR REPLACE FUNCTION handle_new_comment()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.forum_posts
    SET comments_count = comments_count + 1
    WHERE id = NEW.post_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new comment
DROP TRIGGER IF EXISTS on_comment_created ON public.forum_comments;
CREATE TRIGGER on_comment_created
    AFTER INSERT ON public.forum_comments
    FOR EACH ROW EXECUTE FUNCTION handle_new_comment();

-- 8. STORAGE BUCKET (NEW)
-- Create buckets if not exists (using ON CONFLICT to ignore)
INSERT INTO storage.buckets (id, name, public) 
VALUES 
    ('forum-images', 'forum-images', true),
    ('chat-images', 'chat-images', true),
    ('chat-files', 'chat-files', true),
    ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies (Applied to all relevant buckets)

-- 1. Public Access (Read)
DROP POLICY IF EXISTS "Public Access Forum" ON storage.objects;
CREATE POLICY "Public Access Forum" ON storage.objects FOR SELECT USING ( bucket_id = 'forum-images' );

DROP POLICY IF EXISTS "Public Access Chat Images" ON storage.objects;
CREATE POLICY "Public Access Chat Images" ON storage.objects FOR SELECT USING ( bucket_id = 'chat-images' );

DROP POLICY IF EXISTS "Public Access Chat Files" ON storage.objects;
CREATE POLICY "Public Access Chat Files" ON storage.objects FOR SELECT USING ( bucket_id = 'chat-files' );

DROP POLICY IF EXISTS "Public Access Avatars" ON storage.objects;
CREATE POLICY "Public Access Avatars" ON storage.objects FOR SELECT USING ( bucket_id = 'avatars' );

-- 2. Authenticated users can upload
DROP POLICY IF EXISTS "Authenticated users can upload forum" ON storage.objects;
CREATE POLICY "Authenticated users can upload forum" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'forum-images' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can upload chat images" ON storage.objects;
CREATE POLICY "Authenticated users can upload chat images" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'chat-images' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can upload chat files" ON storage.objects;
CREATE POLICY "Authenticated users can upload chat files" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'chat-files' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
CREATE POLICY "Authenticated users can upload avatars" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'avatars' AND auth.role() = 'authenticated' );

-- 3. Users can delete their own images
DROP POLICY IF EXISTS "Users can delete own forum images" ON storage.objects;
CREATE POLICY "Users can delete own forum images" ON storage.objects FOR DELETE USING ( bucket_id = 'forum-images' AND auth.uid() = owner );

DROP POLICY IF EXISTS "Users can delete own chat images" ON storage.objects;
CREATE POLICY "Users can delete own chat images" ON storage.objects FOR DELETE USING ( bucket_id = 'chat-images' AND auth.uid() = owner );

DROP POLICY IF EXISTS "Users can delete own chat files" ON storage.objects;
CREATE POLICY "Users can delete own chat files" ON storage.objects FOR DELETE USING ( bucket_id = 'chat-files' AND auth.uid() = owner );

DROP POLICY IF EXISTS "Users can delete own avatars" ON storage.objects;
CREATE POLICY "Users can delete own avatars" ON storage.objects FOR DELETE USING ( bucket_id = 'avatars' AND auth.uid() = owner );

-- 9. FIX FOREIGN KEYS (MIGRATION for existing tables)
-- Switch FK from auth.users to public.profiles to enable PostgREST joins
DO $$
BEGIN
    -- Fix forum_posts
    -- Drop old constraint if it exists (name might vary, but standard is forum_posts_user_id_fkey)
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'forum_posts_user_id_fkey' AND table_name = 'forum_posts') THEN
        ALTER TABLE public.forum_posts DROP CONSTRAINT forum_posts_user_id_fkey;
    END IF;
    -- Add new constraint pointing to profiles
    ALTER TABLE public.forum_posts 
    ADD CONSTRAINT forum_posts_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

    -- Fix forum_comments
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'forum_comments_user_id_fkey' AND table_name = 'forum_comments') THEN
        ALTER TABLE public.forum_comments DROP CONSTRAINT forum_comments_user_id_fkey;
    END IF;
    ALTER TABLE public.forum_comments 
    ADD CONSTRAINT forum_comments_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

    -- Fix forum_likes
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'forum_likes_user_id_fkey' AND table_name = 'forum_likes') THEN
        ALTER TABLE public.forum_likes DROP CONSTRAINT forum_likes_user_id_fkey;
    END IF;
    ALTER TABLE public.forum_likes 
    ADD CONSTRAINT forum_likes_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

EXCEPTION
    WHEN duplicate_object THEN NULL; -- Ignore if constraint already exists
    WHEN others THEN RAISE NOTICE 'Migration Notice: %', SQLERRM;
END $$;
