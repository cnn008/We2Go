
import { TravelPlanRequest, AIResponse, GroundingChunk } from '../types';
import { getWeather } from './weatherService';
import { userService } from './userService';

 

export const generateTravelPlan = async (request: TravelPlanRequest): Promise<AIResponse> => {
  const { destination, duration, budget, travelers, interests } = request;

  // 1. Fetch Weather Data first
  let weatherContext = "";
  try {
    const weatherLocation = await resolveCityForWeather(destination);
    const weather = await getWeather(weatherLocation);
    if (weather) {
      weatherContext = `
      Thông tin THỜI TIẾT THỰC TẾ hiện tại tại ${weatherLocation} (gần ${destination}):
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

export const resolveCityForWeather = async (location: string): Promise<string> => {
  try {
    const res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'text',
        model: 'gemini-2.5-flash',
        contents: `Identify the best Province or City name to use for checking weather via OpenWeatherMap API for the location "${location}". 
        If "${location}" is a landmark or tourist attraction, return the Province or major City it belongs to (e.g., "Fansipan" -> "Lao Cai", "Bà Nà Hills" -> "Da Nang").
        If it is already a city or province, return it as is.
        Return ONLY the name (without "Province" or "City" suffix if possible, unless needed for OpenWeatherMap).
        Prefer the Vietnamese name without diacritics if English fails, or standard English name.`
      })
    });
    if (res.ok) {
      const data = await res.json();
      return data.text ? data.text.trim() : location;
    }
  } catch (e) {
    console.error("Error resolving city for weather:", e);
  }
  return location;
};

// Helper to handle streaming response
const streamGeminiResponse = async (
    res: Response, 
    onUpdate: (text: string) => void
): Promise<string> => {
    if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error?.message || errData?.error || 'Network response was not ok');
    }

    // Check if response is JSON (fallback for non-streaming server or error)
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.error) {
            const errorMsg = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
            onUpdate(`**Lỗi:** ${errorMsg}`);
            return errorMsg;
        }
        const text = data.text || "";
        onUpdate(text);
        return text;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        
        const lines = buffer.split('\n');
        // Keep the last line in buffer as it might be incomplete
        buffer = lines.pop() || "";
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            if (!trimmedLine) continue;

            if (trimmedLine.startsWith('data: ')) {
                const dataStr = trimmedLine.slice(6);
                if (dataStr === '[DONE]') continue;
                try {
                    const data = JSON.parse(dataStr);
                    if (data.text) {
                        fullText += data.text;
                        onUpdate(fullText);
                    }
                    if (data.error) {
                        console.error("Stream error from server:", data.error);
                        fullText += `\n\n**Lỗi từ hệ thống:** ${data.error}`;
                        onUpdate(fullText);
                    }
                } catch (e) {
                    console.error("Error parsing SSE data", e);
                }
            }
        }
    }
    
    // Process any remaining buffer (though usually SSE ends with newlines)
    if (buffer.trim().startsWith('data: ')) {
         try {
            const dataStr = buffer.trim().slice(6);
            if (dataStr !== '[DONE]') {
                const data = JSON.parse(dataStr);
                if (data.text) {
                    fullText += data.text;
                    onUpdate(fullText);
                }
            }
         } catch (e) {}
    }

    return fullText;
};

export const generateDestinationReview = async (
    destinationName: string, 
    category: string = 'destination',
    onStreamUpdate?: (text: string) => void
): Promise<string> => {
    // Check credit
    const hasCredit = await userService.checkAndDeductCredit();
    if (!hasCredit) {
        const errorMsg = "⚠️ **HẾT LƯỢT TRA CỨU MIỄN PHÍ**\n\nBạn đã sử dụng hết 5 lượt tra cứu miễn phí hôm nay hoặc chưa đăng nhập.\n\n👉 Vui lòng **Đăng nhập** hoặc **Nâng cấp gói Plus** để tiếp tục.";
        if (onStreamUpdate) onStreamUpdate(errorMsg);
        return errorMsg;
    }

    // Log history
    userService.logSearchHistory(destinationName, category).catch(console.error);

    try {
        const weatherLocation = await resolveCityForWeather(destinationName);
        const weather = await getWeather(weatherLocation);
        let weatherText = "";
        if (weather) {
            weatherText = `Hiện tại: ${weather.temp}°C, ${weather.description}.`;
        }

        let prompt = "";

        if (category === 'hotel') {
            prompt = `
            Bạn là một chuyên gia về khách sạn và lưu trú. Hãy cung cấp thông tin chi tiết về các khách sạn tại **${destinationName}** (hoặc khu vực lân cận nếu ${destinationName} là một khách sạn cụ thể).
            Thông tin thời tiết thực tế (tại ${weatherLocation}): ${weatherText}

            Nếu **${destinationName}** là tên một khách sạn cụ thể, hãy review chi tiết về nó.
            Nếu **${destinationName}** là một địa điểm/thành phố, hãy gợi ý 3-5 khách sạn tốt nhất ở đó theo các phân khúc (Sang trọng, Tầm trung, Giá rẻ).

            Nội dung bao gồm:
            1. **Tổng quan**: Giới thiệu chung.
            2. **Đánh giá chi tiết**: Phòng ốc, tiện nghi, dịch vụ.
            3. **Ưu/Nhược điểm**: Những điểm nổi bật và hạn chế.
            4. **Giá tham khảo**: Mức giá trung bình.
            5. **Lời khuyên**: Nên đặt phòng loại nào, thời điểm nào giá tốt.

            TUYỆT ĐỐI KHÔNG thêm thông tin về địa điểm tham quan, nhà hàng hay lịch trình du lịch trừ khi liên quan trực tiếp đến khách sạn. Tập trung hoàn toàn vào KHÁCH SẠN.
            Trình bày bằng Markdown, dùng các emoji sinh động.
            `;
        } else if (category === 'restaurant') {
            prompt = `
            Bạn là một chuyên gia ẩm thực (food critic). Hãy cung cấp thông tin chi tiết về các nhà hàng, quán ăn tại **${destinationName}** (hoặc khu vực lân cận nếu ${destinationName} là một nhà hàng cụ thể).
            Thông tin thời tiết thực tế (tại ${weatherLocation}): ${weatherText}

            Nếu **${destinationName}** là tên một nhà hàng/quán ăn cụ thể, hãy review chi tiết về nó.
            Nếu **${destinationName}** là một địa điểm/thành phố, hãy gợi ý 3-5 nhà hàng/quán ăn ngon nhất ở đó (Đặc sản địa phương, View đẹp, hoặc Sang trọng).

            Nội dung bao gồm:
            1. **Tổng quan**: Phong cách ẩm thực, không gian.
            2. **Món Must-Try**: Các món ăn đặc sắc nhất định phải thử.
            3. **Đánh giá**: Hương vị, phục vụ, vệ sinh.
            4. **Giá tham khảo**: Mức giá trung bình/người.
            5. **Địa chỉ/Giờ mở cửa**: Thông tin cơ bản.

            TUYỆT ĐỐI KHÔNG thêm thông tin về khách sạn, địa điểm tham quan hay lịch trình du lịch. Tập trung hoàn toàn vào ẨM THỰC và NHÀ HÀNG.
            Trình bày bằng Markdown, dùng các emoji sinh động.
            `;
        } else {
            // Default: Destination review
            prompt = `
            Viết một bài review (đánh giá) du lịch ngắn gọn, hấp dẫn về **${destinationName}**.
            Thông tin thời tiết thực tế (tại ${weatherLocation}): ${weatherText}

            Nội dung bao gồm:
            1. **Tổng quan**: Vẻ đẹp và sức hút của nơi này.
            2. **Thời điểm lý tưởng**: Mùa nào đẹp nhất để đi?
            3. **Ẩm thực**: 3 món ăn "must-try".
            4. **Địa điểm check-in**: 3 địa điểm nổi tiếng nhất tại đây.
            
            Trình bày bằng Markdown, dùng các emoji sinh động. Không cần quá dài dòng.
            `;
        }

        const res = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                type: 'text', 
                model: 'gemini-2.5-flash', 
                contents: prompt,
                stream: !!onStreamUpdate // Enable streaming if callback provided
            })
        });
        
        if (onStreamUpdate) {
            return await streamGeminiResponse(res, onStreamUpdate);
        } else {
            if (!res.ok) {
                const errData = await res.json().catch(() => null);
                const msg = errData?.error?.message || errData?.error || 'Request failed';
                throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
            }
            const data = await res.json();
            return data.text || "Không thể tải bài viết lúc này.";
        }
    } catch (error) {
        console.error("Error in generateDestinationReview:", error);
        throw error;
    }
};

export const continueDestinationChat = async (
    destinationName: string, 
    category: string, 
    history: {role: string, content: string}[], 
    newMessage: string,
    initialContext: string = "",
    onStreamUpdate?: (text: string) => void
): Promise<string> => {
    try {
        // Limit history to last 10 messages to keep context manageable but sufficient
        const limitedHistory = history.slice(-10);
        
        // Construct a conversation history string
        const conversationStr = limitedHistory.map(msg => `${msg.role === 'user' ? 'User' : 'AI'}: ${msg.content}`).join('\n');
        
        const prompt = `
        Bạn là hướng dẫn viên du lịch am hiểu về **${destinationName}**.
        Người dùng đang xem thông tin về danh mục: ${category}.
        
        Dưới đây là thông tin bài viết review mà người dùng đang xem (để bạn hiểu ngữ cảnh):
        ---
        ${initialContext}
        ---

        Lịch sử trò chuyện gần đây (tối đa 10 câu):
        ${conversationStr}
        
        Câu hỏi mới của User: ${newMessage}
        
        Hãy trả lời câu hỏi của người dùng dựa trên thông tin bài viết review ở trên và kiến thức của bạn. 
        Tập trung vào ${destinationName}. Ngắn gọn, súc tích, hữu ích.
        Nếu thông tin có trong bài review, hãy nhắc lại. Nếu không, hãy dùng kiến thức của bạn để trả lời.
        `;

        const res = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'text',
                model: 'gemini-2.5-flash',
                contents: prompt,
                stream: !!onStreamUpdate
            })
        });
        
        if (onStreamUpdate) {
            return await streamGeminiResponse(res, onStreamUpdate);
        } else {
            if (!res.ok) throw new Error('Failed');
            const data = await res.json();
            return data.text || "Xin lỗi, tôi không thể trả lời lúc này.";
        }
    } catch (e) {
        return "Đã có lỗi xảy ra.";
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
