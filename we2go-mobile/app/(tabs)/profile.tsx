import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, Settings, LogOut, History, Bookmark, Award, ChevronRight, Zap, CreditCard, Mail } from 'lucide-react-native';
import { colors } from '../../constants/theme';
import { userService, UserProfile, SearchHistoryItem, SavedPlace } from '../../services/userService';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabaseClient';

export default function ProfileScreen() {
    const router = useRouter();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [history, setHistory] = useState<SearchHistoryItem[]>([]);
    const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const p = await userService.getProfile();
            setProfile(p);

            const h = await userService.getSearchHistory();
            setHistory(h);

            const s = await userService.getSavedPlaces();
            setSavedPlaces(s);
        } catch (e) {
            console.log(e);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất?', [
            { text: 'Hủy', style: 'cancel' },
            {
                text: 'Đăng xuất', style: 'destructive', onPress: async () => {
                    await supabase.auth.signOut();
                    router.replace('/');
                }
            }
        ]);
    };

    const MenuRow = ({ icon: Icon, label, subtitle, onPress, color = colors.brand[600] }: any) => (
        <TouchableOpacity
            onPress={onPress}
            className="flex-row items-center p-4 bg-white border-b border-gray-50 active:bg-gray-50"
        >
            <View className={`w-10 h-10 rounded-full items-center justify-center mr-4 bg-opacity-10`} style={{ backgroundColor: `${color}10` }}>
                <Icon size={20} color={color} />
            </View>
            <View className="flex-1">
                <Text className="text-gray-900 font-medium text-base">{label}</Text>
                {subtitle && <Text className="text-gray-500 text-xs mt-0.5">{subtitle}</Text>}
            </View>
            <ChevronRight size={20} color="#9ca3af" />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ScrollView
                className="flex-1"
                refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
            >
                {/* Header */}
                <View className="bg-white p-6 pb-8 border-b border-gray-100">
                    <View className="flex-row items-center">
                        <Image
                            source={{ uri: profile?.avatar_url || `https://ui-avatars.com/api/?name=${profile?.full_name}&background=random&size=200` }}
                            className="w-20 h-20 rounded-full bg-gray-200 border-4 border-white shadow-sm"
                        />
                        <View className="ml-4 flex-1">
                            <Text className="text-2xl font-bold text-gray-900">{profile?.full_name}</Text>
                            <Text className="text-gray-500">{profile?.email}</Text>
                            <View className="flex-row mt-2">
                                <View className={`px-2 py-0.5 rounded border mr-2 ${profile?.subscription_tier === 'plus' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' : 'bg-gray-100 border-gray-200 text-gray-600'}`}>
                                    <Text className="text-xs font-bold uppercase">{profile?.subscription_tier === 'plus' ? 'Plus Member' : 'Free Member'}</Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Credits Card */}
                    <View className="mt-6 bg-brand-600 rounded-2xl p-4 shadow-lg shadow-brand-500/30 overflow-hidden relative">
                        <View className="absolute right-0 top-0 opacity-10">
                            <Zap size={100} color="white" />
                        </View>
                        <Text className="text-brand-100 font-medium mb-1">Số dư Credit</Text>
                        <View className="flex-row items-end mb-3">
                            <Text className="text-4xl font-bold text-white mr-2">{(profile?.daily_credits || 0) + (profile?.extra_credits || 0)}</Text>
                            <Text className="text-brand-200 mb-1.5 font-medium">credits</Text>
                        </View>
                        <TouchableOpacity className="bg-white/20 py-2 rounded-lg items-center active:bg-white/30">
                            <Text className="text-white font-bold text-sm">Nạp thêm Credit</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Menu Sections */}
                <View className="mt-6 mb-2 px-4">
                    <Text className="text-gray-500 font-bold text-xs uppercase tracking-wider mb-2">Tài khoản</Text>
                    <View className="bg-white rounded-2xl overflow-hidden shadow-sm">
                        <MenuRow
                            icon={Award}
                            label="Hạng thành viên"
                            subtitle={profile?.subscription_tier === 'plus' ? 'Đang sử dụng gói Plus' : 'Nâng cấp để nhận nhiều ưu đãi'}
                            color="#eab308"
                        />
                        <MenuRow
                            icon={History}
                            label="Lịch sử tra cứu"
                            subtitle={`${history.length} tìm kiếm gần đây`}
                            onPress={() => { }}
                            color="#6366f1"
                        />
                        <MenuRow
                            icon={Bookmark}
                            label="Địa điểm đã lưu"
                            subtitle={`${savedPlaces.length} địa điểm`}
                            onPress={() => { }}
                            color="#ec4899"
                        />
                    </View>
                </View>

                <View className="my-2 px-4">
                    <Text className="text-gray-500 font-bold text-xs uppercase tracking-wider mb-2">Ứng dụng</Text>
                    <View className="bg-white rounded-2xl overflow-hidden shadow-sm">
                        <MenuRow icon={Settings} label="Cài đặt" color="#64748b" />
                        <MenuRow icon={Mail} label="Góp ý & Báo lỗi" color="#64748b" />

                        <TouchableOpacity
                            onPress={handleLogout}
                            className="flex-row items-center p-4 bg-white active:bg-red-50"
                        >
                            <View className="w-10 h-10 rounded-full items-center justify-center mr-4 bg-red-50">
                                <LogOut size={20} color="#ef4444" />
                            </View>
                            <Text className="text-red-500 font-medium text-base">Đăng xuất</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <Text className="text-center text-gray-400 text-xs mt-4 mb-8">We2Go v1.0.0 (Build 2025)</Text>
            </ScrollView>
        </SafeAreaView>
    );
}
