import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import DestinationCard from './components/DestinationCard';
import AIPlanner from './components/AIPlanner';
import Footer from './components/Footer';
import ReviewPage from './components/ReviewPage';
import UserDashboard from './components/UserDashboard';
import ForumPage from './components/ForumPage';
import MessagePage from './components/MessagePage';
import { ViewState, Destination } from './types';
import { POPULAR_DESTINATIONS } from './constants';

// Interface for the review data state
interface ReviewTarget {
  name: string;
  imageUrl?: string;
  rating?: number;
  reviews?: number;
  location?: string;
  category?: string; // destination, hotel, restaurant
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.HOME);
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);
  const [viewData, setViewData] = useState<any>(null);

  useEffect(() => {
    const handlePath = () => {
      const path = window.location.pathname;
      if (path === '/dashboard') setCurrentView(ViewState.USER);
      else if (path === '/friends') {
        setCurrentView(ViewState.USER);
        setViewData({ tab: 'friends' });
      }
      else if (path === '/planner') setCurrentView(ViewState.PLANNER);
      else if (path === '/forum') setCurrentView(ViewState.FORUM);
      else if (path === '/message') setCurrentView(ViewState.MESSAGE);
      else setCurrentView(ViewState.HOME);
    };

    handlePath();
    window.addEventListener('popstate', handlePath);
    return () => window.removeEventListener('popstate', handlePath);
  }, []);

  const navigate = (view: ViewState, data?: any) => {
    setCurrentView(view);
    setViewData(data || null);
    
    let url = '/';
    if (view === ViewState.USER) {
        if (data?.tab === 'friends') url = '/friends';
        else url = '/dashboard';
    }
    else if (view === ViewState.PLANNER) url = '/planner';
    else if (view === ViewState.FORUM) url = '/forum';
    else if (view === ViewState.MESSAGE) url = '/message';

    window.history.pushState({}, '', url);
  };

  // Handler when clicking a card
  const handleDestinationClick = (dest: Destination) => {
    setReviewTarget({
      name: dest.name,
      imageUrl: dest.imageUrl,
      rating: dest.rating,
      reviews: dest.reviews,
      location: dest.location,
      category: 'destination'
    });
    setCurrentView(ViewState.REVIEW);
  };

  // Handler when using the Search Bar (Tra cứu)
  const handleSearch = (location: string, category: string = 'destination') => {
    setReviewTarget({
      name: location,
      category: category
      // No image or extra details for custom search initially
    });
    setCurrentView(ViewState.REVIEW);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {currentView !== ViewState.REVIEW && currentView !== ViewState.USER && (
        <Navbar currentView={currentView} onChangeView={navigate} />
      )}

      <main className="flex-grow">
        {currentView === ViewState.HOME && (
          <>
            <Hero onSearch={handleSearch} />

            {/* Featured Section */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
              <div className="flex justify-between items-end mb-10">
                <div>
                  <h2 className="text-3xl md:text-4xl font-serif font-bold text-gray-900 mb-2">Điểm đến phổ biến tại Việt Nam</h2>
                  <p className="text-gray-500">Những địa điểm du lịch trong nước được yêu thích nhất</p>
                </div>
                <button className="hidden md:block text-brand-600 font-semibold hover:text-brand-800 transition-colors">
                  Xem tất cả &rarr;
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {POPULAR_DESTINATIONS.map(dest => (
                  <DestinationCard
                    key={dest.id}
                    destination={dest}
                    onClick={() => handleDestinationClick(dest)}
                  />
                ))}
              </div>
            </div>

            {/* Value Prop Section */}
            <div className="bg-brand-50 py-20">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
                  <div className="relative">
                    <img src="https://picsum.photos/id/1040/600/700" alt="App Preview" className="rounded-3xl shadow-2xl z-10 relative" />
                  </div>
                  <div>
                    <span className="text-brand-600 font-bold tracking-wider text-sm uppercase mb-2 block">Công nghệ AI tiên tiến</span>
                    <h2 className="text-4xl font-serif font-bold text-gray-900 mb-6">Lên kế hoạch chuyến đi chỉ trong vài giây</h2>
                    <p className="text-gray-600 mb-8 text-lg leading-relaxed">
                      Không còn phải mở hàng chục tab để so sánh giá vé hay đọc review. We2Go tổng hợp dữ liệu thời gian thực, cá nhân hóa lịch trình và gợi ý những "viên ngọc ẩn" mà chỉ dân bản địa mới biết.
                    </p>
                    <ul className="space-y-4 mb-10">
                      {[
                        'Tìm kiếm khách sạn & vé máy bay giá tốt nhất',
                        'Tự động tối ưu lịch trình theo sở thích',
                        'Hỗ trợ 24/7 với trợ lý ảo thông minh'
                      ].map((item, i) => (
                        <li key={i} className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
                            <div className="w-2 h-2 bg-brand-600 rounded-full"></div>
                          </div>
                          <span className="font-medium text-gray-800">{item}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => navigate(ViewState.PLANNER)}
                      className="bg-brand-600 text-white px-8 py-4 rounded-xl font-bold shadow-lg hover:bg-brand-700 transition-all"
                    >
                      Thử ngay bây giờ
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {currentView === ViewState.PLANNER && (
          <AIPlanner onBack={() => navigate(ViewState.HOME)} />
        )}

        {currentView === ViewState.REVIEW && reviewTarget && (
          <ReviewPage
            destinationName={reviewTarget.name}
            imageUrl={reviewTarget.imageUrl}
            rating={reviewTarget.rating}
            reviews={reviewTarget.reviews}
            locationInfo={reviewTarget.location}
            category={reviewTarget.category || 'destination'}
            onBack={() => navigate(ViewState.HOME)}
          />
        )}

        {currentView === ViewState.USER && (
          <UserDashboard 
            onBack={() => navigate(ViewState.HOME)} 
            onSearch={handleSearch} 
            initialTab={viewData?.tab}
            onNavigate={navigate}
          />
        )}

        {currentView === ViewState.FORUM && (
          <ForumPage onBack={() => navigate(ViewState.HOME)} />
        )}

        {currentView === ViewState.MESSAGE && (
          <MessagePage 
            onBack={() => navigate(ViewState.HOME)} 
            initialChat={viewData}
          />
        )}
      </main>

      {/* Chatbot removed as requested */}
      {currentView !== ViewState.REVIEW && currentView !== ViewState.MESSAGE && <Footer />}
    </div>
  );
};

export default App;
