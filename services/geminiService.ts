
import { TravelPlanRequest, AIResponse, GroundingChunk } from '../types';
import { getWeather } from './weatherService';

 

export const generateTravelPlan = async (request: TravelPlanRequest): Promise<AIResponse> => {
  const { destination, duration, budget, travelers, interests } = request;

  // 1. Fetch Weather Data first
  let weatherContext = "";
  try {
    const weather = await getWeather(destination);
    if (weather) {
      weatherContext = `
      Thông tin THỜI TIẾT THỰC TẾ hiện tại tại ${destination}:
      - Nhiệt độ: ${weather.temp}°C
      - Tình trạng: ${weather.description}
      - Độ ẩm: ${weather.humidity}%
      - Tốc độ gió: ${weather.windSpeed} m/s
      
      (QUAN TRỌNG: Hãy dựa vào tình hình thời tiết này để điều chỉnh lịch trình. Ví dụ: nếu có mưa, hãy ưu tiên các hoạt động trong nhà hoặc bảo tàng. Nếu nắng đẹp, ưu tiên hoạt động ngoài trời).
      `;
    }
  } catch (e) {
    console.log("Could not fetch weather data");
  }

  const prompt = `
    Hãy đóng vai một chuyên gia du lịch hàng đầu. Tôi cần bạn lập kế hoạch chi tiết cho chuyến đi đến **${destination}**.
    
    Thông tin chuyến đi:
    - Thời gian: ${duration}
    - Số lượng người: ${travelers}
    - Ngân sách: ${budget} (Thấp/Trung bình/Cao)
    - Sở thích: ${interests}

    ${weatherContext}

    Yêu cầu đặc biệt:
    1. Sử dụng **Google Search** để tìm kiếm thông tin MỚI NHẤT về giá vé máy bay, giá phòng khách sạn hiện tại.
    2. Sử dụng **Google Maps** để xác định vị trí chính xác các địa điểm.
    3. Hãy đưa ra:
       - 3 Gợi ý khách sạn cụ thể (kèm giá ước tính và đánh giá).
       - 3 Gợi ý chuyến bay hoặc phương tiện di chuyển tốt nhất.
       - Lịch trình chi tiết từng ngày (Sáng/Trưa/Chiều/Tối).
       - Các món ăn đặc sản nên thử tại địa phương (kèm tên nhà hàng nếu có).
       - **Lời khuyên du lịch dựa trên thời tiết hiện tại** (Một mục riêng biệt).
    
    QUAN TRỌNG: 
    - Khi nhắc đến đặt phòng khách sạn, vé máy bay hoặc thông tin chi tiết, BẮT BUỘC chèn link dẫn đến Booking.com, Agoda, Traveloka, TripAdvisor hoặc Google Flights để người dùng có thể đặt ngay.
    - Định dạng link Markdown: [Tên khách sạn/Hãng bay - Đặt ngay](URL).
    
    Hãy trình bày câu trả lời thật đẹp, rõ ràng, sử dụng Markdown.
  `;

  try {
    let res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'text',
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { tools: [{ googleSearch: {} }, { googleMaps: {} }] }
      })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      const msg = errData?.error?.message || errData?.error || 'Request failed';
      const leaked = typeof msg === 'string' && msg.includes('reported as leaked');
      if (!leaked) {
        res = await fetch('/api/gemini/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'text', model: 'gemini-2.5-flash', contents: prompt })
        });
      } else {
        throw new Error(msg);
      }
    }
    const data = await res.json();
    const text = data.text || "Xin lỗi, tôi không thể tạo lịch trình lúc này.";
    const groundingChunks: GroundingChunk[] = data.groundingChunks || [];
    return { text, groundingChunks };
  } catch (error) {
    console.error("Error calling Gemini:", error);
    return { text: "Đã xảy ra lỗi khi kết nối với trợ lý AI. Vui lòng kiểm tra kết nối mạng hoặc API Key.", groundingChunks: [] };
  }
};

export const quickChat = async (message: string): Promise<string> => {
  try {
    const res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'text',
        model: 'gemini-2.5-flash',
        contents: message,
        config: { systemInstruction: "Bạn là trợ lý tư vấn du lịch ngắn gọn, hữu ích. Trả lời bằng tiếng Việt." }
      })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      const msg = errData?.error?.message || errData?.error || 'Request failed';
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
    const data = await res.json();
    return data.text || "Tôi chưa hiểu ý bạn.";
  } catch (e) {
    return "Có lỗi xảy ra.";
  }
}

export const generateDestinationReview = async (destinationName: string): Promise<string> => {
    try {
        const weather = await getWeather(destinationName);
        let weatherText = "";
        if (weather) {
            weatherText = `Hiện tại: ${weather.temp}°C, ${weather.description}.`;
        }

        const prompt = `
        Viết một bài review (đánh giá) du lịch ngắn gọn, hấp dẫn về **${destinationName}**.
        Thông tin thời tiết thực tế: ${weatherText}

        Nội dung bao gồm:
        1. **Tổng quan**: Vẻ đẹp và sức hút của nơi này.
        2. **Thời điểm lý tưởng**: Mùa nào đẹp nhất để đi?
        3. **Ẩm thực**: 3 món ăn "must-try".
        4. **Địa điểm check-in**: 3 địa điểm nổi tiếng nhất tại đây.
        
        Trình bày bằng Markdown, dùng các emoji sinh động. Không cần quá dài dòng.
        `;

        const res = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'text', model: 'gemini-2.5-flash', contents: prompt })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          const msg = errData?.error?.message || errData?.error || 'Request failed';
          throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
        }
        const data = await res.json();
        return data.text || "Không thể tải bài viết lúc này.";
    } catch (error) {
        return "Đã xảy ra lỗi khi tải bài viết.";
    }
};

export const generateDestinationImage = async (destinationName: string): Promise<string | null> => {
  try {
    const width = 1600;
    const height = 900;
    const model = 'flux';
    const reasoning = `You identify the single most iconic landmark for the location "${destinationName}". Return ONLY JSON with keys: landmark, city, country, image_prompt. The image_prompt must be a concise English prompt for a realistic editorial photograph focused on the chosen landmark in its city and country, avoiding elements from other cities. No additional text.`;
    const res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'text', model: 'gemini-2.5-flash', contents: reasoning })
    });
    let landmark = '';
    let city = '';
    let country = '';
    let imagePrompt = '';
    if (res.ok) {
      const data = await res.json();
      const text = data.text || '';
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start !== -1 && end !== -1 && end > start) {
        const jsonStr = text.slice(start, end + 1);
        try {
          const obj = JSON.parse(jsonStr);
          landmark = obj.landmark || '';
          city = obj.city || '';
          country = obj.country || '';
          imagePrompt = obj.image_prompt || '';
        } catch {}
      }
    }
    const finalPrompt = imagePrompt && imagePrompt.trim().length > 0
      ? `${imagePrompt}. Authentic editorial photo, realistic lighting and colors, high-resolution, detailed textures. No text, no logo, no watermark. Single location only.`
      : `Authentic editorial photo of ${landmark || destinationName}, ${city ? city + ', ' : ''}${country}. Realistic lighting, high-resolution, detailed textures. No text, no logo, no watermark. Single location only.`;
    const encoded = encodeURIComponent(finalPrompt);
    const url = `https://image.pollinations.ai/prompt/${encoded}?width=${width}&height=${height}&model=${model}&nologo=true`;
    return url;
  } catch (error) {
    console.error("Error generating image:", error);
    return null;
  }
};
