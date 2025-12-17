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

export interface Conversation {
    partner_id: string;
    partner_name: string;
    partner_avatar: string | null;
    last_message: string;
    last_message_time: string;
    unread_count: number;
}

export const socialService = {
    async getPosts(): Promise<ForumPost[]> {
        const { data: posts, error } = await supabase
            .from('forum_posts')
            .select(`
                *,
                profiles:user_id ( full_name, avatar_url, level )
            `)
            .order('created_at', { ascending: false });

        if (error) {
            console.log("Error fetching posts", error);
            return [];
        }

        const formattedPosts = posts.map((post: any) => ({
            ...post,
            user: {
                name: post.profiles?.full_name || 'Unknown User',
                avatar_url: post.profiles?.avatar_url,
                level: post.profiles?.level || 1
            }
        }));

        // Mock like status for now or implement properly
        return formattedPosts;
    },

    async createPost(content: string, imageUri?: string, title?: string, tags?: string[]): Promise<ForumPost | null> {
        // Simplified for demo - skipping actual file upload for now unless using base64 arraybuffer
        console.log("Creating post", title, content);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        const { data, error } = await supabase
            .from('forum_posts')
            .insert({
                user_id: user.id,
                content,
                title,
                tags
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    async toggleLike(postId: string, isLiked: boolean): Promise<void> {
        // Mock implementation
    },

    async getComments(postId: string): Promise<ForumComment[]> {
        const { data: comments, error } = await supabase
            .from('forum_comments')
            .select(`
                *,
                profiles:user_id ( full_name, avatar_url )
            `)
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) return [];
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
            .select(`*, profiles:user_id ( full_name, avatar_url )`)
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

    // Messaging
    async getConversations(): Promise<Conversation[]> {
        // Mock data for UI testing
        return [
            {
                partner_id: '1',
                partner_name: 'Minh Tuấn',
                partner_avatar: null,
                last_message: 'Bạn nghĩ sao về chuyến đi Đà Lạt?',
                last_message_time: new Date().toISOString(),
                unread_count: 2
            },
            {
                partner_id: '2',
                partner_name: 'Hương Ly',
                partner_avatar: null,
                last_message: 'Mình đã đặt vé rồi nhé!',
                last_message_time: new Date(Date.now() - 86400000).toISOString(),
                unread_count: 0
            }
        ];
    },

    async getMessages(friendId: string): Promise<ChatMessage[]> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`)
            .order('created_at', { ascending: true });

        if (error) return [];
        return data;
    },

    async sendMessage(receiverId: string, content: string): Promise<ChatMessage> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Login required");

        const { data, error } = await supabase
            .from('messages')
            .insert({
                sender_id: user.id,
                receiver_id: receiverId,
                content
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    subscribeToMessages(friendId: string, callback: (msg: ChatMessage) => void, myUserId: string) {
        return supabase
            .channel(`chat:${myUserId}:${friendId}`)
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${myUserId}` },
                (payload) => {
                    const newMsg = payload.new as ChatMessage;
                    if (newMsg.sender_id === friendId) {
                        callback(newMsg);
                    }
                }
            )
            .subscribe();
    }
};
