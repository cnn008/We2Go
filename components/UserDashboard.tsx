import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { userService, UserProfile, SearchHistoryItem, SavedPlace } from '../services/userService';
import { socialService, FriendProfile } from '../services/socialService';
import { 
  LayoutDashboard, History, Heart, Settings, 
  PanelLeft, PanelLeftClose, Search, Bell, Sparkles, MapPin, 
  Utensils, Bookmark, Star, Clock, MoreHorizontal, LogOut, User, Mail, Phone, Home, ArrowLeft, CreditCard, X, CheckCircle, Copy, Building2, Users, MessageSquare, ThumbsUp, UserPlus
} from 'lucide-react';

import { ViewState } from '../types';

interface Props {
  onBack: () => void;
  onSearch: (query: string) => void;
  initialTab?: string;
  onNavigate?: (view: ViewState, data?: any) => void;
}

const UserDashboard: React.FC<Props> = ({ onBack, onSearch, initialTab, onNavigate }) => {
  const [activeTab, setActiveTab] = useState(initialTab || 'dashboard');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState<{name: string, email: string, avatar: string | null, id: string} | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Subscription Modal State
  const [isSubscribeOpen, setSubscribeOpen] = useState(false);

  // Notifications State
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [requestStatus, setRequestStatus] = useState<Record<string, 'accepted' | 'rejected'>>({});

  // Friends State
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  // Form state for settings
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    address: '',
    phone: ''
  });

  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

    useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      const u = data.user;
      if (u) {
        const meta: any = u.user_metadata || {};
        setUser({
            name: meta.name || meta.full_name || 'Người dùng We2Go',
            email: u.email || '',
            avatar: meta.picture || null,
            id: u.id
        });
        setProfileForm({
            name: meta.name || meta.full_name || '',
            email: u.email || '',
            address: meta.address || '',
            phone: meta.phone || ''
        });
        
        // Fetch Profile from DB
        const userProfile = await userService.getProfile();
        if (userProfile) setProfile(userProfile);
        
        // Fetch History
        loadHistory();
        
        // Fetch Saved Places
        loadSavedPlaces();

        // Fetch Notifications & Friends
        loadNotifications();
        loadFriends();

        // Subscribe to Notifications
        const channel = supabase
            .channel(`notifications:${u.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${u.id}`
                },
                (payload) => {
                    // Refresh notifications when new one arrives
                    loadNotifications();
                }
            )
            .subscribe();

        return () => {
            channel.unsubscribe();
        };
      }
    };
    init();
  }, []);

  const loadHistory = async () => {
      setLoadingHistory(true);
      const data = await userService.getSearchHistory();
      setHistory(data);
      setLoadingHistory(false);
  };

  const loadSavedPlaces = async () => {
      setLoadingSaved(true);
      const data = await userService.getSavedPlaces();
      setSavedPlaces(data);
      setLoadingSaved(false);
  };

  const loadNotifications = async () => {
      const data = await socialService.getNotifications();
      setNotifications(data);
      setUnreadCount(data.filter((n: any) => !n.is_read).length);
  };

  const loadFriends = async () => {
      setLoadingFriends(true);
      try {
        const data = await socialService.getFriends();
        setFriends(data);
      } catch (error) {
        console.error("Error loading friends:", error);
      }
      setLoadingFriends(false);
  };

  const handleAcceptFriend = async (notif: any) => {
      try {
          // notif.entity_id is the friendship_id
          await socialService.acceptFriendRequest(notif.entity_id);
          // Mark notification as read
          await socialService.markNotificationAsRead(notif.id);
          setRequestStatus(prev => ({ ...prev, [notif.id]: 'accepted' }));
          // Reload notifications and friends
          loadNotifications();
          loadFriends();
          // alert("Đã chấp nhận kết bạn!"); // Removing alert for smoother UX
      } catch (e) {
          console.error(e);
          alert("Có lỗi xảy ra");
      }
  };

  const handleRejectFriend = async (notif: any) => {
      try {
          await socialService.rejectFriendRequest(notif.entity_id);
          await socialService.markNotificationAsRead(notif.id);
          setRequestStatus(prev => ({ ...prev, [notif.id]: 'rejected' }));
          loadNotifications();
          loadFriends();
          // alert("Đã từ chối kết bạn.");
      } catch (e) {
          console.error(e);
          alert("Có lỗi xảy ra");
      }
  };

  const handleNotificationClick = async (notif: any) => {
      if (!notif.is_read) {
          await socialService.markNotificationAsRead(notif.id);
          loadNotifications();
      }
      // Navigate or handle based on type if needed
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onBack();
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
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

  // Payment Logic
  const handlePaymentSuccess = async () => {
      // In a real app, this should be triggered by a webhook or admin approval
      // For this demo, we simulate a successful upgrade
      if (confirm("Xác nhận bạn đã chuyển khoản thành công?")) {
          const success = await userService.confirmPaymentAndUpgrade();
          if (success) {
              alert("Nâng cấp thành công! Bạn đã nhận được 100 Credit.");
              const updatedProfile = await userService.getProfile();
              if (updatedProfile) setProfile(updatedProfile);
              setSubscribeOpen(false);
          } else {
              alert("Có lỗi xảy ra khi cập nhật tài khoản.");
          }
      }
  };

  const SidebarItem = ({ icon: IconComp, label, active, onClick, disabled }: any) => (
    <div 
        onClick={!disabled ? onClick : undefined}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
            disabled 
            ? 'opacity-50 cursor-not-allowed text-gray-400' 
            : 'cursor-pointer ' + (active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900')
        }`}
    >
        <IconComp size={20} />
        <span className="font-medium text-sm">{label}</span>
        {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>}
    </div>
  );

  const StatCard = ({ label, value, icon: Icon, color, trend, onClick }: any) => (
    <div 
        onClick={onClick}
        className={`bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 ${onClick ? 'cursor-pointer' : ''}`}
    >
        <div className="flex justify-between items-start">
            <div className={`p-3 rounded-xl ${color}`}>
                <Icon size={24} />
            </div>
            {trend && (
                <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-500 border border-gray-100">
                    {trend}
                </span>
            )}
        </div>
        <div className="mt-4">
            <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
            <p className="text-sm text-gray-500 mt-1">{label}</p>
        </div>
    </div>
  );

  const HistoryRow = ({ item }: { item: SearchHistoryItem }) => {
    const getBadgeColor = (cat: string) => {
        switch(cat) {
            case 'destination': return 'bg-blue-50 text-blue-600 border-blue-100';
            case 'hotel': return 'bg-purple-50 text-purple-600 border-purple-100';
            case 'restaurant': return 'bg-orange-50 text-orange-600 border-orange-100';
            default: return 'bg-gray-50 text-gray-500';
        }
    };

    const getTypeLabel = (cat: string) => {
        switch(cat) {
            case 'destination': return 'Địa điểm';
            case 'hotel': return 'Khách sạn';
            case 'restaurant': return 'Nhà hàng';
            default: return 'Khác';
        }
    };

    return (
        <div className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100 group cursor-pointer">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getBadgeColor(item.category)}`}>
                 <Search size={20} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border ${getBadgeColor(item.category)}`}>
                        {getTypeLabel(item.category)}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock size={10} /> {new Date(item.created_at).toLocaleDateString('vi-VN')}
                    </span>
                </div>
                <h4 className="text-gray-900 font-medium truncate group-hover:text-indigo-600 transition-colors">{item.query}</h4>
            </div>
            <button className="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
                <MoreHorizontal size={18} />
            </button>
        </div>
    );
  };

  const SavedPlaceRow = ({ item }: { item: SavedPlace }) => {
    return (
        <div className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100 group cursor-pointer">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-blue-50 text-blue-600 border-blue-100">
                 <Building2 size={20} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border bg-blue-50 text-blue-600 border-blue-100">
                        {item.category || 'Địa điểm'}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock size={10} /> {new Date(item.created_at).toLocaleDateString('vi-VN')}
                    </span>
                </div>
                <h4 className="text-gray-900 font-medium truncate group-hover:text-indigo-600 transition-colors">{item.name}</h4>
                {item.address && <p className="text-xs text-gray-500 truncate">{item.address}</p>}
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

            <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto custom-scrollbar">
                <SidebarItem icon={LayoutDashboard} label="Tổng quan" active={activeTab === 'dashboard'} onClick={() => {
                    setActiveTab('dashboard');
                    if (onNavigate) onNavigate(ViewState.USER, { tab: 'dashboard' });
                }} />
                <SidebarItem icon={Users} label="Bạn bè" active={activeTab === 'friends'} onClick={() => {
                    setActiveTab('friends');
                    if (onNavigate) onNavigate(ViewState.USER, { tab: 'friends' });
                }} />
                <SidebarItem icon={History} label="Lịch sử tra cứu" active={activeTab === 'history'} onClick={() => {
                    setActiveTab('history');
                    if (onNavigate) onNavigate(ViewState.USER, { tab: 'history' });
                }} />
                <SidebarItem 
                    icon={Bookmark} 
                    label="Địa điểm đã lưu" 
                    active={activeTab === 'saved'} 
                    onClick={() => {
                        setActiveTab('saved');
                        if (onNavigate) onNavigate(ViewState.USER, { tab: 'saved' });
                    }} 
                    disabled={savedPlaces.length === 0}
                />
                <div className="pt-4 pb-2">
                    <div className="h-px bg-gray-200 mx-2"></div>
                </div>
                <SidebarItem icon={Settings} label="Cài đặt" active={activeTab === 'settings'} onClick={() => {
                    setActiveTab('settings');
                    if (onNavigate) onNavigate(ViewState.USER, { tab: 'settings' });
                }} />
                
                {/* Credit Info Box */}
                <div className="mt-6 mx-2 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-indigo-900 uppercase">Gói thành viên</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${profile?.subscription_tier === 'plus' ? 'bg-yellow-400 text-yellow-900' : 'bg-gray-200 text-gray-600'}`}>
                            {profile?.subscription_tier === 'plus' ? 'PLUS' : 'FREE'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-indigo-700 mb-3">
                        <Sparkles size={16} />
                        <span className="font-bold text-lg">{((profile?.daily_credits || 0) + (profile?.extra_credits || 0))} Credit</span>
                    </div>
                    <button 
                        onClick={() => setSubscribeOpen(true)}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                        <CreditCard size={14} /> Nạp Credit
                    </button>
                    <p className="text-[10px] text-indigo-400 mt-2 text-center">
                        {profile?.daily_credits}/5 miễn phí hôm nay
                    </p>
                </div>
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
                    <div className="relative">
                        <button 
                            className="p-2 rounded-full hover:bg-gray-100 text-gray-500 relative"
                            onClick={() => setShowNotifications(!showNotifications)}
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                            )}
                        </button>
                        
                        {/* Notification Dropdown */}
                        {showNotifications && (
                            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                                <div className="p-3 border-b border-gray-100 flex justify-between items-center">
                                    <h3 className="font-bold text-gray-900">Thông báo</h3>
                                    <button onClick={() => {
                                        socialService.markAllNotificationsAsRead();
                                        loadNotifications();
                                    }} className="text-xs text-indigo-600 hover:text-indigo-700">Đã xem tất cả</button>
                                </div>
                                <div className="max-h-96 overflow-y-auto">
                                    {notifications.length > 0 ? (
                                        notifications.map(notif => (
                                            <div 
                                                key={notif.id} 
                                                onClick={() => handleNotificationClick(notif)}
                                                className={`p-3 hover:bg-gray-50 transition-colors border-b border-gray-50 cursor-pointer ${!notif.is_read ? 'bg-indigo-50/30' : ''}`}
                                            >
                                                <div className="flex gap-3">
                                                    <img src={notif.actor_avatar || `https://ui-avatars.com/api/?name=${notif.actor_name}`} className="w-10 h-10 rounded-full object-cover" alt="" />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm text-gray-900">
                                                            <span className="font-bold">{notif.actor_name}</span>
                                                            {notif.type === 'comment' && ' đã bình luận bài viết của bạn.'}
                                                            {notif.type === 'like' && ' đã thích bài viết của bạn.'}
                                                            {notif.type === 'friend_request' && ' đã gửi lời mời kết bạn.'}
                                                            {notif.type === 'friend_accept' && ' đã chấp nhận lời mời kết bạn.'}
                                                            {notif.type === 'message' && ' đã gửi tin nhắn cho bạn.'}
                                                        </p>
                                                        <span className="text-xs text-gray-500">{new Date(notif.created_at).toLocaleDateString('vi-VN')}</span>
                                                        
                                                        {notif.type === 'friend_request' && (
                                                            <div className="mt-2 flex gap-2">
                                                                {requestStatus[notif.id] ? (
                                                                    <span className={`text-xs font-bold ${requestStatus[notif.id] === 'accepted' ? 'text-green-600' : 'text-red-600'}`}>
                                                                        {requestStatus[notif.id] === 'accepted' ? 'Đã đồng ý' : 'Đã từ chối'}
                                                                    </span>
                                                                ) : (
                                                                    <>
                                                                        <button 
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleAcceptFriend(notif);
                                                                            }}
                                                                            className="px-3 py-1 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700"
                                                                        >
                                                                            Chấp nhận
                                                                        </button>
                                                                        <button 
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleRejectFriend(notif);
                                                                            }}
                                                                            className="px-3 py-1 bg-gray-200 text-gray-700 text-xs rounded-lg hover:bg-gray-300"
                                                                        >
                                                                            Từ chối
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                    {!notif.is_read && <div className="w-2 h-2 rounded-full bg-indigo-600 mt-2"></div>}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-8 text-center text-gray-500 text-sm">Không có thông báo mới</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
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
                            <div className="flex justify-between items-end">
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Xin chào, {user?.name}! 👋</h1>
                                    <p className="text-gray-500">Bạn đã sẵn sàng cho chuyến phiêu lưu tiếp theo chưa?</p>
                                </div>
                                <button 
                                    onClick={() => setSubscribeOpen(true)}
                                    className="hidden md:flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all transform hover:-translate-y-0.5"
                                >
                                    <Sparkles size={18} /> Nâng cấp tài khoản
                                </button>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <StatCard 
                                    label="Credit khả dụng" 
                                    value={(profile?.daily_credits || 0) + (profile?.extra_credits || 0)} 
                                    icon={Sparkles} 
                                    color="text-yellow-600 bg-yellow-50" 
                                    trend={`${profile?.daily_credits}/5 Free`} 
                                />
                                <StatCard 
                                    label="Bạn bè" 
                                    value={friends.length} 
                                    icon={Users} 
                                    color="text-blue-600 bg-blue-50" 
                                    trend="Kết nối" 
                                    onClick={() => {
                                        setActiveTab('friends');
                                        if (onNavigate) onNavigate(ViewState.USER, { tab: 'friends' });
                                    }}
                                />
                                <StatCard 
                                    label="Hạng thành viên" 
                                    value={profile?.subscription_tier === 'plus' ? 'PLUS' : 'FREE'} 
                                    icon={Star} 
                                    color={profile?.subscription_tier === 'plus' ? 'text-yellow-600 bg-yellow-100' : 'text-gray-600 bg-gray-100'}
                                    trend={profile?.subscription_tier === 'plus' ? 'Vip' : 'Cơ bản'} 
                                />
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                {/* Main History Column */}
                                <div className="lg:col-span-2 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                            <History size={20} className="text-indigo-600" />
                                            Lịch sử tra cứu gần đây
                                        </h2>
                                        <button onClick={() => setActiveTab('history')} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">Xem tất cả</button>
                                    </div>
                                    
                                    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm min-h-[200px]">
                                        {loadingHistory ? (
                                            <div className="p-8 text-center text-gray-500">Đang tải lịch sử...</div>
                                        ) : history.length > 0 ? (
                                            <div className="divide-y divide-gray-100">
                                                {history.slice(0, 5).map((item) => (
                                                    <HistoryRow key={item.id} item={item} />
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="p-8 text-center text-gray-500">Chưa có lịch sử tra cứu nào.</div>
                                        )}
                                    </div>

                                    {/* Saved Places Section */}
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                            <Bookmark size={20} className="text-blue-600" />
                                            Địa điểm đã lưu
                                        </h2>
                                        <button onClick={() => setActiveTab('saved')} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">Xem tất cả</button>
                                    </div>
                                    
                                    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm min-h-[200px]">
                                        {loadingSaved ? (
                                            <div className="p-8 text-center text-gray-500">Đang tải địa điểm...</div>
                                        ) : savedPlaces.length > 0 ? (
                                            <div className="divide-y divide-gray-100">
                                                {savedPlaces.slice(0, 5).map((item) => (
                                                    <SavedPlaceRow key={item.id} item={item} />
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="p-8 text-center text-gray-500">Chưa có địa điểm đã lưu.</div>
                                        )}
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

                    {activeTab === 'saved' && (
                        <div className="space-y-6">
                            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                                <Bookmark size={24} className="text-pink-500" /> Địa điểm đã lưu
                            </h2>
                            {/* Saved Places Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {loadingSaved ? (
                                    <div className="col-span-2 text-center py-12 text-gray-500">Đang tải địa điểm đã lưu...</div>
                                ) : savedPlaces.length > 0 ? (
                                    savedPlaces.map((place) => (
                                        <div 
                                            key={place.id}
                                            onClick={() => onSearch(place.name)}
                                            className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                                        >
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-2 bg-pink-50 text-pink-500 rounded-lg group-hover:bg-pink-100 transition-colors">
                                                        <Heart size={18} className="fill-current" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{place.name}</h4>
                                                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full capitalize">{place.category}</span>
                                                    </div>
                                                </div>
                                                <button className="text-gray-400 hover:text-red-500 transition-colors" title="Xóa" onClick={async (e) => {
                                                    e.stopPropagation();
                                                    if(confirm('Bạn có chắc muốn xóa địa điểm này?')) {
                                                        await userService.removeSavedPlace(place.name);
                                                        loadSavedPlaces();
                                                    }
                                                }}>
                                                    <X size={16} />
                                                </button>
                                            </div>
                                            <p className="text-sm text-gray-500 line-clamp-2 pl-11">
                                                {place.address || `Đã lưu vào ${new Date(place.created_at).toLocaleDateString('vi-VN')}`}
                                            </p>
                                        </div>
                                    ))
                                ) : (
                                    <div className="col-span-2 text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                        <Bookmark className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                        <p className="text-gray-500">Bạn chưa lưu địa điểm nào.</p>
                                        <button onClick={() => onBack()} className="mt-4 text-indigo-600 font-medium hover:underline">
                                            Khám phá ngay
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'history' && (
                        <div className="space-y-6">
                             <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                                <History size={24} className="text-indigo-600" /> Tất cả lịch sử tra cứu
                            </h2>
                            <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                                {loadingHistory ? (
                                    <div className="p-8 text-center text-gray-500">Đang tải lịch sử...</div>
                                ) : history.length > 0 ? (
                                    <div className="divide-y divide-gray-100">
                                        {history.map((item) => (
                                            <HistoryRow key={item.id} item={item} />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-8 text-center text-gray-500">Chưa có lịch sử tra cứu nào.</div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'friends' && (
                        <div className="space-y-6">
                            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                                <Users size={24} className="text-indigo-600" /> Bạn bè của tôi
                            </h2>
                            
                            {loadingFriends ? (
                                <div className="text-center py-12 text-gray-500">Đang tải danh sách bạn bè...</div>
                            ) : friends.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {friends.map(friend => (
                                        <div key={friend.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-all">
                                            <img 
                                                src={friend.avatar_url || `https://ui-avatars.com/api/?name=${friend.name}`} 
                                                alt={friend.name}
                                                className="w-20 h-20 rounded-full object-cover mb-4 ring-4 ring-indigo-50"
                                            />
                                            <h3 className="font-bold text-gray-900 text-lg">{friend.name}</h3>
                                            <p className="text-sm text-gray-500 mb-4">Level {friend.level}</p>
                                            <div className="flex gap-2 w-full">
                                                <button 
                                                    onClick={() => {
                                                        if (onNavigate) {
                                                            onNavigate(ViewState.MESSAGE, {
                                                                friendId: friend.id,
                                                                friendName: friend.name,
                                                                friendAvatar: friend.avatar_url
                                                            });
                                                        }
                                                    }}
                                                    className="flex-1 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-medium hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2"
                                                >
                                                    <MessageSquare size={18} /> Nhắn tin
                                                </button>
                                                <button className="p-2 border border-gray-200 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-200 transition-colors">
                                                    <UserPlus size={18} className="rotate-45" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">
                                    <Users className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900">Chưa có bạn bè</h3>
                                    <p className="text-gray-500 mb-6">Kết bạn để cùng nhau chia sẻ những chuyến đi thú vị!</p>
                                    <button onClick={onBack} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors">
                                        Tìm bạn bè ngay
                                    </button>
                                </div>
                            )}
                        </div>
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

        {/* Subscription Modal */}
        {isSubscribeOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
                    
                    {/* Left: Info */}
                    <div className="p-8 md:w-1/2 bg-gradient-to-br from-indigo-900 to-purple-900 text-white flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                        
                        <div>
                            <div className="flex items-center gap-2 mb-6">
                                <span className="bg-white/20 p-1.5 rounded-lg backdrop-blur-sm">
                                    <Sparkles className="w-5 h-5" />
                                </span>
                                <span className="font-bold tracking-wider text-sm opacity-80">WE2GO PLUS</span>
                            </div>
                            
                            <h2 className="text-3xl font-bold mb-4 leading-tight">Nâng cấp trải nghiệm du lịch của bạn</h2>
                            <p className="text-indigo-100 mb-8">Mở khóa toàn bộ tính năng và không giới hạn lượt tra cứu với gói Plus.</p>
                            
                            <ul className="space-y-4">
                                <li className="flex items-center gap-3">
                                    <div className="bg-green-500/20 p-1 rounded-full">
                                        <CheckCircle className="w-4 h-4 text-green-400" />
                                    </div>
                                    <span>100 Credit tra cứu mỗi tháng</span>
                                </li>
                                <li className="flex items-center gap-3">
                                    <div className="bg-green-500/20 p-1 rounded-full">
                                        <CheckCircle className="w-4 h-4 text-green-400" />
                                    </div>
                                    <span>Vẫn nhận 5 Credit miễn phí hàng ngày</span>
                                </li>
                                <li className="flex items-center gap-3">
                                    <div className="bg-green-500/20 p-1 rounded-full">
                                        <CheckCircle className="w-4 h-4 text-green-400" />
                                    </div>
                                    <span>Ưu tiên hỗ trợ và tính năng mới</span>
                                </li>
                            </ul>
                        </div>

                        <div className="mt-8 pt-8 border-t border-white/10">
                            <div className="text-sm opacity-60 mb-1">Giá gói</div>
                            <div className="flex items-end gap-2">
                                <span className="text-4xl font-bold">20.000đ</span>
                                <span className="text-lg opacity-80 mb-1">/ tháng</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Payment */}
                    <div className="p-8 md:w-1/2 bg-white overflow-y-auto">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-900">Thanh toán qua QR</h3>
                            <button onClick={() => setSubscribeOpen(false)} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex flex-col items-center">
                            <div className="bg-white p-4 rounded-2xl shadow-lg border border-gray-100 mb-6">
                                {/* VietQR Quick Link */}
                                <img 
                                    src={`https://img.vietqr.io/image/BIDV-8840439740-compact.png?amount=20000&addInfo=${encodeURIComponent(user?.name || 'We2Go User')}`}
                                    alt="VietQR Payment" 
                                    className="w-64 h-64 object-contain"
                                />
                            </div>
                            
                            <p className="text-center text-sm text-gray-500 mb-6 px-4">
                                Mở ứng dụng ngân hàng của bạn và quét mã QR trên để thanh toán. Nội dung chuyển khoản đã được tự động điền.
                            </p>

                            <div className="w-full space-y-3">
                                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <span className="text-sm text-gray-500">Ngân hàng</span>
                                    <span className="font-medium text-gray-900">BIDV</span>
                                </div>
                                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <span className="text-sm text-gray-500">Số tài khoản</span>
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium text-gray-900">8840439740</span>
                                        <Copy size={14} className="text-gray-400 cursor-pointer hover:text-indigo-600" />
                                    </div>
                                </div>
                                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <span className="text-sm text-gray-500">Chủ tài khoản</span>
                                    <span className="font-medium text-gray-900">NGUYEN NGUYEN CHUONG</span>
                                </div>
                            </div>

                            <button 
                                onClick={handlePaymentSuccess}
                                className="w-full mt-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition-all transform active:scale-95"
                            >
                                Tôi đã chuyển khoản
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default UserDashboard;