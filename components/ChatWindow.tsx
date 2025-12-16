import React, { useState, useEffect, useRef } from 'react';
import { Send, Image as ImageIcon, Paperclip, X, MoreHorizontal, Smile, Lock } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { socialService, ChatMessage } from '../services/socialService';
import { supabase } from '../lib/supabaseClient';

interface ChatWindowProps {
    friendId: string;
    friendName: string;
    friendAvatar: string;
    onClose: () => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ friendId, friendName, friendAvatar, onClose }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [isFriendTyping, setIsFriendTyping] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [isFriend, setIsFriend] = useState<boolean>(false);
    const [isLoadingFriendStatus, setIsLoadingFriendStatus] = useState(true);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const friendTypingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const myIdRef = useRef<string | null>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);

    // Scroll to bottom
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isFriendTyping]);

    // Handle clicking outside emoji picker
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        const init = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) myIdRef.current = user.id;

            // Check friendship status
            setIsLoadingFriendStatus(true);
            try {
                const { status } = await socialService.getFriendStatus(friendId);
                setIsFriend(status === 'accepted');
            } catch (error) {
                console.error("Error checking friend status", error);
                setIsFriend(false);
            } finally {
                setIsLoadingFriendStatus(false);
            }

            // Load initial messages
            const history = await socialService.getMessages(friendId);
            setMessages(history);
            
            // Mark messages as read immediately upon opening
            await socialService.markMessagesAsRead(friendId);

            // Subscribe to new messages
            // We use a broader subscription to ensure we catch messages
            const subscription = socialService.subscribeToMessages(friendId, async (msg) => {
                setMessages(prev => {
                    // Avoid duplicates
                    if (prev.some(m => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
                // If message received, friend stopped typing
                setIsFriendTyping(false);
                if (friendTypingTimeoutRef.current) clearTimeout(friendTypingTimeoutRef.current);
                
                // Mark as read when received while window is open
                await socialService.markMessagesAsRead(friendId);
            }, user?.id || "");

            // Subscribe to typing indicators via Presence/Broadcast
            const channel = supabase.channel(`typing:${friendId}`)
                .on('broadcast', { event: 'typing' }, (payload) => {
                    // Check if the typing event is from the friend and directed to me
                    if (payload.payload.fromUserId === friendId && payload.payload.toUserId === myIdRef.current) {
                        if (payload.payload.isTyping) {
                            setIsFriendTyping(true);
                            // Clear existing timeout
                            if (friendTypingTimeoutRef.current) clearTimeout(friendTypingTimeoutRef.current);
                            // Set 2 minute timeout as requested
                            friendTypingTimeoutRef.current = setTimeout(() => {
                                setIsFriendTyping(false);
                            }, 120000); // 2 minutes
                        } else {
                            setIsFriendTyping(false);
                            if (friendTypingTimeoutRef.current) clearTimeout(friendTypingTimeoutRef.current);
                        }
                    }
                })
                .subscribe();

            return () => {
                subscription.unsubscribe();
                channel.unsubscribe();
            };
        };
        init();
    }, [friendId]);

    const handleSendMessage = async () => {
        if (!isFriend) return; // Prevent sending if not friends
        if ((!newMessage.trim() && !selectedFile) || !myIdRef.current) return;

        const tempId = Math.random().toString();
        // Optimistic update (for text only)
        if (!selectedFile) {
            const optimisticMsg: ChatMessage = {
                id: tempId,
                sender_id: myIdRef.current,
                receiver_id: friendId,
                content: newMessage,
                created_at: new Date().toISOString(),
                is_read: false
            };
            setMessages(prev => [...prev, optimisticMsg]);
        }

        const msgContent = newMessage;
        const fileToSend = selectedFile;

        // Reset input immediately
        setNewMessage("");
        setSelectedFile(null);
        setShowEmojiPicker(false);
        handleTyping(false); // Stop typing status

        try {
            const sentMsg = await socialService.sendMessage(friendId, msgContent, fileToSend || undefined);

            // Replace optimistic message if it was text only
            if (!fileToSend) {
                setMessages(prev => prev.map(m => m.id === tempId ? sentMsg : m));
            } else {
                // If file, we didn't add optimistic msg, so add real one now
                setMessages(prev => [...prev, sentMsg]);
            }
        } catch (error) {
            console.error("Failed to send", error);
            // Remove optimistic message on error
            if (!fileToSend) {
                setMessages(prev => prev.filter(m => m.id !== tempId));
            }
            alert("Gửi tin nhắn thất bại");
        }
    };

    const handleEmojiClick = (emojiObject: any) => {
        setNewMessage(prev => prev + emojiObject.emoji);
    };

    const handleTyping = async (typing: boolean) => {
        if (!myIdRef.current) return;

        setIsTyping(typing);

        await supabase.channel(`typing:${myIdRef.current}`)
            .send({
                type: 'broadcast',
                event: 'typing',
                payload: {
                    fromUserId: myIdRef.current,
                    toUserId: friendId,
                    isTyping: typing
                }
            });

        // Clear local timeout
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        // If typing, set a timeout to auto-stop typing if user goes idle but doesn't blur
        if (typing) {
            typingTimeoutRef.current = setTimeout(() => {
                handleTyping(false);
            }, 120000); // 2 mins max typing status
        }
    };

    const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewMessage(e.target.value);
        if (!isTyping) handleTyping(true);

        // Debounce stop typing (if user stops typing for 3 seconds, we consider it stopped, 
        // though requirement says 2 mins, usually we need shorter debounce for UX, 
        // but the hard limit is 2 mins as implemented above. 
        // I will stick to the 2 min hard limit for "stuck" state, but maybe don't auto-clear on short pause to fit the description "cho đến khi... quá 2 phút")
    };

    return (
        <div className="fixed bottom-0 right-4 w-80 md:w-96 bg-white rounded-t-2xl shadow-2xl border border-gray-200 z-50 flex flex-col h-[500px] animate-slide-up">
            {/* Header */}
            <div className="p-3 bg-indigo-600 text-white rounded-t-2xl flex justify-between items-center shadow-md">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <img src={friendAvatar || "https://via.placeholder.com/40"} alt={friendName} className="w-8 h-8 rounded-full border border-white/50" />
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-indigo-600 rounded-full"></span>
                    </div>
                    <div>
                        <h3 className="font-bold text-sm">{friendName}</h3>
                        <span className="text-xs text-indigo-200 flex items-center gap-1">
                            {isFriendTyping ? "Đang soạn nội dung..." : "Hoạt động"}
                        </span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button className="p-1 hover:bg-white/20 rounded-full transition-colors"><MoreHorizontal size={18} /></button>
                    <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors"><X size={18} /></button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 scroll-smooth">
                {messages.map((msg, idx) => {
                    const isMe = msg.sender_id === myIdRef.current;
                    return (
                        <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] space-y-1 ${isMe ? 'items-end flex flex-col' : 'items-start flex flex-col'}`}>
                                {msg.content && (
                                    <div className={`px-4 py-2 rounded-2xl text-sm ${isMe
                                            ? 'bg-indigo-600 text-white rounded-br-none'
                                            : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'
                                        }`}>
                                        {msg.content}
                                    </div>
                                )}
                                {msg.image_url && (
                                    <img src={msg.image_url} alt="Sent" className="max-w-full rounded-xl border border-gray-200 shadow-sm" />
                                )}
                                {msg.file_url && (
                                    <a href={msg.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-3 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors text-sm text-indigo-600 underline">
                                        <Paperclip size={16} />
                                        {msg.file_name || "Tệp đính kèm"}
                                    </a>
                                )}
                                <span className="text-[10px] text-gray-400 px-1">
                                    {new Date(msg.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </div>
                    );
                })}

                {isFriendTyping && (
                    <div className="flex justify-start animate-fade-in">
                        <div className="bg-white border border-gray-200 px-4 py-3 rounded-2xl rounded-bl-none shadow-sm flex gap-1">
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-3 bg-white border-t border-gray-100 relative">
                {isLoadingFriendStatus ? (
                     <div className="flex justify-center items-center p-2 text-sm text-gray-500">
                        Đang tải trạng thái...
                    </div>
                ) : !isFriend ? (
                    <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-lg border border-gray-200 text-center">
                        <Lock className="w-6 h-6 text-gray-400 mb-2" />
                        <p className="text-sm text-gray-500 font-medium">Chưa kết bạn với người dùng này</p>
                    </div>
                ) : (
                    <>
                        {showEmojiPicker && (
                            <div ref={emojiPickerRef} className="absolute bottom-16 right-4 z-50 shadow-2xl rounded-xl">
                                <EmojiPicker onEmojiClick={handleEmojiClick} width={300} height={400} />
                            </div>
                        )}
                        {selectedFile && (
                            <div className="flex items-center gap-2 mb-2 p-2 bg-indigo-50 rounded-lg text-xs text-indigo-700">
                                <Paperclip size={14} />
                                <span className="truncate max-w-[200px]">{selectedFile.name}</span>
                                <button onClick={() => setSelectedFile(null)} className="ml-auto hover:text-red-500"><X size={14} /></button>
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <label className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-full cursor-pointer transition-colors">
                                <input type="file" className="hidden" onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])} />
                                <ImageIcon size={20} />
                            </label>
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    value={newMessage}
                                    onChange={onInputChange}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleSendMessage();
                                    }}
                                    placeholder="Nhập tin nhắn..."
                                    className="w-full pl-4 pr-10 py-2 bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm text-gray-800"
                                />
                                <button 
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-yellow-500 transition-colors"
                                >
                                    <Smile size={18} />
                                </button>
                            </div>
                            <button
                                onClick={handleSendMessage}
                                disabled={!newMessage.trim() && !selectedFile}
                                className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-200 transform active:scale-95"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default ChatWindow;
