import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { socialService, Conversation } from '../../services/socialService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors } from '../../constants/theme';
import { ChevronRight } from 'lucide-react-native';

export default function MessagesScreen() {
    const router = useRouter();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadConversations();
    }, []);

    const loadConversations = async () => {
        try {
            const data = await socialService.getConversations();
            setConversations(data);
        } catch (e) {
            console.log(e);
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: Conversation }) => (
        <TouchableOpacity
            className="flex-row items-center p-4 bg-white border-b border-gray-100"
            onPress={() => router.push(`/chat/${item.partner_id}?name=${encodeURIComponent(item.partner_name)}`)}
        >
            <Image
                source={{ uri: item.partner_avatar || `https://ui-avatars.com/api/?name=${item.partner_name}&background=random` }}
                className="w-12 h-12 rounded-full bg-gray-200"
            />
            <View className="flex-1 ml-3">
                <View className="flex-row justify-between items-center mb-1">
                    <Text className="font-bold text-gray-900 text-base">{item.partner_name}</Text>
                    <Text className="text-xs text-gray-400">
                        {new Date(item.last_message_time).toLocaleDateString()}
                    </Text>
                </View>
                <Text className="text-gray-500" numberOfLines={1}>
                    {item.last_message}
                </Text>
            </View>
            {item.unread_count > 0 && (
                <View className="bg-red-500 w-5 h-5 rounded-full items-center justify-center ml-2">
                    <Text className="text-white text-xs font-bold">{item.unread_count}</Text>
                </View>
            )}
        </TouchableOpacity>
    );

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <View className="px-4 py-3 bg-white shadow-sm z-10">
                <Text className="text-xl font-bold text-gray-900">Tin nhắn</Text>
            </View>

            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color={colors.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={conversations}
                    renderItem={renderItem}
                    keyExtractor={item => item.partner_id}
                    ListEmptyComponent={
                        <View className="items-center justify-center mt-20">
                            <Text className="text-gray-400">Chưa có tin nhắn nào</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}
