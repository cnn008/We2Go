import React, { useEffect, useState, useRef } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, Image, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { socialService, ChatMessage } from '../../services/socialService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Send, Image as ImageIcon } from 'lucide-react-native';
import { colors } from '../../constants/theme';
import { supabase } from '../../lib/supabaseClient';

export default function ChatScreen() {
    const router = useRouter();
    const { id, name } = useLocalSearchParams();
    const partnerId = Array.isArray(id) ? id[0] : id;
    const partnerName = Array.isArray(name) ? name[0] : name || 'Tin nhắn';

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        checkUser();
        loadMessages();

        // Subscribe to new messages
        const channel = supabase
            .channel(`chat:${partnerId}`)
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'messages' },
                (payload) => {
                    const newMsg = payload.new as ChatMessage;
                    if (newMsg.sender_id === partnerId || newMsg.receiver_id === partnerId) {
                        setMessages(prev => [...prev, newMsg]);
                        scrollToBottom();
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [partnerId]);

    const checkUser = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setCurrentUserId(user?.id || 'me'); // 'me' for visual testing if not logged in
    };

    const loadMessages = async () => {
        if (!partnerId) return;
        try {
            const data = await socialService.getMessages(partnerId);
            setMessages(data);
            setLoading(false);
        } catch (e) {
            console.log(e);
            setLoading(false);
            // Mock messages if failed (for UI dev)
            setMessages([
                {
                    id: '1', sender_id: partnerId, receiver_id: 'me', content: 'Chào bạn, bạn khỏe không?',
                    created_at: new Date(Date.now() - 3600000).toISOString(), is_read: true
                },
                {
                    id: '2', sender_id: 'me', receiver_id: partnerId, content: 'Chào bạn, mình khỏe. Cảm ơn!',
                    created_at: new Date(Date.now() - 1800000).toISOString(), is_read: true
                }
            ]);
        }
    };

    const sendMessage = async () => {
        if (!inputText.trim()) return;

        const tempId = Date.now().toString();
        const tempIds = {
            id: tempId,
            sender_id: currentUserId || 'me',
            receiver_id: partnerId!,
            content: inputText,
            created_at: new Date().toISOString(),
            is_read: false
        };

        setMessages(prev => [...prev, tempIds]);
        setInputText('');
        scrollToBottom();

        try {
            await socialService.sendMessage(partnerId!, inputText);
            // Real message will come from subscription or we can replace tempId
        } catch (e) {
            console.log("Failed to send", e);
        }
    };

    const scrollToBottom = () => {
        setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
    };

    const renderMessage = ({ item }: { item: ChatMessage }) => {
        const isMe = item.sender_id === currentUserId || item.sender_id === 'me';
        return (
            <View className={`flex-row mb-3 px-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
                {!isMe && (
                    <Image
                        source={{ uri: `https://ui-avatars.com/api/?name=${partnerName}&background=random` }}
                        className="w-8 h-8 rounded-full mr-2 self-end"
                    />
                )}
                <View
                    className={`p-3 rounded-2xl max-w-[75%] ${isMe ? 'bg-brand-500 rounded-tr-none' : 'bg-gray-100 rounded-tl-none'
                        }`}
                >
                    <Text className={`${isMe ? 'text-white' : 'text-gray-800'}`}>
                        {item.content}
                    </Text>
                    <Text className={`text-[10px] mt-1 ${isMe ? 'text-brand-100' : 'text-gray-400'} text-right`}>
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView className="flex-1 bg-white" edges={['top']}>
            {/* Header */}
            <View className="flex-row items-center p-3 border-b border-gray-100">
                <TouchableOpacity onPress={() => router.back()} className="mr-3">
                    <ArrowLeft size={24} color="#374151" />
                </TouchableOpacity>
                <Image
                    source={{ uri: `https://ui-avatars.com/api/?name=${partnerName}&background=random` }}
                    className="w-10 h-10 rounded-full bg-gray-200"
                />
                <View className="ml-3 flex-1">
                    <Text className="font-bold text-gray-900 text-lg">{partnerName}</Text>
                    <Text className="text-xs text-green-500">Đang hoạt động</Text>
                </View>
            </View>

            {/* Messages */}
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderMessage}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ paddingVertical: 16 }}
                    onContentSizeChange={scrollToBottom}
                />

                {/* Input Area */}
                <View className="flex-row items-center p-3 border-t border-gray-100 pb-6 mb-2">
                    <TouchableOpacity className="p-2 mr-2">
                        <ImageIcon size={24} color="#9ca3af" />
                    </TouchableOpacity>

                    <TextInput
                        value={inputText}
                        onChangeText={setInputText}
                        placeholder="Nhập tin nhắn..."
                        className="flex-1 bg-gray-100 rounded-full px-4 py-2 min-h-[40px] max-h-[100px]"
                        multiline
                    />

                    <TouchableOpacity
                        onPress={sendMessage}
                        disabled={!inputText.trim()}
                        className={`ml-2 p-3 rounded-full ${inputText.trim() ? 'bg-brand-500' : 'bg-gray-200'}`}
                    >
                        <Send size={20} color="white" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
