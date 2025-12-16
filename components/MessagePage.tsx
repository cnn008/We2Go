import React, { useState, useEffect } from 'react';
import { MessageCircle, ArrowLeft, Search, Clock } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { socialService, Conversation, ChatMessage } from '../services/socialService';
import ChatWindow from './ChatWindow';

interface Props {
    onBack: () => void;
    initialChat?: {
        friendId: string;
        friendName: string;
        friendAvatar: string;
    } | null;
}

const MessagePage: React.FC<Props> = ({ onBack, initialChat }) => {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedChat, setSelectedChat] = useState<{
        friendId: string;
        friendName: string;
        friendAvatar: string;
    } | null>(initialChat || null);
    const [searchQuery, setSearchQuery] = useState('');
    const [myUserId, setMyUserId] = useState<string | null>(null);

    useEffect(() => {
        if (initialChat) {
            setSelectedChat(initialChat);
        }
    }, [initialChat]);

    useEffect(() => {
        const init = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                onBack();
                return;
            }
            setMyUserId(user.id);
            await loadConversations();

            // Subscribe to new messages
            const subscription = socialService.subscribeToAllMessages(user.id, (msg: ChatMessage) => {
                // Reload conversations when new message arrives, but silently (no loading spinner)
                loadConversations(true);
            });

            return () => {
                subscription.unsubscribe();
            };
        };
        init();
    }, []);

    const loadConversations = async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            const data = await socialService.getConversations();
            setConversations(data);
        } catch (error) {
            console.error('Failed to load conversations:', error);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    const filteredConversations = conversations.filter(conv =>
        conv.partner_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatTime = (dateStr: string) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return '';
        
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Vừa xong';
        if (diffMins < 60) return `${diffMins} phút`;
        if (diffHours < 24) return `${diffHours} giờ`;
        if (diffDays < 7) return `${diffDays} ngày`;
        return date.toLocaleDateString('vi-VN');
    };

    const handleOpenChat = (conv: Conversation) => {
        setSelectedChat({
            friendId: conv.partner_id,
            friendName: conv.partner_name,
            friendAvatar: conv.partner_avatar || ''
        });
    };

    return (
        <div className="min-h-screen bg-gray-50 pt-24">
            {/* Header */}
            <header className="bg-white shadow-sm sticky top-0 z-40">
                <div className="max-w-4xl mx-auto px-4 py-4">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onBack}
                            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <ArrowLeft size={24} className="text-gray-600" />
                        </button>
                        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                            Nhắn tin
                        </h1>
                    </div>
                </div>
            </header>

            {/* Search */}
            <div className="max-w-4xl mx-auto px-4 py-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Tìm kiếm cuộc trò chuyện..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                    />
                </div>
            </div>

            {/* Conversation List */}
            <div className="max-w-4xl mx-auto px-4 pb-8">
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
                    </div>
                ) : filteredConversations.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <MessageCircle className="text-gray-400" size={40} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">
                            {searchQuery ? 'Không tìm thấy kết quả' : 'Chưa có cuộc trò chuyện nào'}
                        </h3>
                        <p className="text-gray-500">
                            {searchQuery ? 'Thử tìm với từ khóa khác' : 'Hãy bắt đầu nhắn tin với bạn bè của bạn!'}
                        </p>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        {filteredConversations.map((conv, index) => (
                            <div
                                key={conv.partner_id}
                                onClick={() => handleOpenChat(conv)}
                                className={`flex items-center gap-4 p-4 hover:bg-gray-50 cursor-pointer transition-colors ${index !== filteredConversations.length - 1 ? 'border-b border-gray-100' : ''
                                    }`}
                            >
                                {/* Avatar */}
                                <div className="relative flex-shrink-0">
                                    {conv.partner_avatar ? (
                                        <img
                                            src={conv.partner_avatar}
                                            alt={conv.partner_name}
                                            className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm"
                                        />
                                    ) : (
                                        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                                            {conv.partner_name[0]?.toUpperCase() || '?'}
                                        </div>
                                    )}
                                    {/* Online indicator placeholder */}
                                    <span className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></span>
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-1">
                                        <h3 className={`font-semibold truncate ${conv.unread_count > 0 ? 'text-gray-900' : 'text-gray-700'}`}>
                                            {conv.partner_name}
                                        </h3>
                                        <span className="text-xs text-gray-400 flex items-center gap-1 flex-shrink-0 ml-2">
                                            <Clock size={12} />
                                            {formatTime(conv.last_message_time)}
                                        </span>
                                    </div>
                                    <p className={`text-sm truncate ${conv.unread_count > 0 ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>
                                        {conv.last_message}
                                    </p>
                                </div>

                                {/* Unread badge */}
                                {conv.unread_count > 0 && (
                                    <div className="flex-shrink-0">
                                        <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 bg-indigo-600 text-white text-xs font-bold rounded-full">
                                            {conv.unread_count > 99 ? '99+' : conv.unread_count}
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Chat Window */}
            {selectedChat && (
                <ChatWindow
                    friendId={selectedChat.friendId}
                    friendName={selectedChat.friendName}
                    friendAvatar={selectedChat.friendAvatar}
                    onClose={() => {
                        setSelectedChat(null);
                        loadConversations(); // Reload to update unread counts
                    }}
                />
            )}
        </div>
    );
};

export default MessagePage;
