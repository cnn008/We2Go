import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { 
  Map, LayoutDashboard, History, Heart, Calendar, Settings, 
  PanelLeft, PanelLeftClose, Search, Bell, Sparkles, MapPin, 
  Utensils, Bookmark, Plane, Star, Ticket, Clock, MoreHorizontal, LogOut, User, Mail, Phone, Home, ArrowLeft
} from 'lucide-react';

interface Props {
  onBack: () => void;
  onSearch: (query: string) => void;
}

const UserDashboard: React.FC<Props> = ({ onBack, onSearch }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState<{name: string, email: string, avatar: string | null} | null>(null);
  
  // Form state for settings
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    address: '',
    phone: ''
  });

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      const u = data.user;
      if (u) {
        const meta: any = u.user_metadata || {};
        setUser({
            name: meta.name || meta.full_name || 'Người dùng We2Go',
            email: u.email || '',
            avatar: meta.picture || null
        });
        setProfileForm({
            name: meta.name || meta.full_name || '',
            email: u.email || '',
            address: meta.address || '',
            phone: meta.phone || ''
        });
      }
    };
    init();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onBack();
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, we would update Supabase user metadata here
    const { error } = await supabase.auth.updateUser({
        data: {
            name: profileForm.name,
            address: profileForm.address,
            phone: profileForm.phone
        }
    });

    if (!error) {
        setUser(prev => prev ? ({ ...prev, name: profileForm.name }) : null);
        alert('Cập nhật thông tin thành công!');
    } else {
        alert('Có lỗi xảy ra: ' + error.message);
    }
  };

  const SidebarItem = ({ icon: IconComp, label, active, onClick }: any) => (
    <div 
        onClick={onClick}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all duration-200 group ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}
    >
        <IconComp size={20} />
        <span className="font-medium text-sm">{label}</span>
        {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>}
    </div>
  );

  const MOCK_STATS = [
    { label: 'Địa điểm đã lưu', value: '24', icon: Bookmark, color: 'text-blue-600 bg-blue-50', trend: '+2 mới' },
    { label: 'Chuyến đi sắp tới', value: '03', icon: Plane, color: 'text-emerald-600 bg-emerald-50', trend: 'Tháng tới' },
    { label: 'Đánh giá đã viết', value: '12', icon: Star, color: 'text-yellow-600 bg-yellow-50', trend: '+1 tuần này' },
    { label: 'Voucher ưu đãi', value: '05', icon: Ticket, color: 'text-purple-600 bg-purple-50', trend: 'Hết hạn sớm' },
  ];

  const MOCK_HISTORY = [
    { id: 1, type: 'destination', title: 'Vịnh Hạ Long, Quảng Ninh', date: 'Vừa xong', image: 'https://images.unsplash.com/photo-1506665531195-3566af2b4dfa?auto=format&fit=crop&w=100&q=80', status: 'Đã lưu' },
    { id: 2, type: 'hotel', title: 'InterContinental Danang', date: '2 giờ trước', image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=100&q=80', status: 'Đã xem' },
    { id: 3, type: 'food', title: 'Nhà hàng Madame Lân', date: '5 giờ trước', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=100&q=80', status: 'Đặt bàn' },
    { id: 4, type: 'destination', title: 'Phố Cổ Hội An', date: 'Hôm qua', image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=100&q=80', status: 'Đã lưu' },
    { id: 5, type: 'hotel', title: 'Hotel de la Coupole - MGallery', date: 'Hôm qua', image: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=100&q=80', status: 'Đã xem' },
  ];

  const StatCard = ({ stat }: any) => (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
        <div className="flex justify-between items-start">
            <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon size={24} />
            </div>
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-500 border border-gray-100">
                {stat.trend}
            </span>
        </div>
        <div className="mt-4">
            <h3 className="text-3xl font-bold text-gray-900">{stat.value}</h3>
            <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
        </div>
    </div>
  );

  const HistoryRow = ({ item }: any) => {
    const getBadgeColor = (type: string) => {
        switch(type) {
            case 'destination': return 'bg-blue-50 text-blue-600 border-blue-100';
            case 'hotel': return 'bg-purple-50 text-purple-600 border-purple-100';
            case 'food': return 'bg-orange-50 text-orange-600 border-orange-100';
            default: return 'bg-gray-50 text-gray-500';
        }
    };

    const getTypeLabel = (type: string) => {
        switch(type) {
            case 'destination': return 'Địa điểm';
            case 'hotel': return 'Khách sạn';
            case 'food': return 'Ăn uống';
            default: return 'Khác';
        }
    };

    return (
        <div className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100 group cursor-pointer">
            <img src={item.image} alt={item.title} className="w-16 h-16 rounded-lg object-cover shadow-sm" />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border ${getBadgeColor(item.type)}`}>
                        {getTypeLabel(item.type)}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock size={10} /> {item.date}
                    </span>
                </div>
                <h4 className="text-gray-900 font-medium truncate group-hover:text-indigo-600 transition-colors">{item.title}</h4>
                <p className="text-xs text-gray-500 mt-0.5">{item.status}</p>
            </div>
            <button className="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
                <MoreHorizontal size={18} />
            </button>
        </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 text-gray-900 font-sans selection:bg-indigo-500/30 fixed inset-0 z-50">
        
        {/* Sidebar */}
        <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} hidden md:flex flex-col border-r border-gray-200 bg-white transition-all duration-300 z-20`}>
            <div className="p-6 flex items-center gap-3">
                <img src="/we2go-removebg-preview.png" alt="We2Go Logo" className="w-10 h-10 object-contain" />
                {isSidebarOpen && <span className="font-bold text-lg tracking-tight text-gray-900">We2Go</span>}
            </div>

            <div className="flex-1 px-3 py-4 space-y-1">
                <SidebarItem icon={LayoutDashboard} label="Tổng quan" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
                <SidebarItem icon={History} label="Lịch sử tra cứu" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
                <div className="pt-4 pb-2">
                    <div className="h-px bg-gray-200 mx-2"></div>
                </div>
                <SidebarItem icon={Settings} label="Cài đặt" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
            </div>

            <div className="p-4 border-t border-gray-200">
                {/* Back to Home Button */}
                 <div 
                    onClick={onBack}
                    className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer text-gray-500 hover:bg-gray-100 hover:text-gray-900 mb-2 ${!isSidebarOpen && 'justify-center'}`}
                >
                    <ArrowLeft size={20} />
                    {isSidebarOpen && <span className="text-sm font-medium">Về trang chủ</span>}
                </div>

                <div className={`flex items-center gap-3 p-2 rounded-xl bg-gray-50 border border-gray-100 ${!isSidebarOpen && 'justify-center'}`}>
                    {user?.avatar ? (
                         <img src={user.avatar} className="w-8 h-8 rounded-full ring-2 ring-white" alt="User" />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold">
                             {(user?.email?.[0] || 'U').toUpperCase()}
                        </div>
                    )}
                   
                    {isSidebarOpen && (
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
                            <button onClick={handleLogout} className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1 mt-1">
                                <LogOut size={10} /> Đăng xuất
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-gray-50">
            
            {/* Header */}
            <header className="h-16 flex items-center justify-between px-6 border-b border-gray-200 bg-white/80 backdrop-blur-md z-10 sticky top-0">
                <div className="flex items-center gap-4">
                    <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 md:block hidden">
                        {isSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeft size={20} />}
                    </button>
                    <div className="relative group">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                        <input 
                            type="text" 
                            placeholder="Tìm kiếm địa điểm, khách sạn..." 
                            className="bg-gray-100 border border-transparent rounded-full py-2 pl-10 pr-4 w-64 md:w-96 text-sm text-gray-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-gray-500"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    onSearch(e.currentTarget.value);
                                }
                            }}
                        />
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500 relative">
                        <Bell size={20} />
                        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                    </button>
                    <button onClick={onBack} className="md:hidden p-2 rounded-full hover:bg-gray-100 text-gray-500">
                        <LogOut size={20} />
                    </button>
                </div>
            </header>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 scroll-smooth">
                <div className="max-w-6xl mx-auto space-y-8">
                    
                    {activeTab === 'dashboard' && (
                        <>
                            {/* Welcome Section */}
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 mb-2">Xin chào, {user?.name}! 👋</h1>
                                <p className="text-gray-500">Bạn đã sẵn sàng cho chuyến phiêu lưu tiếp theo chưa?</p>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {MOCK_STATS.map((stat, idx) => (
                                    <StatCard key={idx} stat={stat} />
                                ))}
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                {/* Main History Column */}
                                <div className="lg:col-span-2 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                            <History size={20} className="text-indigo-600" />
                                            Lịch sử tra cứu gần đây
                                        </h2>
                                        <button className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">Xem tất cả</button>
                                    </div>
                                    
                                    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                                        <div className="divide-y divide-gray-100">
                                            {MOCK_HISTORY.map((item) => (
                                                <HistoryRow key={item.id} item={item} />
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Right Column: Suggestions */}
                                <div className="space-y-6">
                                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                        <Sparkles size={20} className="text-yellow-500" />
                                        Gợi ý cho bạn
                                    </h2>
                                    
                                    <div className="space-y-4">
                                        {/* Suggestion Card 1 */}
                                        <div 
                                            className="group relative h-48 rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all"
                                            onClick={() => onSearch('Hang Sơn Đoòng, Quảng Bình')}
                                        >
                                            <img src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=600&q=80" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" alt="Vietnam" />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                                            <div className="absolute bottom-0 left-0 p-4">
                                                <span className="text-xs font-bold text-yellow-400 mb-1 block">Trending</span>
                                                <h3 className="text-lg font-bold text-white">Khám phá Hang Sơn Đoòng</h3>
                                                <p className="text-xs text-gray-300 mt-1 flex items-center gap-1">
                                                    <MapPin size={12} /> Quảng Bình
                                                </p>
                                            </div>
                                        </div>

                                        {/* Suggestion Card 2 */}
                                        <div 
                                            className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-all cursor-pointer"
                                            onClick={() => onSearch('Ẩm thực Hà Nội')}
                                        >
                                            <div className="flex items-center gap-3 mb-3">
                                                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                                    <Utensils size={18} />
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-gray-900">Ẩm thực Hà Nội</h4>
                                                    <p className="text-xs text-gray-500">5 địa điểm mới</p>
                                                </div>
                                            </div>
                                            <button className="w-full py-2 rounded-lg bg-gray-50 hover:bg-gray-100 text-sm font-medium text-gray-600 transition-colors">
                                                Khám phá ngay
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {activeTab === 'settings' && (
                        <div className="max-w-2xl mx-auto">
                             <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                                <Settings className="w-6 h-6 text-gray-700" /> Cài đặt tài khoản
                             </h2>
                             <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
                                <form onSubmit={handleUpdateProfile} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Họ và tên</label>
                                            <div className="relative">
                                                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                                <input 
                                                    type="text" 
                                                    value={profileForm.name}
                                                    onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                                                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                    placeholder="Nhập họ tên của bạn"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Email</label>
                                            <div className="relative">
                                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                                <input 
                                                    type="email" 
                                                    value={profileForm.email}
                                                    disabled
                                                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 bg-gray-50 text-gray-500 cursor-not-allowed outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Số điện thoại</label>
                                            <div className="relative">
                                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                                <input 
                                                    type="tel" 
                                                    value={profileForm.phone}
                                                    onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                                                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                    placeholder="Nhập số điện thoại"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Địa chỉ</label>
                                            <div className="relative">
                                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                                <input 
                                                    type="text" 
                                                    value={profileForm.address}
                                                    onChange={(e) => setProfileForm({...profileForm, address: e.target.value})}
                                                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                    placeholder="Nhập địa chỉ"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-4 flex justify-end gap-3">
                                        <button 
                                            type="button" 
                                            onClick={() => setActiveTab('dashboard')}
                                            className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 font-medium transition-colors"
                                        >
                                            Hủy
                                        </button>
                                        <button 
                                            type="submit"
                                            className="px-6 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition-all"
                                        >
                                            Lưu thay đổi
                                        </button>
                                    </div>
                                </form>
                             </div>
                        </div>
                    )}

                </div>
            </div>
        </main>
    </div>
  );
};

export default UserDashboard;