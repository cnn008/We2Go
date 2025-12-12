import { supabase } from '../lib/supabaseClient';

export interface ForumPost {
    id: string;
    user_id: string;
    title?: string;
    content: string;
    tags?: string[];
    image_url?: string;
    likes_count: number;
    comments_count: number;
    created_at: string;
    user?: {
        name: string;
        avatar_url: string;
        level: number;
    };
    is_liked_by_me?: boolean;
}

export interface ForumComment {
    id: string;
    post_id: string;
    user_id: string;
    content: string;
    created_at: string;
    user?: {
        name: string;
        avatar_url: string;
    };
}

export interface FriendProfile {
    id: string;
    name: string;
    avatar_url: string;
    level: number;
    status?: 'pending' | 'accepted' | 'none';
    friendship_id?: string;
}

export interface ChatMessage {
    id: string;
    sender_id: string;
    receiver_id: string;
    content?: string;
    image_url?: string;
    file_url?: string;
    file_name?: string;
    created_at: string;
    is_read: boolean;
}

export const socialService = {
    // --- FORUM ---

    async getPosts(): Promise<ForumPost[]> {
        const { data: posts, error } = await supabase
            .from('forum_posts')
            .select(`
                *,
                profiles:user_id (
                    full_name,
                    avatar_url,
                    level
                )
            `)
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Transform data to flat structure
        const formattedPosts = posts.map((post: any) => ({
            ...post,
            user: {
                name: post.profiles?.full_name || 'Unknown User',
                avatar_url: post.profiles?.avatar_url,
                level: post.profiles?.level || 1
            }
        }));

        // Check likes status for current user
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            const { data: likes } = await supabase
                .from('forum_likes')
                .select('post_id')
                .eq('user_id', user.id);
            
            const likedPostIds = new Set(likes?.map(l => l.post_id));
            return formattedPosts.map(p => ({
                ...p,
                is_liked_by_me: likedPostIds.has(p.id)
            }));
        }

        return formattedPosts;
    },

    async createPost(content: string, file?: File, title?: string, tags?: string[]): Promise<ForumPost | null> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        let image_url = null;
        if (file) {
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random()}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('forum-images')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('forum-images')
                .getPublicUrl(filePath);
            
            image_url = publicUrl;
        }

        const { data, error } = await supabase
            .from('forum_posts')
            .insert({
                user_id: user.id,
                content,
                image_url,
                title,
                tags
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    async toggleLike(postId: string, isLiked: boolean): Promise<void> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        if (isLiked) {
            await supabase
                .from('forum_likes')
                .delete()
                .eq('user_id', user.id)
                .eq('post_id', postId);
        } else {
            await supabase
                .from('forum_likes')
                .insert({
                    user_id: user.id,
                    post_id: postId
                });
        }
    },

    async getComments(postId: string): Promise<ForumComment[]> {
        const { data: comments, error } = await supabase
            .from('forum_comments')
            .select(`
                *,
                profiles:user_id (
                    full_name,
                    avatar_url
                )
            `)
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        return comments.map((comment: any) => ({
            ...comment,
            user: {
                name: comment.profiles?.full_name || 'Unknown User',
                avatar_url: comment.profiles?.avatar_url
            }
        }));
    },

    async createComment(postId: string, content: string): Promise<ForumComment> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        const { data, error } = await supabase
            .from('forum_comments')
            .insert({
                post_id: postId,
                user_id: user.id,
                content
            })
            .select(`
                *,
                profiles:user_id (
                    full_name,
                    avatar_url
                )
            `)
            .single();

        if (error) throw error;

        return {
            ...data,
            user: {
                name: data.profiles?.full_name || 'Unknown User',
                avatar_url: data.profiles?.avatar_url
            }
        };
    },

    // --- FRIENDS ---

    async getFriendStatus(targetUserId: string): Promise<{ status: 'pending' | 'accepted' | 'none', friendship_id?: string }> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { status: 'none' };
        if (user.id === targetUserId) return { status: 'none' }; // Self

        const { data, error } = await supabase
            .from('friendships')
            .select('*')
            .or(`and(requester_id.eq.${user.id},receiver_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},receiver_id.eq.${user.id})`)
            .single();

        if (error || !data) return { status: 'none' };
        return { status: data.status, friendship_id: data.id };
    },

    async sendFriendRequest(targetUserId: string): Promise<void> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        const { error } = await supabase
            .from('friendships')
            .insert({
                requester_id: user.id,
                receiver_id: targetUserId,
                status: 'pending'
            });

        if (error) throw error;
    },

    async acceptFriendRequest(friendshipId: string): Promise<void> {
        const { error } = await supabase
            .from('friendships')
            .update({ status: 'accepted' })
            .eq('id', friendshipId);

        if (error) throw error;
    },

    // --- CHAT ---

    async getMessages(friendId: string): Promise<ChatMessage[]> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`)
            .order('created_at', { ascending: true });

        if (error) throw error;
        return data;
    },

    async sendMessage(receiverId: string, content: string, file?: File): Promise<ChatMessage> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        let file_url = null;
        let image_url = null;
        let file_name = null;

        if (file) {
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random()}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;
            file_name = file.name;

            const bucket = file.type.startsWith('image/') ? 'chat-images' : 'chat-files';

            const { error: uploadError } = await supabase.storage
                .from(bucket)
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from(bucket)
                .getPublicUrl(filePath);
            
            if (file.type.startsWith('image/')) {
                image_url = publicUrl;
            } else {
                file_url = publicUrl;
            }
        }

        const { data, error } = await supabase
            .from('messages')
            .insert({
                sender_id: user.id,
                receiver_id: receiverId,
                content,
                image_url,
                file_url,
                file_name
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    subscribeToMessages(friendId: string, callback: (msg: ChatMessage) => void) {
        return supabase
            .channel(`chat:${friendId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `sender_id=eq.${friendId}` // Only listen to messages FROM friend (we know our own)
                },
                (payload) => {
                    callback(payload.new as ChatMessage);
                }
            )
            .subscribe();
    }
};
