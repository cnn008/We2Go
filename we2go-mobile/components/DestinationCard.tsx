import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Star, MapPin } from 'lucide-react-native';
import { Destination } from '../types';
import { colors } from '../constants/theme';

interface DestinationCardProps {
    destination: Destination;
    onClick: () => void;
}

const DestinationCard: React.FC<DestinationCardProps> = ({ destination, onClick }) => {
    return (
        <TouchableOpacity
            onPress={onClick}
            activeOpacity={0.9}
            className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 mb-6"
        >
            <View className="relative h-48">
                <Image
                    source={{ uri: destination.imageUrl }}
                    className="w-full h-full"
                    resizeMode="cover"
                />
                <View className="absolute top-3 right-3 bg-white/90 px-2 py-1 rounded-lg flex-row items-center gap-1 shadow-sm">
                    <Star size={16} color="#eab308" fill="#eab308" />
                    <Text className="font-bold text-sm text-gray-800">{destination.rating}</Text>
                </View>
            </View>

            <View className="p-4">
                <View className="mb-2">
                    <Text className="text-lg font-bold text-gray-900 mb-1">{destination.name}</Text>
                    <View className="flex-row items-center gap-1">
                        <MapPin size={16} color="#6b7280" />
                        <Text className="text-gray-500 text-sm">{destination.location}</Text>
                    </View>
                </View>

                <View className="flex-row flex-wrap gap-2 mb-4">
                    {destination.tags.slice(0, 2).map(tag => (
                        <View key={tag} className="px-2 py-1 bg-gray-100 rounded-md">
                            <Text className="text-xs text-gray-600 font-medium">{tag}</Text>
                        </View>
                    ))}
                </View>

                <View className="flex-row items-center justify-between pt-4 border-t border-gray-100">
                    <View>
                        <Text className="text-xs text-gray-400 font-medium">Giá từ</Text>
                        <Text className="text-lg font-bold text-brand-700">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(destination.pricePerNight)}
                        </Text>
                    </View>
                    <View className="px-4 py-2 bg-brand-50 rounded-lg">
                        <Text className="text-brand-600 font-medium text-sm">Xem review</Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
};

export default DestinationCard;
