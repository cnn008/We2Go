
import React, { useState } from 'react';
import { Sparkles, Send, Loader2, MapPin, Calendar, Wallet, Users, ArrowLeft, ExternalLink, CloudSun } from 'lucide-react';
import { generateTravelPlan } from '../services/geminiService';
import { TravelPlanRequest, AIResponse } from '../types';
import ReactMarkdown from 'react-markdown';

interface AIPlannerProps {
  onBack: () => void;
}

const AIPlanner: React.FC<AIPlannerProps> = ({ onBack }) => {
  const [step, setStep] = useState<'form' | 'loading' | 'result'>('form');
  const [formData, setFormData] = useState<TravelPlanRequest>({
    destination: '',
    duration: '',
    budget: 'medium',
    travelers: '2',
    interests: ''
  });
  const [result, setResult] = useState<AIResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep('loading');
    const response = await generateTravelPlan(formData);
    setResult(response);
    setStep('result');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (step === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 pt-24">
        <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-md w-full">
          <div className="w-20 h-20 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6 relative">
            <Loader2 className="w-10 h-10 text-brand-500 animate-spin" />
            <CloudSun className="w-5 h-5 text-orange-400 absolute top-0 right-0 animate-bounce" />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2">Đang lên kế hoạch...</h3>
          <p className="text-gray-500 mb-6">
            AI đang kiểm tra thời tiết, tìm vé máy bay và thiết kế lịch trình tối ưu cho chuyến đi {formData.destination}.
          </p>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div className="h-full bg-brand-500 animate-progress origin-left w-full"></div>
          </div>
          <style>{`
            @keyframes progress {
              0% { transform: scaleX(0); }
              50% { transform: scaleX(0.7); }
              100% { transform: scaleX(1); }
            }
            .animate-progress {
              animation: progress 3s ease-in-out infinite;
            }
          `}</style>
        </div>
      </div>
    );
  }

  if (step === 'result' && result) {
    return (
      <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
        <div className="max-w-5xl mx-auto">
          <button onClick={() => setStep('form')} className="flex items-center gap-2 text-gray-500 hover:text-brand-600 mb-6 transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>Tạo kế hoạch mới</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                  <div className="p-3 bg-brand-100 rounded-xl">
                    <Sparkles className="w-6 h-6 text-brand-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Kế hoạch du lịch: {formData.destination}</h2>
                    <p className="text-gray-500 text-sm">{formData.duration} ngày • {formData.travelers} người • Ngân sách {formData.budget}</p>
                  </div>
                </div>
                
                <div className="prose prose-blue max-w-none prose-headings:font-serif prose-img:rounded-xl">
                  <ReactMarkdown>{result.text}</ReactMarkdown>
                </div>
              </div>
            </div>

            {/* Sidebar: Grounding Sources & Quick Actions */}
            <div className="lg:col-span-1 space-y-6">
              {/* Sources Card */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <ExternalLink className="w-5 h-5 text-brand-500" />
                  Nguồn thông tin
                </h3>
                
                <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar pr-2">
                  {result.groundingChunks.length > 0 ? (
                    result.groundingChunks.map((chunk, idx) => (
                      <div key={idx} className="p-3 bg-gray-50 rounded-xl text-sm hover:bg-gray-100 transition-colors">
                        {chunk.web ? (
                          <a href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="block">
                            <span className="font-medium text-brand-700 block truncate">{chunk.web.title}</span>
                            <span className="text-xs text-gray-500 block mt-1 truncate">{chunk.web.uri}</span>
                          </a>
                        ) : chunk.maps ? (
                          <a href={chunk.maps.uri} target="_blank" rel="noopener noreferrer" className="block">
                             <span className="font-medium text-green-700 block truncate flex items-center gap-1">
                               <MapPin className="w-3 h-3" /> {chunk.maps.title}
                             </span>
                             <span className="text-xs text-gray-500 block mt-1">Google Maps</span>
                          </a>
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-400 text-sm italic">Thông tin được tổng hợp từ kiến thức chung của AI và dữ liệu thời gian thực.</p>
                  )}
                </div>

                <div className="mt-6 pt-6 border-t border-gray-100">
                  <button className="w-full py-3 bg-brand-600 text-white rounded-xl font-bold shadow-lg hover:bg-brand-700 transition-all mb-3">
                    Đặt vé & Khách sạn ngay
                  </button>
                  <button className="w-full py-3 bg-white text-gray-700 border border-gray-200 rounded-xl font-bold hover:bg-gray-50 transition-all">
                    Chia sẻ lịch trình
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Form Step
  return (
    <div className="min-h-screen bg-white pt-24 pb-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-gray-900 mb-4">Thiết kế chuyến đi trong mơ</h2>
          <p className="text-gray-600">Hãy cho AI biết sở thích của bạn, chúng tôi sẽ kiểm tra thời tiết và lên kế hoạch hoàn hảo.</p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-6 md:p-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-400 to-purple-500"></div>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
                  <MapPin className="w-4 h-4 text-brand-500" /> Điểm đến
                </label>
                <input 
                  required
                  name="destination"
                  value={formData.destination}
                  onChange={handleInputChange}
                  type="text" 
                  placeholder="VD: Paris, Đà Nẵng, Kyoto..." 
                  className="w-full p-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-brand-200 focus:bg-white transition-all outline-none font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
                  <Calendar className="w-4 h-4 text-brand-500" /> Thời gian (Ngày)
                </label>
                <input 
                  required
                  name="duration"
                  value={formData.duration}
                  onChange={handleInputChange}
                  type="text" 
                  placeholder="VD: 4 ngày 3 đêm" 
                  className="w-full p-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-brand-200 focus:bg-white transition-all outline-none font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
                  <Wallet className="w-4 h-4 text-brand-500" /> Ngân sách
                </label>
                <select 
                  name="budget"
                  value={formData.budget}
                  onChange={handleInputChange}
                  className="w-full p-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-brand-200 focus:bg-white transition-all outline-none font-medium appearance-none"
                >
                  <option value="Tiết kiệm">Tiết kiệm</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Sang trọng">Sang trọng</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
                  <Users className="w-4 h-4 text-brand-500" /> Số người
                </label>
                <input 
                   name="travelers"
                   value={formData.travelers}
                   onChange={handleInputChange}
                   type="number" 
                   min="1"
                   className="w-full p-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-brand-200 focus:bg-white transition-all outline-none font-medium"
                />
              </div>
              
              <div className="space-y-2 md:col-span-1">
                 <label className="text-sm font-bold text-gray-700 mb-1 block">Loại hình</label>
                 <div className="flex gap-2">
                    <span className="bg-green-100 text-green-700 px-3 py-3 rounded-lg text-sm font-bold flex-1 text-center cursor-pointer border-2 border-transparent hover:border-green-300">Nghỉ dưỡng</span>
                    <span className="bg-blue-100 text-blue-700 px-3 py-3 rounded-lg text-sm font-bold flex-1 text-center cursor-pointer border-2 border-transparent hover:border-blue-300">Khám phá</span>
                 </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
                <Sparkles className="w-4 h-4 text-brand-500" /> Sở thích / Yêu cầu đặc biệt
              </label>
              <textarea 
                name="interests"
                value={formData.interests}
                onChange={handleInputChange}
                rows={3}
                placeholder="VD: Thích chụp ảnh, muốn ăn đồ chay, thích nơi yên tĩnh..." 
                className="w-full p-4 rounded-xl bg-gray-50 border-2 border-transparent focus:border-brand-200 focus:bg-white transition-all outline-none font-medium resize-none"
              ></textarea>
            </div>

            <button 
              type="submit"
              className="w-full bg-gradient-to-r from-brand-600 to-blue-600 text-white font-bold py-5 rounded-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-200 flex items-center justify-center gap-3 text-lg"
            >
              <Sparkles className="w-6 h-6" />
              Lập kế hoạch ngay
            </button>

          </form>
        </div>
      </div>
    </div>
  );
};

export default AIPlanner;
