import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserProfile {
    id: string;
    email: string;
    full_name: string;
    avatar_url: string | null;
    daily_credits: number;
    extra_credits: number;
    subscription_tier: 'free' | 'plus';
    level: number;
}

export interface SearchHistoryItem {
    id: string;
    query: string;
    category: 'destination' | 'hotel' | 'restaurant' | 'other';
    created_at: string;
}

export interface SavedPlace {
    id: string;
    name: string;
    category: string;
    address?: string;
    image_url?: string;
    created_at: string;
}

export const userService = {
    checkAndDeductCredit: async () => {
        // In real app, check server or local quota
        return true;
    },
    logSearchHistory: async (destination: string, category: string) => {
        try {
            const hist = await AsyncStorage.getItem('search_history');
            const items: SearchHistoryItem[] = hist ? JSON.parse(hist) : [];
            const newItem: SearchHistoryItem = {
                id: Date.now().toString(),
                query: destination,
                category: category as any,
                created_at: new Date().toISOString()
            };
            items.unshift(newItem);
            await AsyncStorage.setItem('search_history', JSON.stringify(items.slice(0, 20)));
        } catch (e) { }
    },
    isPlaceSaved: async (name: string) => {
        try {
            const saved = await AsyncStorage.getItem('saved_places');
            const places = saved ? JSON.parse(saved) : [];
            return places.some((p: any) => p.name === name);
        } catch (e) { return false; }
    },
    savePlace: async (name: string, category: string, location: string) => {
        try {
            const saved = await AsyncStorage.getItem('saved_places');
            const places: SavedPlace[] = saved ? JSON.parse(saved) : [];
            if (!places.some(p => p.name === name)) {
                places.push({
                    id: Date.now().toString(),
                    name,
                    category,
                    address: location,
                    created_at: new Date().toISOString()
                });
                await AsyncStorage.setItem('saved_places', JSON.stringify(places));
            }
        } catch (e) { }
    },
    removeSavedPlace: async (name: string) => {
        try {
            const saved = await AsyncStorage.getItem('saved_places');
            let places = saved ? JSON.parse(saved) : [];
            places = places.filter((p: any) => p.name !== name);
            await AsyncStorage.setItem('saved_places', JSON.stringify(places));
        } catch (e) { }
    },

    // Profile Methods
    getProfile: async (): Promise<UserProfile> => {
        // Mock profile
        return {
            id: '1',
            email: 'demo@we2go.com',
            full_name: 'Người Dùng Demo',
            avatar_url: null,
            daily_credits: 5,
            extra_credits: 10,
            subscription_tier: 'free',
            level: 3
        };
    },

    getSearchHistory: async (): Promise<SearchHistoryItem[]> => {
        try {
            const hist = await AsyncStorage.getItem('search_history');
            return hist ? JSON.parse(hist) : [
                { id: '1', query: 'Hà Nội', category: 'destination', created_at: new Date().toISOString() }
            ];
        } catch { return []; }
    },

    getSavedPlaces: async (): Promise<SavedPlace[]> => {
        try {
            const saved = await AsyncStorage.getItem('saved_places');
            return saved ? JSON.parse(saved) : [];
        } catch { return []; }
    }
};
