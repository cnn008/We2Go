import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, ActivityIndicator, Modal, TextInput, Alert, ScrollView } from 'react-native';
import { socialService, ForumPost } from '../../services/socialService';
import { MessageSquare, Heart, Plus, X } from 'lucide-react-native';
import { colors } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import Markdown from 'react-native-markdown-display';
import { useRouter } from 'expo-router';

export default function ForumScreen() {
    const router = useRouter();
    const [posts, setPosts] = useState<ForumPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');

    useEffect(() => {
        loadPosts();
    }, []);

    const loadPosts = async () => {
        setLoading(true);
        try {
            const data = await socialService.getPosts();
            setPosts(data);
        } catch (e) {
            console.log(e);
        } finally {
            setLoading(false);
        }
    };

    const handleCreatePost = async () => {
        if (!newContent) return;
        try {
            await socialService.createPost(newContent, undefined, newTitle);
            setModalVisible(false);
            setNewContent('');
            setNewTitle('');
            loadPosts();
        } catch (e) {
            Alert.alert("Lỗi", "Không thể đăng bài");
        }
    };

    const renderPost = ({ item }: { item: ForumPost }) => (
        <View className="bg-white mb-4 p-4 rounded-xl shadow-sm border border-gray-100 mx-4">
            <View className="flex-row items-center gap-3 mb-3">
                <Image
                    source={{ uri: item.user?.avatar_url || `https://ui-avatars.com/api/?name=${item.user?.name}&background=random` }}
                    className="w-10 h-10 rounded-full bg-gray-200"
                />
                <View>
                    <Text className="font-bold text-gray-900">{item.user?.name}</Text>
                    <Text className="text-xs text-gray-500">{new Date(item.created_at).toLocaleDateString()}</Text>
                </View>
            </View>

            {item.title && <Text className="font-bold text-lg mb-2">{item.title}</Text>}

            <View className="max-h-40 overflow-hidden mb-3">
                <Markdown style={{ body: { fontSize: 14, color: '#374151' } }}>{item.content.substring(0, 150) + (item.content.length > 150 ? '...' : '')}</Markdown>
            </View>

            <View className="flex-row items-center gap-6 pt-3 border-t border-gray-100">
                <TouchableOpacity className="flex-row items-center gap-2">
                    <Heart size={20} color={item.is_liked_by_me ? 'red' : 'gray'} fill={item.is_liked_by_me ? 'red' : 'transparent'} />
                    <Text className="text-gray-500">{item.likes_count || 0}</Text>
                </TouchableOpacity>
                <TouchableOpacity className="flex-row items-center gap-2">
                    <MessageSquare size={20} color="gray" />
                    <Text className="text-gray-500">{item.comments_count || 0}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <View className="px-4 py-3 bg-white flex-row justify-between items-center shadow-sm z-10">
                <Text className="text-xl font-bold text-gray-900">Diễn đàn</Text>
                <TouchableOpacity onPress={() => setModalVisible(true)}>
                    <Plus size={24} color={colors.brand[600]} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color={colors.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={posts}
                    renderItem={renderPost}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ paddingVertical: 16 }}
                    refreshing={loading}
                    onRefresh={loadPosts}
                />
            )}

            <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
                <View className="flex-1 bg-white p-5">
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-xl font-bold">Tạo bài viết</Text>
                        <TouchableOpacity onPress={() => setModalVisible(false)}>
                            <X size={24} color="gray" />
                        </TouchableOpacity>
                    </View>

                    <TextInput
                        placeholder="Tiêu đề"
                        value={newTitle}
                        onChangeText={setNewTitle}
                        className="text-lg font-bold border-b border-gray-200 py-2 mb-4"
                    />

                    <TextInput
                        placeholder="Nội dung bài viết (Markdown supported)..."
                        value={newContent}
                        onChangeText={setNewContent}
                        multiline
                        className="flex-1 text-base text-gray-800"
                        textAlignVertical="top"
                    />

                    <TouchableOpacity
                        onPress={handleCreatePost}
                        className="bg-brand-600 py-4 rounded-xl items-center mt-4"
                    >
                        <Text className="text-white font-bold text-lg">Đăng bài</Text>
                    </TouchableOpacity>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
