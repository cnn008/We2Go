import { TravelPlanRequest, AIResponse, GroundingChunk } from '../types';
import { getWeather } from './weatherService';
import { userService } from './userService';

const API_BASE_URL = 'http://10.0.2.2:3000';

export const resolveCityForWeather = async (location: string): Promise<string> => {
    try {
        const res = await fetch(`${API_BASE_URL}/api/gemini/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'text',
                model: 'gemini-2.5-flash',
                contents: `Identify the best Province or City name to use for checking weather via OpenWeatherMap API for the location "${location}". Return ONLY the name.`
            })
        });
        if (res.ok) {
            const data = await res.json();
            return data.text ? data.text.trim() : location;
        }
    } catch (e) {
        console.error("Error resolving city:", e);
    }
    return location;
};

export const generateTravelPlan = async (request: TravelPlanRequest): Promise<AIResponse> => {
    const { destination, duration, budget, travelers, interests } = request;
    const prompt = `Lập kế hoạch du lịch chi tiết cho ${destination}, ${duration}, ${travelers} người, ngân sách ${budget}, sở thích ${interests}. Trả về Markdown.`;

    try {
        const res = await fetch(`${API_BASE_URL}/api/gemini/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'text',
                model: 'gemini-2.5-flash',
                contents: prompt
            })
        });
        const data = await res.json();
        return { text: data.text || "Lỗi", groundingChunks: [] };
    } catch (error) {
        return { text: "Network Error", groundingChunks: [] };
    }
};

export const generateDestinationImage = async (destinationName: string): Promise<string | null> => {
    // Simply use pollintations direct or API
    return `https://image.pollinations.ai/prompt/${encodeURIComponent(destinationName)}?width=1600&height=900&model=flux&nologo=true`;
};
