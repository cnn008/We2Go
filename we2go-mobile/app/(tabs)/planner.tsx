import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Sparkles, MapPin, Calendar, Wallet, Users, ArrowLeft } from 'lucide-react-native';
import { generateTravelPlan } from '../../services/geminiService';
import { TravelPlanRequest, AIResponse } from '../../types';
import Markdown from 'react-native-markdown-display';
import { colors } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

export default function PlannerScreen() {
    const router = useRouter();
    const [step, setStep] = useState<'form' | 'loading' | 'result'>('form');
    const [formData, setFormData] = useState<TravelPlanRequest>({
        destination: '',
        duration: '',
        budget: 'Trung bình',
        travelers: '2',
        interests: ''
    });
    const [result, setResult] = useState<AIResponse | null>(null);

    const handleSubmit = async () => {
        if (!formData.destination || !formData.duration) {
            Alert.alert('Thiếu thông tin', 'Vui lòng nhập điểm đến và thời gian.');
            return;
        }
        setStep('loading');
        const response = await generateTravelPlan(formData);
        setResult(response);
        setStep('result');
    };

    const handleInputChange = (field: keyof TravelPlanRequest, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    if (step === 'loading') {
        return (
            <View className="flex-1 items-center justify-center bg-white p-5">
                <ActivityIndicator size="large" color={colors.brand[500]} />
                <Text className="mt-4 text-lg font-bold text-gray-800">Đang lập kế hoạch...</Text>
                <Text className="text-gray-500 text-center mt-2">
                    AI đang kiểm tra thời tiết và thiết kế lịch trình cho chuyến đi đến {formData.destination}.
                </Text>
            </View>
        );
    }

    if (step === 'result' && result) {
        return (
            <SafeAreaView className="flex-1 bg-white">
                <View className="px-4 py-2 border-b border-gray-100 flex-row items-center">
                    <TouchableOpacity onPress={() => setStep('form')} className="mr-3">
                        <ArrowLeft size={24} color="#4b5563" />
                    </TouchableOpacity>
                    <Text className="text-lg font-bold text-gray-900 flex-1" numberOfLines={1}>
                        Kế hoạch: {formData.destination}
                    </Text>
                </View>
                <ScrollView className="flex-1 px-4 py-4" contentContainerStyle={{ paddingBottom: 40 }}>
                    <Markdown>{result.text}</Markdown>

                    <TouchableOpacity
                        onPress={() => setStep('form')}
                        className="mt-6 bg-brand-600 py-3 rounded-xl items-center"
                    >
                        <Text className="text-white font-bold">Tạo kế hoạch mới</Text>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-white">
            <ScrollView contentContainerStyle={{ padding: 20 }}>
                <View className="mb-8 items-center">
                    <Text className="text-2xl font-serif font-bold text-gray-900 text-center mb-2">Thiết kế chuyến đi</Text>
                    <Text className="text-gray-500 text-center">Cho AI biết sở thích của bạn để có lịch trình hoàn hảo.</Text>
                </View>

                <View className="space-y-4">
                    <View>
                        <Text className="font-bold text-gray-700 mb-2 flex-row items-center gap-2">
                            <MapPin size={16} color={colors.brand[500]} /> Điểm đến
                        </Text>
                        <TextInput
                            value={formData.destination}
                            onChangeText={(t) => handleInputChange('destination', t)}
                            placeholder="VD: Đà Lạt, Paris..."
                            className="w-full p-4 rounded-xl bg-gray-50 border border-gray-100"
                        />
                    </View>

                    <View>
                        <Text className="font-bold text-gray-700 mb-2 mt-4 flex-row items-center gap-2">
                            <Calendar size={16} color={colors.brand[500]} /> Thời gian (Ngày)
                        </Text>
                        <TextInput
                            value={formData.duration}
                            onChangeText={(t) => handleInputChange('duration', t)}
                            placeholder="VD: 3 ngày 2 đêm"
                            className="w-full p-4 rounded-xl bg-gray-50 border border-gray-100"
                        />
                    </View>

                    <View className="flex-row gap-4 mt-4">
                        <View className="flex-1">
                            <Text className="font-bold text-gray-700 mb-2 flex-row items-center gap-2">
                                <Wallet size={16} color={colors.brand[500]} /> Ngân sách
                            </Text>
                            <View className="flex-row gap-2">
                                {['Tiết kiệm', 'TB', 'Cao'].map(b => (
                                    <TouchableOpacity
                                        key={b}
                                        onPress={() => handleInputChange('budget', b === 'TB' ? 'Trung bình' : b)}
                                        className={`flex-1 py-3 rounded-lg items-center ${(formData.budget === b || (b === 'TB' && formData.budget === 'Trung bình'))
                                            ? 'bg-brand-100 border border-brand-500'
                                            : 'bg-gray-50'
                                            }`}
                                    >
                                        <Text className={`text-xs font-bold ${(formData.budget === b || (b === 'TB' && formData.budget === 'Trung bình'))
                                            ? 'text-brand-700' : 'text-gray-600'
                                            }`}>{b}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <View className="w-1/3">
                            <Text className="font-bold text-gray-700 mb-2 flex-row items-center gap-2">
                                <Users size={16} color={colors.brand[500]} /> Số người
                            </Text>
                            <TextInput
                                value={formData.travelers}
                                onChangeText={(t) => handleInputChange('travelers', t)}
                                keyboardType="numeric"
                                className="w-full p-3 rounded-xl bg-gray-50 border border-gray-100 text-center"
                            />
                        </View>
                    </View>

                    <View>
                        <Text className="font-bold text-gray-700 mb-2 mt-4 flex-row items-center gap-2">
                            <Sparkles size={16} color={colors.brand[500]} /> Sở thích
                        </Text>
                        <TextInput
                            value={formData.interests}
                            onChangeText={(t) => handleInputChange('interests', t)}
                            placeholder="VD: Thích chụp ảnh, ăn chay..."
                            multiline
                            numberOfLines={3}
                            style={{ textAlignVertical: 'top' }}
                            className="w-full p-4 rounded-xl bg-gray-50 border border-gray-100 h-24"
                        />
                    </View>

                    <TouchableOpacity
                        onPress={handleSubmit}
                        className="mt-8 bg-brand-600 py-4 rounded-xl shadow-lg flex-row items-center justify-center gap-2"
                    >
                        <Sparkles size={20} color="white" />
                        <Text className="text-white font-bold text-lg">Lập kế hoạch ngay</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
