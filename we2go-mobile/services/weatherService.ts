import { WeatherInfo, DailyForecast } from '../types';

const API_BASE_URL = 'http://10.0.2.2:3000'; // Standard Android Emulator localhost

export const getWeather = async (location: string): Promise<WeatherInfo | null> => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/weather/current?q=${encodeURIComponent(location)}`);
        if (!response.ok) return null;
        const data = await response.json();
        if (!data || !data.main) return null;

        return {
            temp: Math.round(data.main.temp),
            description: data.weather[0]?.description,
            humidity: data.main.humidity,
            windSpeed: data.wind.speed,
            icon: data.weather[0]?.icon
        };
    } catch (error) {
        console.error("Error fetching weather:", error);
        return null;
    }
};

export const getForecast = async (location: string): Promise<DailyForecast[]> => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/weather/forecast?q=${encodeURIComponent(location)}`);
        if (!response.ok) return [];

        const data = await response.json();
        if (!data || !data.list || !Array.isArray(data.list)) return [];

        const list = data.list;
        const dailyForecasts: DailyForecast[] = [];
        const processedDates = new Set();

        for (const item of list) {
            const dateObj = new Date(item.dt * 1000);
            const dateString = dateObj.toDateString();

            if (processedDates.has(dateString)) continue;

            dailyForecasts.push({
                date: dateString,
                dayOfWeek: dateObj.toLocaleDateString('en-US', { weekday: 'short' }), // Simplified locale
                temp: Math.round(item.main.temp),
                description: item.weather[0]?.description,
                icon: item.weather[0]?.icon
            });

            processedDates.add(dateString);
            if (dailyForecasts.length >= 7) break;
        }

        return dailyForecasts;
    } catch (error) {
        console.error("Error fetching forecast:", error);
        return [];
    }
};
