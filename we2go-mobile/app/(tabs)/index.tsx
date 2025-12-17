import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TextInput, TouchableOpacity, FlatList, StatusBar, Platform } from 'react-native';
import { Search, MapPin, Map as MapIcon, Building2, UtensilsCrossed, User, MessageSquare, MessageCircle } from 'lucide-react-native';
import { colors } from '../../constants/theme';
import { POPULAR_DESTINATIONS } from '../../constants/data';
import DestinationCard from '../../components/DestinationCard';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('destination');

  const categories = [
    { id: 'destination', label: 'Địa danh', icon: MapIcon },
    { id: 'hotel', label: 'Khách sạn', icon: Building2 },
    { id: 'restaurant', label: 'Nhà hàng', icon: UtensilsCrossed },
  ];

  const handleSearch = () => {
    // Implement search logic later
    console.log('Search:', location, category);
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar barStyle="light-content" transparent />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View className="relative h-[600px] w-full items-center justify-center">
          {/* Background Image */}
          <Image
            source={{ uri: "https://picsum.photos/id/10/1920/1080" }}
            className="absolute inset-0 w-full h-full"
            resizeMode="cover"
          />
          {/* Overlay */}
          <View className="absolute inset-0 bg-black/40" />

          {/* Content */}
          <View className="w-full px-5 z-10 pt-10">
            <Text className="text-4xl font-serif font-bold text-white text-center mb-2 shadow-lg leading-tight">
              Khám phá thế giới
            </Text>
            <Text className="text-4xl font-serif font-bold text-brand-300 italic text-center mb-6 shadow-lg leading-tight">
              theo cách riêng
            </Text>

            <Text className="text-base text-white/90 text-center mb-10 font-light">
              Nhập địa điểm bất kỳ, AI sẽ cung cấp thông tin chi tiết và lời khuyên ngay lập tức.
            </Text>

            {/* Categories */}
            <View className="flex-row justify-center gap-2 mb-4">
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setCategory(cat.id)}
                  className={`flex-row items-center gap-2 px-3 py-2 rounded-full border border-white/20 ${category === cat.id ? 'bg-white' : 'bg-black/30'
                    }`}
                >
                  <cat.icon size={14} color={category === cat.id ? colors.brand[600] : 'white'} />
                  <Text className={`text-xs font-medium ${category === cat.id ? 'text-brand-600' : 'text-white'}`}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Search Box */}
            <View className="bg-white p-2 rounded-2xl shadow-xl flex-col gap-2">
              <View className="flex-row items-center px-3 py-1 bg-gray-50 rounded-xl flex-1 h-12">
                <MapPin size={20} color="#9ca3af" />
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Bạn muốn đi đâu?"
                  placeholderTextColor="#9ca3af"
                  className="flex-1 ml-2 text-gray-800 font-medium h-full"
                  style={{ paddingVertical: 0 }}
                />
              </View>
              <TouchableOpacity
                onPress={handleSearch}
                className="bg-brand-600 h-12 rounded-xl items-center justify-center flex-row gap-2"
              >
                <Search size={20} color="white" />
                <Text className="text-white font-bold text-base">Tra cứu</Text>
              </TouchableOpacity>
            </View>

            {/* Action Grid */}
            <View className="flex-row gap-4 mt-8">
              <TouchableOpacity
                className="flex-1 bg-brand-50 p-4 rounded-xl items-center border border-brand-100"
                onPress={() => router.push('/planner')}
              >
                <MapIcon size={32} color={colors.brand[600]} />
                <Text className="font-bold text-brand-900 mt-2">AI Planner</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-1 bg-purple-50 p-4 rounded-xl items-center border border-purple-100"
                onPress={() => router.push('/forum')}
              >
                <MessageSquare size={32} color="#9333ea" />
                <Text className="font-bold text-purple-900 mt-2">Diễn đàn</Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row gap-4 mb-8">
              <TouchableOpacity
                className="flex-1 bg-pink-50 p-4 rounded-xl items-center border border-pink-100"
                onPress={() => router.push('/message')}
              >
                <MessageCircle size={32} color="#db2777" />
                <Text className="font-bold text-pink-900 mt-2">Tin nhắn</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-orange-50 p-4 rounded-xl items-center border border-orange-100"
                onPress={() => router.push('/profile')}
              >
                <User size={32} color="#ea580c" />
                <Text className="font-bold text-orange-900 mt-2">Cá nhân</Text>
              </TouchableOpacity>
            </View>

            <View className="mt-8 flex-row justify-center items-center gap-2 opacity-90">
              <View className="w-2 h-2 bg-green-400 rounded-full" />
              <Text className="text-white text-sm">Hỗ trợ bởi Gemini AI</Text>
            </View>
          </View>
        </View>

        {/* Popular Destinations */}
        <View className="px-5 py-10">
          <View className="flex-row justify-between items-end mb-6">
            <View>
              <Text className="text-2xl font-serif font-bold text-gray-900 mb-1">Điểm đến phổ biến</Text>
              <Text className="text-gray-500 text-sm">Được yêu thích nhất tại Việt Nam</Text>
            </View>
            <TouchableOpacity>
              <Text className="text-brand-600 font-semibold text-sm">Xem tất cả</Text>
            </TouchableOpacity>
          </View>

          <View>
            {POPULAR_DESTINATIONS.map(dest => (
              <DestinationCard
                key={dest.id}
                destination={dest}
                onClick={() => router.push({ pathname: "/review", params: { name: dest.name, imageUrl: dest.imageUrl } })}
              />
            ))}
          </View>
        </View>

        {/* Value Prop Section */}
        <View className="bg-brand-50 py-10 px-5 mb-10">
          <View className="mb-8 items-center">
            <Text className="text-brand-600 font-bold text-xs uppercase mb-2 tracking-widest">Công nghệ AI tiên tiến</Text>
            <Text className="text-3xl font-serif font-bold text-gray-900 mb-4 text-center">Lên kế hoạch chỉ trong vài giây</Text>
            <Text className="text-gray-600 text-center leading-6 mb-6">
              We2Go tổng hợp dữ liệu thời gian thực, cá nhân hóa lịch trình và gợi ý những "viên ngọc ẩn".
            </Text>

            <View className="w-full space-y-3 mb-8">
              {[
                'Tìm kiếm khách sạn & vé máy bay giá tốt nhất',
                'Tự động tối ưu lịch trình theo sở thích',
                'Hỗ trợ 24/7 với trợ lý ảo thông minh'
              ].map((item, i) => (
                <View key={i} className="flex-row items-center gap-3 bg-white/50 p-3 rounded-lg">
                  <View className="w-6 h-6 rounded-full bg-brand-100 items-center justify-center">
                    <View className="w-2 h-2 bg-brand-600 rounded-full" />
                  </View>
                  <Text className="text-gray-800 font-medium flex-1">{item}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => router.push('/planner')}
              className="bg-brand-600 w-full py-4 rounded-xl shadow-lg active:bg-brand-700"
            >
              <Text className="text-white text-center font-bold text-lg">Thử ngay bây giờ</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
