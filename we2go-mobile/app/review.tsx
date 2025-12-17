import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Star, MapPin, Cloud, Wind, Droplets, Calendar } from 'lucide-react-native';
import Markdown from 'react-native-markdown-display';
import { generateDestinationReview, generateDestinationImage, resolveCityForWeather } from '../services/geminiService';
import { getWeather, getForecast, WeatherInfo, DailyForecast } from '../services/weatherService';
import { colors } from '../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ReviewScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const destinationName = params.name as string;
    const initialImageUrl = params.imageUrl as string;

    // States
    const [reviewContent, setReviewContent] = useState('');
    const [weather, setWeather] = useState<WeatherInfo | null>(null);
    const [forecast, setForecast] = useState<DailyForecast[]>([]);
    const [displayImage, setDisplayImage] = useState(initialImageUrl);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!destinationName) return;

        const loadData = async () => {
            setLoading(true);
            // 1. Image
            if (!displayImage) {
                const img = await generateDestinationImage(destinationName);
                if (img) setDisplayImage(img);
            }

            // 2. Weather
            const location = await resolveCityForWeather(destinationName);
            const w = await getWeather(location);
            setWeather(w);
            const f = await getForecast(location);
            setForecast(f);

            // 3. Review
            try {
                const text = await generateDestinationReview(destinationName);
                setReviewContent(text);
            } catch (e) {
                setReviewContent("Không thể tải review.");
            }
            setLoading(false);
        };

        loadData();
    }, [destinationName]);

    if (!destinationName) {
        return <View className="flex-1 items-center justify-center"><Text>Lỗi: Thiếu tên địa điểm</Text></View>;
    }

    return (
        <View className="flex-1 bg-white">
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                {/* Hero Image */}
                <View className="h-72 relative">
                    <Image
                        source={{ uri: displayImage || 'https://picsum.photos/800/600' }}
                        className="w-full h-full"
                        resizeMode="cover"
                    />
                    <View className="absolute inset-0 bg-black/30" />

                    <SafeAreaView className="absolute top-0 left-0 w-full p-4">
                        <TouchableOpacity
                            onPress={() => router.back()}
                            className="bg-white/20 p-2 rounded-full self-start backdrop-blur-md"
                        >
                            <ArrowLeft color="white" size={24} />
                        </TouchableOpacity>
                    </SafeAreaView>

                    <View className="absolute bottom-6 left-4 right-4">
                        <Text className="text-white text-3xl font-serif font-bold shadow-md">{destinationName}</Text>
                        <View className="flex-row items-center gap-2 mt-2">
                            <View className="bg-yellow-500 px-2 py-1 rounded-md flex-row items-center gap-1">
                                <Star size={12} color="black" fill="black" />
                                <Text className="text-xs font-bold text-black">4.8</Text>
                            </View>
                            <Text className="text-white/80 text-sm">Review bởi AI</Text>
                        </View>
                    </View>
                </View>

                <View className="p-5">
                    {/* Weather Widget */}
                    {weather && (
                        <View className="bg-blue-600 rounded-2xl p-5 mb-6 shadow-lg">
                            <View className="flex-row justify-between items-center mb-4">
                                <Text className="text-white font-bold flex-row items-center gap-2">
                                    <Cloud size={16} color="white" /> Thời tiết
                                </Text>
                                <Text className="text-blue-100 text-xs text-right">Hôm nay</Text>
                            </View>
                            <View className="flex-row justify-between items-center">
                                <View>
                                    <Text className="text-4xl text-white font-bold">{weather.temp}°</Text>
                                    <Text className="text-blue-100 capitalize">{weather.description}</Text>
                                </View>
                                <Image
                                    source={{ uri: `https://openweathermap.org/img/wn/${weather.icon}@2x.png` }}
                                    className="w-16 h-16"
                                />
                            </View>
                            <View className="flex-row gap-4 mt-4 bg-white/10 p-3 rounded-xl">
                                <View className="flex-row items-center gap-2">
                                    <Droplets size={14} color="#bfdbfe" />
                                    <Text className="text-blue-100 text-xs">{weather.humidity}%</Text>
                                </View>
                                <View className="flex-row items-center gap-2">
                                    <Wind size={14} color="#bfdbfe" />
                                    <Text className="text-blue-100 text-xs">{weather.windSpeed} m/s</Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Review Content */}
                    <View className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 min-h-[200px]">
                        <Text className="text-xl font-serif font-bold text-gray-900 mb-4">Đánh giá từ AI</Text>
                        {loading ? (
                            <View className="items-center py-10">
                                <ActivityIndicator size="large" color={colors.brand[500]} />
                                <Text className="text-gray-400 mt-2 text-sm">Đang viết bài review...</Text>
                            </View>
                        ) : (
                            <Markdown style={{
                                body: { fontSize: 16, lineHeight: 24, color: '#374151' },
                                heading1: { fontFamily: 'serif', fontWeight: 'bold', fontSize: 24, marginBottom: 10, marginTop: 10 },
                                heading2: { fontFamily: 'serif', fontWeight: 'bold', fontSize: 20, marginBottom: 8, marginTop: 10 },
                            }}>
                                {reviewContent}
                            </Markdown>
                        )}
                    </View>

                    {/* Placeholder for Book Button */}
                    <TouchableOpacity className="mt-6 bg-brand-600 py-4 rounded-xl shadow-lg items-center">
                        <Text className="text-white font-bold text-lg">Đặt vé ngay</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
}
