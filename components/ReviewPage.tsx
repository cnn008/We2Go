
import React, { useEffect, useState } from 'react';
import { ArrowLeft, MapPin, Star, Loader2, Share2, Heart, Image as ImageIcon, X, Maximize2, Cloud, Wind, Droplets, Calendar } from 'lucide-react';
import { generateDestinationReview, generateDestinationImage } from '../services/geminiService';
import { getForecast, DailyForecast, getWeather, WeatherInfo } from '../services/weatherService';
import ReactMarkdown from 'react-markdown';

interface ReviewPageProps {
  destinationName: string;
  imageUrl?: string;
  rating?: number;
  reviews?: number;
  locationInfo?: string;
  onBack: () => void;
}

const ReviewPage: React.FC<ReviewPageProps> = ({ 
    destinationName, 
    imageUrl, 
    rating, 
    reviews, 
    locationInfo,
    onBack 
}) => {
  const [reviewContent, setReviewContent] = useState<string>("");
  const [loadingContent, setLoadingContent] = useState(true);
  
  // State for image management
  const [displayImage, setDisplayImage] = useState<string | null>(imageUrl || null);
  const [loadingImage, setLoadingImage] = useState(!imageUrl);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  // Lightbox state
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Weather states
  const [currentWeather, setCurrentWeather] = useState<WeatherInfo | null>(null);
  const [forecast, setForecast] = useState<DailyForecast[]>([]);

  useEffect(() => {
    // 1. Fetch Review Text
    const fetchReview = async () => {
      setLoadingContent(true);
      const content = await generateDestinationReview(destinationName);
      setReviewContent(content);
      setLoadingContent(false);
    };

    // 2. Fetch Image if not provided
    const fetchImage = async () => {
      if (!imageUrl) {
        setLoadingImage(true);
        const generatedUrl = await generateDestinationImage(destinationName);
        if (generatedUrl) {
            setDisplayImage(generatedUrl);
            setImageLoaded(false);
        } else {
            // Fallback if AI generation fails completely (rare)
            setDisplayImage("https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=2070&auto=format&fit=crop");
            setImageLoaded(false);
        }
        setLoadingImage(false);
      } else {
        setDisplayImage(imageUrl);
        setLoadingImage(false);
      }
    };

    // 3. Fetch Weather Data
    const fetchWeatherData = async () => {
      const current = await getWeather(destinationName);
      setCurrentWeather(current);
      
      const daily = await getForecast(destinationName);
      setForecast(daily);
    };

    fetchReview();
    fetchImage();
    fetchWeatherData();
  }, [destinationName, imageUrl]);

  return (
    <div className="min-h-screen bg-white">
      {/* Lightbox Modal */}
      {isLightboxOpen && displayImage && (
        <div 
          className="fixed inset-0 z-[60] bg-black bg-opacity-95 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button 
            className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors"
            onClick={() => setIsLightboxOpen(false)}
          >
            <X className="w-8 h-8" />
          </button>
          <img 
            src={displayImage} 
            alt={destinationName} 
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking image
          />
          <div className="absolute bottom-6 left-0 w-full text-center text-white/80 text-sm font-medium">
            {destinationName}
          </div>
        </div>
      )}

      {/* Hero Header with Dynamic Image */}
      <div className="relative h-[50vh] w-full bg-gray-900 overflow-hidden group">
        
        {loadingImage ? (
             <div className="w-full h-full flex flex-col items-center justify-center text-white/80">
                 <Loader2 className="w-10 h-10 animate-spin mb-2" />
                 <div className="flex items-center gap-2 text-sm font-medium">
                    <ImageIcon className="w-4 h-4" />
                    AI đang tạo ảnh, hãy chờ một lát!
                 </div>
             </div>
        ) : (
            <div className="relative w-full h-full cursor-zoom-in" onClick={() => setIsLightboxOpen(true)}>
              <img 
                src={displayImage || ""} 
                alt={destinationName} 
                className="w-full h-full object-cover animate-fade-in transition-transform duration-700 group-hover:scale-105"
                onLoad={() => setImageLoaded(true)}
                onError={() => { setDisplayImage("https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=2070&auto=format&fit=crop"); setImageLoaded(true); }}
              />
              {!imageLoaded && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                  <Loader2 className="w-8 h-8 animate-spin mb-2" />
                  <div className="text-sm font-medium">AI đang tạo ảnh, hãy chờ một lát!</div>
                </div>
              )}
              {/* Hint for lightbox */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/50 backdrop-blur-sm text-white px-4 py-2 rounded-full pointer-events-none flex items-center gap-2">
                 <Maximize2 className="w-4 h-4" /> Xem toàn màn hình
              </div>
            </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none"></div>
        
        <div className="absolute top-6 left-6 md:left-10 z-10">
            <button 
                onClick={onBack}
                className="bg-white/20 backdrop-blur-md hover:bg-white/30 text-white p-3 rounded-full transition-all"
            >
                <ArrowLeft className="w-6 h-6" />
            </button>
        </div>

        <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 text-white pointer-events-none">
            <div className="max-w-7xl mx-auto">
                {locationInfo && (
                    <div className="flex items-center gap-2 text-brand-200 font-bold tracking-wider mb-2 text-sm uppercase">
                        <MapPin className="w-4 h-4" /> {locationInfo}
                    </div>
                )}
                <h1 className="text-4xl md:text-6xl font-serif font-bold mb-4 drop-shadow-lg">{destinationName}</h1>
                
                {rating && (
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1 bg-yellow-500/90 px-3 py-1 rounded-lg text-black font-bold">
                            <Star className="w-4 h-4 fill-black" /> {rating}
                        </div>
                        {reviews && <span className="text-white/80">{reviews} đánh giá</span>}
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="max-w-7xl mx-auto px-4 py-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Column: AI Content */}
            <div className="lg:col-span-2">
                <div className="bg-white rounded-3xl shadow-xl p-8 md:p-10 border border-gray-100 h-full">
                    <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-100">
                        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                            <Share2 className="w-6 h-6 text-brand-500" />
                            Thông tin từ AI
                        </h2>
                        <button className="p-2 rounded-full border border-gray-200 hover:bg-pink-50 text-pink-500 transition-colors">
                            <Heart className="w-5 h-5" />
                        </button>
                    </div>

                    {loadingContent ? (
                        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                            <Loader2 className="w-12 h-12 text-brand-500 animate-spin mb-4" />
                            <p className="animate-pulse">Đang tổng hợp thông tin thời tiết và viết bài review...</p>
                        </div>
                    ) : (
                        <div className="prose prose-lg prose-blue max-w-none prose-headings:font-serif prose-img:rounded-xl text-gray-600">
                            <ReactMarkdown>{reviewContent}</ReactMarkdown>
                        </div>
                    )}

                    <div className="mt-12 p-6 bg-brand-50 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
                        <div>
                            <h3 className="text-xl font-bold text-brand-900 mb-1">Bạn muốn đến đây?</h3>
                            <p className="text-brand-700">We2Go có thể giúp bạn lên lịch trình chi tiết ngay bây giờ.</p>
                        </div>
                        <button 
                            className="bg-brand-600 hover:bg-brand-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg transition-all whitespace-nowrap"
                        >
                            Đặt vé ngay
                        </button>
                    </div>
                </div>
            </div>

            {/* Right Column: Weather Widget & Details */}
            <div className="lg:col-span-1 space-y-6">
                {/* Weather Widget */}
                <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-3xl p-6 text-white shadow-xl">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <Cloud className="w-5 h-5" /> Thời tiết
                        </h3>
                        <span className="text-blue-100 text-sm">Hôm nay</span>
                    </div>

                    {currentWeather ? (
                        <div className="mb-8">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-5xl font-bold mb-2">{currentWeather.temp}°</div>
                                    <div className="text-blue-100 capitalize font-medium">{currentWeather.description}</div>
                                </div>
                                <img 
                                    src={`https://openweathermap.org/img/wn/${currentWeather.icon}@4x.png`} 
                                    alt="Weather Icon"
                                    className="w-24 h-24 drop-shadow-lg"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mt-6">
                                <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
                                    <Droplets className="w-5 h-5 text-blue-200" />
                                    <div>
                                        <div className="text-xs text-blue-200">Độ ẩm</div>
                                        <div className="font-bold">{currentWeather.humidity}%</div>
                                    </div>
                                </div>
                                <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
                                    <Wind className="w-5 h-5 text-blue-200" />
                                    <div>
                                        <div className="text-xs text-blue-200">Gió</div>
                                        <div className="font-bold">{currentWeather.windSpeed} m/s</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="h-40 flex items-center justify-center text-blue-100">
                            <Loader2 className="w-8 h-8 animate-spin" />
                        </div>
                    )}

                    {/* Forecast List */}
                    <div className="border-t border-white/20 pt-4">
                        <h4 className="text-sm font-bold mb-3 flex items-center gap-2 text-blue-100">
                            <Calendar className="w-4 h-4" /> Dự báo các ngày tới
                        </h4>
                        <div className="space-y-3">
                            {forecast.length > 0 ? (
                                forecast.map((day, index) => (
                                    <div key={index} className="flex items-center justify-between text-sm">
                                        <div className="w-16 font-medium text-blue-100">{day.dayOfWeek}</div>
                                        <div className="flex items-center gap-2 flex-1">
                                            <img 
                                                src={`https://openweathermap.org/img/wn/${day.icon}.png`} 
                                                alt="" 
                                                className="w-8 h-8"
                                            />
                                            <span className="capitalize truncate text-xs">{day.description}</span>
                                        </div>
                                        <div className="font-bold">{day.temp}°</div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-xs text-blue-200 text-center py-2">Không có dữ liệu dự báo</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Additional Info Widget (Placeholder for future) */}
                <div className="bg-white rounded-3xl p-6 shadow-lg border border-gray-100">
                    <h3 className="font-bold text-gray-900 mb-4">Mẹo du lịch</h3>
                    <ul className="space-y-3 text-sm text-gray-600">
                        <li className="flex gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5"></div>
                            Đặt phòng trước ít nhất 2 tuần để có giá tốt.
                        </li>
                        <li className="flex gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5"></div>
                            Mang theo ô/dù nếu đi vào mùa mưa.
                        </li>
                        <li className="flex gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5"></div>
                            Thử các món ăn đường phố vào buổi tối.
                        </li>
                    </ul>
                </div>
            </div>
        </div>
      </div>
      <style>{`
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .animate-fade-in {
            animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default ReviewPage;
