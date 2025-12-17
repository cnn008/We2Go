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

export interface Conversation {
    partner_id: string;
    partner_name: string;
    partner_avatar: string | null;
    last_message: string;
    last_message_time: string;
    unread_count: number;
}

export const socialService = {
    // --- FORUM ---

    async getPosts(topic?: string): Promise<ForumPost[]> {
        let query = supabase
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

        if (topic) {
            query = query.contains('tags', [topic]);
        }

        const { data: posts, error } = await query;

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

    async deletePost(postId: string): Promise<void> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        const { error } = await supabase
            .from('forum_posts')
            .delete()
            .eq('id', postId)
            .eq('user_id', user.id);

        if (error) throw error;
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
            .or(`and(requester_id.eq.${user.id},receiver_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},receiver_id.eq.${user.id})`);

        if (error || !data || data.length === 0) return { status: 'none' };
        
        // Check if any record is accepted
        const accepted = data.find(f => f.status === 'accepted');
        if (accepted) return { status: 'accepted', friendship_id: accepted.id };

        // Otherwise return the first one (likely pending)
        return { status: data[0].status, friendship_id: data[0].id };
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

    async rejectFriendRequest(friendshipId: string): Promise<void> {
        const { error } = await supabase
            .from('friendships')
            .update({ status: 'rejected' })
            .eq('id', friendshipId);

        if (error) throw error;
    },

    async removeFriend(targetUserId: string): Promise<void> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        const { error } = await supabase
            .from('friendships')
            .delete()
            .or(`and(requester_id.eq.${user.id},receiver_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},receiver_id.eq.${user.id})`);

        if (error) throw error;
    },

    async getFriends(): Promise<FriendProfile[]> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        // Get all accepted friendships
        const { data: friendships, error } = await supabase
            .from('friendships')
            .select('*')
            .eq('status', 'accepted')
            .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`);

        if (error) throw error;
        if (!friendships || friendships.length === 0) return [];

        // Extract friend IDs
        const friendIds = friendships.map(f => f.requester_id === user.id ? f.receiver_id : f.requester_id);

        // Get profiles
        const { data: profiles, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .in('id', friendIds);

        if (profileError) throw profileError;

        return profiles.map((p: any) => ({
            id: p.id,
            name: p.full_name,
            avatar_url: p.avatar_url,
            level: p.level || 1,
            status: 'accepted'
        }));
    },

    // --- NOTIFICATIONS ---

    async getNotifications(): Promise<any[]> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data, error } = await supabase
            .from('notifications')
            .select(`
                *,
                actor:actor_id (
                    full_name,
                    avatar_url
                )
            `)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(20);

        if (error) {
            console.error('Error fetching notifications:', error);
            return [];
        }

        return data.map((n: any) => ({
            ...n,
            actor_name: n.actor?.full_name || 'Người dùng',
            actor_avatar: n.actor?.avatar_url
        }));
    },

    async markNotificationAsRead(id: string): Promise<void> {
        await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', id);
    },

    async markAllNotificationsAsRead(): Promise<void> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('user_id', user.id)
            .eq('is_read', false);
    },

    // --- CHAT ---

    async getConversations(): Promise<Conversation[]> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Must be logged in");

        // 1. Get all friends
        const friends = await this.getFriends();

        // 2. Get all messages where user is sender or receiver
        const { data: messages, error } = await supabase
            .from('messages')
            .select('*')
            .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
            .order('created_at', { ascending: false });

        if (error) throw error;

        // 3. Group messages by partner
        const conversationMap = new Map<string, {
            partner_id: string;
            messages: any[];
        }>();

        if (messages) {
            messages.forEach(msg => {
                const partnerId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
                if (!conversationMap.has(partnerId)) {
                    conversationMap.set(partnerId, {
                        partner_id: partnerId,
                        messages: []
                    });
                }
                conversationMap.get(partnerId)!.messages.push(msg);
            });
        }

        // 4. Build conversation list
        const conversations: Conversation[] = [];
        
        // Get profiles for non-friend partners (if any)
        const messagePartnerIds = Array.from(conversationMap.keys());
        const friendMap = new Map(friends.map(f => [f.id, f]));
        const nonFriendPartnerIds = messagePartnerIds.filter(id => !friendMap.has(id));
        
        let nonFriendProfiles: any[] = [];
        if (nonFriendPartnerIds.length > 0) {
             const { data: profiles } = await supabase
                .from('profiles')
                .select('id, full_name, avatar_url')
                .in('id', nonFriendPartnerIds);
             nonFriendProfiles = profiles || [];
        }
        
        const allProfileMap = new Map();
        friends.forEach(f => allProfileMap.set(f.id, { full_name: f.name, avatar_url: f.avatar_url }));
        nonFriendProfiles.forEach(p => allProfileMap.set(p.id, p));

        // Add conversations for existing messages
        conversationMap.forEach((conv, partnerId) => {
            const profile = allProfileMap.get(partnerId);
            const lastMsg = conv.messages[0]; 
            const unreadCount = conv.messages.filter(
                m => m.sender_id === partnerId && !m.is_read
            ).length;

            conversations.push({
                partner_id: partnerId,
                partner_name: profile?.full_name || 'Người dùng',
                partner_avatar: profile?.avatar_url || null,
                last_message: lastMsg.content || (lastMsg.image_url ? '📷 Hình ảnh' : '📎 Tệp đính kèm'),
                last_message_time: lastMsg.created_at,
                unread_count: unreadCount
            });
        });

        // 5. Add friends who don't have a conversation yet
        friends.forEach(friend => {
            if (!conversationMap.has(friend.id)) {
                conversations.push({
                    partner_id: friend.id,
                    partner_name: friend.name,
                    partner_avatar: friend.avatar_url,
                    last_message: 'Bắt đầu trò chuyện',
                    last_message_time: '', // Empty string indicates no messages
                    unread_count: 0
                });
            }
        });

        // 6. Sort
        conversations.sort((a, b) => {
             if (a.last_message_time && b.last_message_time) {
                 return new Date(b.last_message_time).getTime() - new Date(a.last_message_time).getTime();
             }
             if (a.last_message_time) return -1;
             if (b.last_message_time) return 1;
             return a.partner_name.localeCompare(b.partner_name);
        });

        return conversations;
    },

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

    async markMessagesAsRead(friendId: string): Promise<void> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase
            .from('messages')
            .update({ is_read: true })
            .eq('sender_id', friendId)
            .eq('receiver_id', user.id)
            .eq('is_read', false);
    },

    subscribeToMessages(friendId: string, callback: (msg: ChatMessage) => void, myUserId: string) {
        // We use the same channel pattern as MessagePage to ensure consistency, 
        // but we filter client-side for the specific friend.
        // This is more reliable than creating many specific channels.
        return supabase
            .channel(`chat-window:${myUserId}:${friendId}:${Date.now()}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `receiver_id=eq.${myUserId}`
                },
                (payload) => {
                    const newMsg = payload.new as ChatMessage;
                    if (newMsg.sender_id === friendId) {
                        callback(newMsg);
                    }
                }
            )
            .subscribe();
    },

    // Subscribe to all incoming/outgoing messages for the current user (for notification/message list)
    subscribeToAllMessages(myUserId: string, callback: (msg: ChatMessage) => void) {
        return supabase
            .channel(`all-messages:${myUserId}`)
            .on(
                'postgres_changes',
                {
                    event: '*', // Listen to INSERT and UPDATE
                    schema: 'public',
                    table: 'messages',
                    // Remove filter to catch both sent and received messages (RLS handles security)
                },
                (payload) => {
                    const msg = payload.new as ChatMessage;
                    // Double check if message belongs to user (sender or receiver)
                    if (msg.sender_id === myUserId || msg.receiver_id === myUserId) {
                        callback(msg);
                    }
                }
            )
            .subscribe();
    }
};
