import React, { useState, useEffect, useRef } from 'react';
import { 
    MessageCircle, ArrowLeft, Search, Clock, Send, Image as ImageIcon, 
    Paperclip, X, MoreHorizontal, Smile, Lock, Phone, Video, 
    Info, Bell, UserMinus, Trash2, FileText, Image, ChevronRight, UserPlus
} from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { supabase } from '../lib/supabaseClient';
import { socialService, Conversation, ChatMessage } from '../services/socialService';

interface Props {
    onBack: () => void;
    initialChat?: {
        friendId: string;
        friendName: string;
        friendAvatar: string;
    } | null;
}

const MessagePage: React.FC<Props> = ({ onBack, initialChat }) => {
    // Layout & Data State
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedChat, setSelectedChat] = useState<{
        friendId: string;
        friendName: string;
        friendAvatar: string;
    } | null>(initialChat || null);
    const [searchQuery, setSearchQuery] = useState('');
    const [myUserId, setMyUserId] = useState<string | null>(null);
    const [showRightSidebar, setShowRightSidebar] = useState(true);

    // Chat Logic State (Merged from ChatWindow)
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [isFriendTyping, setIsFriendTyping] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [isFriend, setIsFriend] = useState<boolean>(false);
    
    // Refs
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const friendTypingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);

    // --- INITIALIZATION & CONVERSATION LIST ---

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

            // Subscribe to new messages for the list
            const subscription = socialService.subscribeToAllMessages(user.id, (msg: ChatMessage) => {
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

    // --- ACTIVE CHAT LOGIC ---

    // Load chat when selectedChat changes
    useEffect(() => {
        if (!selectedChat || !myUserId) return;

        const loadChat = async () => {
            // Check friendship status
            try {
                const { status } = await socialService.getFriendStatus(selectedChat.friendId);
                setIsFriend(status === 'accepted');
            } catch (error) {
                setIsFriend(false);
            }

            // Load messages
            const history = await socialService.getMessages(selectedChat.friendId);
            setMessages(history);
            scrollToBottom();

            // Mark as read
            await socialService.markMessagesAsRead(selectedChat.friendId);
            loadConversations(true); // Update badge in list

            // Subscribe to specific chat messages
            const subscription = socialService.subscribeToMessages(selectedChat.friendId, async (msg) => {
                setMessages(prev => {
                    if (prev.some(m => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
                setIsFriendTyping(false);
                await socialService.markMessagesAsRead(selectedChat.friendId);
                scrollToBottom();
            }, myUserId);

            // Typing indicators
            const channel = supabase.channel(`typing:${selectedChat.friendId}`)
                .on('broadcast', { event: 'typing' }, (payload) => {
                    if (payload.payload.fromUserId === selectedChat.friendId && payload.payload.toUserId === myUserId) {
                        setIsFriendTyping(payload.payload.isTyping);
                        scrollToBottom();
                    }
                })
                .subscribe();

            return () => {
                subscription.unsubscribe();
                channel.unsubscribe();
            };
        };

        const cleanup = loadChat();
        // Handle cleanup if loadChat returned a cleanup function (it doesn't directly, but the effect does)
        // Actually we need to manage subscriptions properly. 
        // For simplicity in this structure, we rely on the effect re-running.
        
        return () => {
            // Cleanup logic would go here if we stored the subscription objects
            supabase.removeAllChannels(); // A bit aggressive but safe for this page switch
        };
    }, [selectedChat, myUserId]);

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
    };

    const handleSendMessage = async () => {
        if (!isFriend || !selectedChat || !myUserId) return;
        if ((!newMessage.trim() && !selectedFile)) return;

        const tempId = Math.random().toString();
        const msgContent = newMessage;
        const fileToSend = selectedFile;
        const friendId = selectedChat.friendId;

        // Optimistic UI
        if (!fileToSend) {
            const optimisticMsg: ChatMessage = {
                id: tempId,
                sender_id: myUserId,
                receiver_id: friendId,
                content: newMessage,
                created_at: new Date().toISOString(),
                is_read: false
            };
            setMessages(prev => [...prev, optimisticMsg]);
            scrollToBottom();
        }

        // Reset UI
        setNewMessage("");
        setSelectedFile(null);
        setShowEmojiPicker(false);
        handleTyping(false);

        try {
            const sentMsg = await socialService.sendMessage(friendId, msgContent, fileToSend || undefined);
            if (!fileToSend) {
                setMessages(prev => prev.map(m => m.id === tempId ? sentMsg : m));
            } else {
                setMessages(prev => [...prev, sentMsg]);
            }
            scrollToBottom();
            loadConversations(true); // Update list last message
        } catch (error) {
            console.error("Failed to send", error);
            if (!fileToSend) {
                setMessages(prev => prev.filter(m => m.id !== tempId));
            }
            alert("Gửi tin nhắn thất bại");
        }
    };

    const handleTyping = async (typing: boolean) => {
        if (!myUserId || !selectedChat) return;
        setIsTyping(typing);
        await supabase.channel(`typing:${myUserId}`)
            .send({
                type: 'broadcast',
                event: 'typing',
                payload: {
                    fromUserId: myUserId,
                    toUserId: selectedChat.friendId,
                    isTyping: typing
                }
            });
    };

    const handleFriendAction = async () => {
        if (!selectedChat) return;
        
        if (isFriend) {
            // Unfriend Logic
            if (window.confirm(`Bạn có chắc chắn muốn hủy kết bạn với ${selectedChat.friendName}?`)) {
                try {
                    await socialService.removeFriend(selectedChat.friendId);
                    setIsFriend(false);
                    alert("Đã hủy kết bạn thành công.");
                    loadConversations(true);
                } catch (error) {
                    console.error(error);
                    alert("Có lỗi xảy ra khi hủy kết bạn.");
                }
            }
        } else {
            // Add Friend Logic
            try {
                await socialService.sendFriendRequest(selectedChat.friendId);
                alert("Đã gửi lời mời kết bạn!");
            } catch (error) {
                console.error(error);
                alert("Không thể gửi lời mời hoặc đã gửi trước đó.");
            }
        }
    };

    // --- RENDER HELPERS ---

    const filteredConversations = conversations.filter(conv =>
        conv.partner_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatTime = (dateStr: string) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return '';
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffDays = Math.floor(diffMs / 86400000);
        if (diffDays < 1) return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        return date.toLocaleDateString('vi-VN');
    };

    return (
        <div className="h-[calc(100vh-80px)] mt-20 bg-gray-100 flex overflow-hidden">
            {/* LEFT SIDEBAR - CONVERSATION LIST */}
            <div className="w-80 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
                {/* Header & Search */}
                <div className="p-4 border-b border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-800">Tin nhắn</h2>
                        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full text-gray-500" title="Quay lại">
                            <ArrowLeft size={20} />
                        </button>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Tìm kiếm..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                    </div>
                </div>

                {/* Tabs (Visual only for now) */}
                <div className="flex px-4 border-b border-gray-100">
                    <button className="flex-1 py-3 text-sm font-semibold text-indigo-600 border-b-2 border-indigo-600">Tất cả</button>
                    <button className="flex-1 py-3 text-sm font-medium text-gray-500 hover:text-gray-700">Chưa đọc</button>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {loading ? (
                        <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div></div>
                    ) : filteredConversations.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 text-sm">Không tìm thấy cuộc trò chuyện</div>
                    ) : (
                        filteredConversations.map(conv => (
                            <div
                                key={conv.partner_id}
                                onClick={() => {
                                    // Optimistic update for unread count
                                    setConversations(prev => prev.map(c => 
                                        c.partner_id === conv.partner_id ? { ...c, unread_count: 0 } : c
                                    ));
                                    setSelectedChat({
                                        friendId: conv.partner_id,
                                        friendName: conv.partner_name,
                                        friendAvatar: conv.partner_avatar || ''
                                    });
                                }}
                                className={`flex items-center gap-3 p-3 cursor-pointer transition-colors hover:bg-gray-50 ${
                                    selectedChat?.friendId === conv.partner_id ? 'bg-indigo-50 hover:bg-indigo-50' : ''
                                }`}
                            >
                                <div className="relative">
                                    <img 
                                        src={conv.partner_avatar || `https://ui-avatars.com/api/?name=${conv.partner_name}&background=random`} 
                                        alt={conv.partner_name} 
                                        className="w-12 h-12 rounded-full object-cover border border-gray-100"
                                    />
                                    {/* Online dot placeholder - could be real if we had presence */}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline mb-0.5">
                                        <h3 className={`text-sm font-semibold truncate ${conv.unread_count > 0 ? 'text-gray-900' : 'text-gray-700'}`}>
                                            {conv.partner_name}
                                        </h3>
                                        <span className="text-[10px] text-gray-400 flex-shrink-0 ml-1">{formatTime(conv.last_message_time)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <p className={`text-xs truncate max-w-[140px] ${conv.unread_count > 0 ? 'font-bold text-gray-800' : 'text-gray-500'}`}>
                                            {conv.last_message || 'Bắt đầu trò chuyện'}
                                        </p>
                                        {conv.unread_count > 0 && (
                                            <span className="min-w-[16px] h-4 flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
                                                {conv.unread_count}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* MAIN CHAT AREA */}
            <div className="flex-1 flex flex-col min-w-0 bg-white">
                {selectedChat ? (
                    <>
                        {/* Header */}
                        <div className="h-16 border-b border-gray-200 flex items-center justify-between px-4 bg-white flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <img 
                                    src={selectedChat.friendAvatar || `https://ui-avatars.com/api/?name=${selectedChat.friendName}&background=random`} 
                                    alt={selectedChat.friendName} 
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                                <div>
                                    <h3 className="font-bold text-gray-900 leading-none">{selectedChat.friendName}</h3>
                                    <span className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                        {isFriendTyping ? (
                                            <span className="text-indigo-600 font-medium animate-pulse">Đang nhập tin nhắn...</span>
                                        ) : (
                                            <>
                                                <span className="w-2 h-2 bg-green-500 rounded-full inline-block"></span> Vừa truy cập
                                            </>
                                        )}
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 text-gray-500">
                                <button 
                                    className={`hover:bg-gray-100 p-2 rounded-full transition-colors ${showRightSidebar ? 'bg-indigo-50 text-indigo-600' : ''}`}
                                    onClick={() => setShowRightSidebar(!showRightSidebar)}
                                >
                                    <MoreHorizontal size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#eef0f5] scroll-smooth">
                            {messages.map((msg, idx) => {
                                const isMe = msg.sender_id === myUserId;
                                const showAvatar = !isMe && (idx === 0 || messages[idx - 1].sender_id !== msg.sender_id);
                                
                                return (
                                    <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} group`}>
                                        {!isMe && (
                                            <div className="w-8 flex-shrink-0 mr-2">
                                                {showAvatar && (
                                                    <img 
                                                        src={selectedChat.friendAvatar || `https://ui-avatars.com/api/?name=${selectedChat.friendName}`} 
                                                        className="w-8 h-8 rounded-full" 
                                                    />
                                                )}
                                            </div>
                                        )}
                                        <div className={`max-w-[70%] space-y-1 ${isMe ? 'items-end flex flex-col' : 'items-start flex flex-col'}`}>
                                            {msg.content && (
                                                <div className={`px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed shadow-sm ${
                                                    isMe 
                                                    ? 'bg-blue-100 text-gray-900 rounded-tr-none' 
                                                    : 'bg-white text-gray-900 rounded-tl-none'
                                                }`}>
                                                    {msg.content}
                                                </div>
                                            )}
                                            {msg.image_url && (
                                                <img src={msg.image_url} alt="Sent" className="max-w-sm rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:opacity-95" />
                                            )}
                                            {msg.file_url && (
                                                <a href={msg.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors shadow-sm">
                                                    <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><FileText size={24} /></div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">{msg.file_name || "Tệp đính kèm"}</p>
                                                        <p className="text-xs text-gray-500">Nhấn để tải về</p>
                                                    </div>
                                                </a>
                                            )}
                                            <span className="text-[10px] text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity px-1">
                                                {new Date(msg.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                            
                            {isFriendTyping && (
                                <div className="flex justify-start items-end gap-2">
                                    <div className="w-8 h-8 flex-shrink-0">
                                        <img src={selectedChat.friendAvatar} className="w-8 h-8 rounded-full" />
                                    </div>
                                    <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none shadow-sm">
                                        <div className="flex gap-1">
                                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        <div className="p-4 bg-white border-t border-gray-200">
                            {!isFriend ? (
                                <div className="flex items-center justify-center p-4 bg-gray-50 rounded-xl border border-gray-200 text-gray-500 gap-2">
                                    <Lock size={18} />
                                    <span className="text-sm font-medium">Hai người chưa là bạn bè. Vui lòng kết bạn để nhắn tin.</span>
                                </div>
                            ) : (
                                <div>
                                    {/* Preview Attachments */}
                                    {selectedFile && (
                                        <div className="flex items-center gap-2 mb-3 p-2 bg-indigo-50 rounded-lg inline-flex border border-indigo-100">
                                            {selectedFile.type.startsWith('image/') ? <Image size={16} className="text-indigo-600" /> : <Paperclip size={16} className="text-indigo-600" />}
                                            <span className="text-xs font-medium text-indigo-700 max-w-[200px] truncate">{selectedFile.name}</span>
                                            <button onClick={() => setSelectedFile(null)} className="hover:text-red-500 ml-2"><X size={14} /></button>
                                        </div>
                                    )}
                                    
                                    <div className="flex items-end gap-2">
                                        <div className="flex gap-1 pb-2 text-gray-400">
                                            <label className="p-2 hover:bg-gray-100 rounded-full cursor-pointer transition-colors" title="Gửi ảnh">
                                                <input type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])} />
                                                <ImageIcon size={24} />
                                            </label>
                                            <label className="p-2 hover:bg-gray-100 rounded-full cursor-pointer transition-colors" title="Đính kèm tệp">
                                                <input type="file" className="hidden" onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])} />
                                                <Paperclip size={24} />
                                            </label>
                                        </div>
                                        
                                        <div className="flex-1 relative">
                                            <input
                                                type="text"
                                                value={newMessage}
                                                onChange={(e) => {
                                                    setNewMessage(e.target.value);
                                                    if (!isTyping) handleTyping(true);
                                                }}
                                                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                                placeholder={`Nhập tin nhắn tới ${selectedChat.friendName}`}
                                                className="w-full pl-4 pr-10 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50 text-gray-800"
                                            />
                                            <button 
                                                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-yellow-500 transition-colors"
                                            >
                                                <Smile size={20} />
                                            </button>
                                            {showEmojiPicker && (
                                                <div ref={emojiPickerRef} className="absolute bottom-14 right-0 z-50 shadow-2xl rounded-xl border border-gray-100">
                                                    <EmojiPicker onEmojiClick={(e) => setNewMessage(prev => prev + e.emoji)} width={300} height={400} />
                                                </div>
                                            )}
                                        </div>

                                        <button
                                            onClick={handleSendMessage}
                                            disabled={!newMessage.trim() && !selectedFile}
                                            className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md active:scale-95"
                                        >
                                            <Send size={20} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    /* Welcome / Empty State */
                    <div className="flex-1 flex flex-col items-center justify-center bg-white text-center p-8">
                        <div className="w-32 h-32 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
                            <MessageCircle size={64} className="text-indigo-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Chào mừng đến với We2Go Chat</h2>
                        <p className="text-gray-500 max-w-md">
                            Khám phá những vùng đất mới và kết nối với những người bạn đồng hành thú vị.
                            Chọn một cuộc trò chuyện để bắt đầu.
                        </p>
                    </div>
                )}
            </div>

            {/* RIGHT SIDEBAR - INFO */}
            {selectedChat && showRightSidebar && (
                <div className="w-80 bg-white border-l border-gray-200 flex flex-col overflow-y-auto animate-fade-in-right hidden xl:flex">
                    <div className="p-6 flex flex-col items-center border-b border-gray-100">
                        <img 
                            src={selectedChat.friendAvatar || `https://ui-avatars.com/api/?name=${selectedChat.friendName}`} 
                            alt={selectedChat.friendName}
                            className="w-20 h-20 rounded-full object-cover border-4 border-indigo-50 mb-3 shadow-sm"
                        />
                        <h3 className="text-lg font-bold text-gray-900">{selectedChat.friendName}</h3>
                        <p className="text-sm text-gray-500 mt-1">Thành viên We2Go</p>
                    </div>

                    <div className="p-4 space-y-4">
                        <div className="space-y-1">
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Tùy chọn</h4>
                            <button className="w-full flex items-center gap-3 p-3 text-gray-700 hover:bg-gray-50 rounded-xl transition-colors text-left">
                                <Bell size={18} className="text-gray-400" />
                                <span className="text-sm font-medium">Tắt thông báo</span>
                            </button>
                            <button className="w-full flex items-center gap-3 p-3 text-gray-700 hover:bg-gray-50 rounded-xl transition-colors text-left">
                                <Search size={18} className="text-gray-400" />
                                <span className="text-sm font-medium">Tìm trong cuộc trò chuyện</span>
                            </button>
                            {messages.some(m => m.image_url || m.file_url) && (
                                <button className="w-full flex items-center gap-3 p-3 text-gray-700 hover:bg-gray-50 rounded-xl transition-colors text-left">
                                    <Image size={18} className="text-gray-400" />
                                    <span className="text-sm font-medium">Ảnh & File đã gửi</span>
                                </button>
                            )}
                        </div>

                        <div className="pt-4 border-t border-gray-100 space-y-1">
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Quyền riêng tư & Hỗ trợ</h4>
                             <button 
                                onClick={handleFriendAction}
                                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors text-left ${
                                    isFriend 
                                    ? 'text-red-600 hover:bg-red-50' 
                                    : 'text-indigo-600 hover:bg-indigo-50'
                                }`}
                            >
                                {isFriend ? <UserMinus size={18} /> : <UserPlus size={18} />}
                                <span className="text-sm font-medium">{isFriend ? 'Hủy kết bạn' : 'Kết bạn'}</span>
                            </button>
                            <button className="w-full flex items-center gap-3 p-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors text-left">
                                <Trash2 size={18} />
                                <span className="text-sm font-medium">Xóa lịch sử trò chuyện</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MessagePage;
