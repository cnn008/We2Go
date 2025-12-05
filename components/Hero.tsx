import React, { useState } from 'react';
import { Search, MapPin, Building2, UtensilsCrossed, Map } from 'lucide-react';

interface HeroProps {
  onSearch: (location: string, category: string) => void;
}

const Hero: React.FC<HeroProps> = ({ onSearch }) => {
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('destination'); // destination, hotel, restaurant

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleSearch = () => {
    if (location.trim()) {
      onSearch(location, category);
    }
  };

  const categories = [
    { id: 'destination', label: 'Địa danh', icon: Map },
    { id: 'hotel', label: 'Khách sạn', icon: Building2 },
    { id: 'restaurant', label: 'Nhà hàng', icon: UtensilsCrossed },
  ];

  return (
    <div className="relative h-[85vh] w-full flex items-center justify-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://picsum.photos/id/10/1920/1080" 
          alt="Travel Background" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-transparent"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl px-4 text-center">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif font-bold text-white mb-6 leading-tight drop-shadow-lg">
          Khám phá thế giới <br/>
          <span className="text-brand-300 italic">theo cách riêng của bạn</span>
        </h1>
        <p className="text-lg md:text-xl text-white/90 mb-10 max-w-2xl mx-auto font-light">
          Nhập địa điểm bất kỳ, AI sẽ cung cấp thông tin chi tiết, review và lời khuyên du lịch ngay lập tức.
        </p>

        {/* Main Search Bar - Simplified */}
        <div className="max-w-3xl mx-auto mb-4 flex gap-2 justify-center">
            {categories.map((cat) => (
                <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        category === cat.id 
                        ? 'bg-white text-brand-600 shadow-lg' 
                        : 'bg-black/30 text-white hover:bg-black/40 backdrop-blur-sm'
                    }`}
                >
                    <cat.icon size={16} />
                    {cat.label}
                </button>
            ))}
        </div>

        <div className="bg-white p-2 md:p-3 rounded-2xl shadow-2xl max-w-3xl mx-auto flex flex-col md:flex-row gap-2">
          
          <div className="flex-1 relative group">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <MapPin className="h-5 w-5 text-gray-400 group-focus-within:text-brand-500" />
            </div>
            <input 
              type="text" 
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Bạn muốn đi đâu? (VD: Hà Giang, Maldives...)" 
              className="w-full pl-10 pr-4 py-3 md:py-4 rounded-xl bg-gray-50 hover:bg-gray-100 focus:bg-white focus:ring-2 focus:ring-brand-200 focus:outline-none transition-all text-gray-800 font-medium placeholder-gray-500"
            />
          </div>

          <button 
            onClick={handleSearch}
            className="bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 md:py-4 px-8 rounded-xl shadow-lg transform hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Search className="w-5 h-5" />
            <span>Tra cứu</span>
          </button>
        </div>
        
        {/* Badges removed as requested */}
        <div className="mt-8 flex justify-center gap-4 text-white/80 text-sm">
             <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-400 rounded-full"></span> Hỗ trợ bởi Gemini AI</span>
        </div>
      </div>
    </div>
  );
};

export default Hero;