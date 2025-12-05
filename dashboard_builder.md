<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Travel & Explore Dashboard</title>
    
    <!-- React & ReactDOM -->
    <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    
    <!-- Babel -->
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    
    <!-- Tailwind CSS -->
    <script src="https://cdn.tailwindcss.com"></script>
    
    <!-- Lucide Icons -->
    <script src="https://unpkg.com/lucide@latest"></script>

    <!-- Google Fonts: Inter -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">

    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Inter', 'sans-serif'],
                    },
                    colors: {
                        dark: {
                            900: '#09090b', // zinc-950
                            800: '#18181b', // zinc-900
                            700: '#27272a', // zinc-800
                        },
                        primary: {
                            500: '#6366f1', // indigo-500
                            600: '#4f46e5', // indigo-600
                        }
                    }
                }
            }
        }
    </script>

    <style>
        body {
            background-color: #09090b;
            color: #e4e4e7;
        }
        /* Custom Scrollbar */
        ::-webkit-scrollbar {
            width: 8px;
        }
        ::-webkit-scrollbar-track {
            background: #18181b; 
        }
        ::-webkit-scrollbar-thumb {
            background: #3f3f46; 
            border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: #52525b; 
        }
        .glass {
            background: rgba(24, 24, 27, 0.6);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.08);
        }
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

        // --- Helper Component for Icons ---
        const Icon = ({ name, size = 20, className = "" }) => {
            const [svgContent, setSvgContent] = useState('');

            useEffect(() => {
                if (lucide && lucide.icons && lucide.icons[name]) {
                    // Lucide icons object contains the SVG structure as an array or similar, 
                    // but the CDN version usually exposes createIcons. 
                    // To make it React-friendly without a build step, we use the toSvg() method if available
                    // or construct it. The simplest way with the CDN global is usually createIcons, 
                    // but for React components, we can map the global icons.
                    
                    // Fallback: Using a simple mapping if direct SVG string isn't easily accessible in this specific CDN build version
                    // However, lucide.icons[name] usually returns the definition.
                    // Let's use a safer approach: render an element and let lucide process it.
                }
            }, [name]);

            // Since we are in a single file without 'lucide-react' package, 
            // we will use the data-lucide attribute and trigger lucide.createIcons()
            return <i data-lucide={name} className={className} style={{ width: size, height: size, display: 'inline-block' }}></i>;
        };

        // --- Mock Data ---
        const MOCK_HISTORY = [
            { id: 1, type: 'destination', title: 'Vịnh Hạ Long, Quảng Ninh', date: 'Vừa xong', image: 'https://images.unsplash.com/photo-1506665531195-3566af2b4dfa?auto=format&fit=crop&w=100&q=80', status: 'Đã lưu' },
            { id: 2, type: 'hotel', title: 'InterContinental Danang', date: '2 giờ trước', image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=100&q=80', status: 'Đã xem' },
            { id: 3, type: 'food', title: 'Nhà hàng Madame Lân', date: '5 giờ trước', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=100&q=80', status: 'Đặt bàn' },
            { id: 4, type: 'destination', title: 'Phố Cổ Hội An', date: 'Hôm qua', image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=100&q=80', status: 'Đã lưu' },
            { id: 5, type: 'hotel', title: 'Hotel de la Coupole - MGallery', date: 'Hôm qua', image: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=100&q=80', status: 'Đã xem' },
        ];

        const MOCK_STATS = [
            { label: 'Địa điểm đã lưu', value: '24', icon: 'bookmark', color: 'text-blue-400', trend: '+2 mới' },
            { label: 'Chuyến đi sắp tới', value: '03', icon: 'plane', color: 'text-emerald-400', trend: 'Tháng tới' },
            { label: 'Đánh giá đã viết', value: '12', icon: 'star', color: 'text-yellow-400', trend: '+1 tuần này' },
            { label: 'Voucher ưu đãi', value: '05', icon: 'ticket', color: 'text-purple-400', trend: 'Hết hạn sớm' },
        ];

        // --- Components ---

        const SidebarItem = ({ icon, label, active, onClick }) => (
            <div 
                onClick={onClick}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all duration-200 group ${active ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'}`}
            >
                <Icon name={icon} size={20} />
                <span className="font-medium text-sm">{label}</span>
                {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>}
            </div>
        );

        const StatCard = ({ stat }) => (
            <div className="glass p-5 rounded-2xl hover:bg-white/5 transition-colors duration-300">
                <div className="flex justify-between items-start">
                    <div className={`p-3 rounded-xl bg-white/5 ${stat.color}`}>
                        <Icon name={stat.icon} size={24} />
                    </div>
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-white/5 text-zinc-400 border border-white/5">
                        {stat.trend}
                    </span>
                </div>
                <div className="mt-4">
                    <h3 className="text-3xl font-bold text-white">{stat.value}</h3>
                    <p className="text-sm text-zinc-400 mt-1">{stat.label}</p>
                </div>
            </div>
        );

        const HistoryRow = ({ item }) => {
            const getBadgeColor = (type) => {
                switch(type) {
                    case 'destination': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                    case 'hotel': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                    case 'food': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
                    default: return 'bg-zinc-500/10 text-zinc-400';
                }
            };

            const getTypeLabel = (type) => {
                switch(type) {
                    case 'destination': return 'Địa điểm';
                    case 'hotel': return 'Khách sạn';
                    case 'food': return 'Ăn uống';
                    default: return 'Khác';
                }
            };

            return (
                <div className="flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition-all border border-transparent hover:border-white/5 group">
                    <img src={item.image} alt={item.title} className="w-16 h-16 rounded-lg object-cover shadow-sm" />
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border ${getBadgeColor(item.type)}`}>
                                {getTypeLabel(item.type)}
                            </span>
                            <span className="text-xs text-zinc-500 flex items-center gap-1">
                                <Icon name="clock" size={10} /> {item.date}
                            </span>
                        </div>
                        <h4 className="text-zinc-100 font-medium truncate group-hover:text-primary-400 transition-colors">{item.title}</h4>
                        <p className="text-xs text-zinc-400 mt-0.5">{item.status}</p>
                    </div>
                    <button className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
                        <Icon name="more-horizontal" size={18} />
                    </button>
                </div>
            );
        };

        const App = () => {
            const [activeTab, setActiveTab] = useState('dashboard');
            const [isSidebarOpen, setSidebarOpen] = useState(true);

            // Trigger Lucide icons replacement after render
            useEffect(() => {
                if (window.lucide) {
                    window.lucide.createIcons();
                }
            });

            return (
                <div className="flex h-screen overflow-hidden bg-dark-900 text-zinc-100 font-sans selection:bg-primary-500/30">
                    
                    {/* Sidebar */}
                    <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} hidden md:flex flex-col border-r border-white/5 bg-dark-900/50 backdrop-blur-xl transition-all duration-300 z-20`}>
                        <div className="p-6 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
                                <Icon name="map" size={18} className="text-white" />
                            </div>
                            {isSidebarOpen && <span className="font-bold text-lg tracking-tight">TravelLog</span>}
                        </div>

                        <div className="flex-1 px-3 py-4 space-y-1">
                            <SidebarItem icon="layout-dashboard" label="Tổng quan" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
                            <SidebarItem icon="history" label="Lịch sử tra cứu" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
                            <SidebarItem icon="heart" label="Đã lưu" active={activeTab === 'saved'} onClick={() => setActiveTab('saved')} />
                            <SidebarItem icon="calendar" label="Lịch trình" active={activeTab === 'plans'} onClick={() => setActiveTab('plans')} />
                            <div className="pt-4 pb-2">
                                <div className="h-px bg-white/5 mx-2"></div>
                            </div>
                            <SidebarItem icon="settings" label="Cài đặt" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
                        </div>

                        <div className="p-4 border-t border-white/5">
                            <div className={`flex items-center gap-3 p-2 rounded-xl bg-white/5 border border-white/5 ${!isSidebarOpen && 'justify-center'}`}>
                                <img src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80" className="w-8 h-8 rounded-full ring-2 ring-primary-500/50" alt="User" />
                                {isSidebarOpen && (
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-white truncate">Nguyễn Văn A</p>
                                        <p className="text-xs text-zinc-500 truncate">Thành viên Gold</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </aside>

                    {/* Main Content */}
                    <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
                        {/* Background Gradients */}
                        <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-primary-900/20 to-transparent pointer-events-none"></div>
                        
                        {/* Header */}
                        <header className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-dark-900/50 backdrop-blur-md z-10">
                            <div className="flex items-center gap-4">
                                <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 rounded-lg hover:bg-white/5 text-zinc-400 md:block hidden">
                                    <Icon name={isSidebarOpen ? "panel-left-close" : "panel-left"} size={20} />
                                </button>
                                <div className="relative group">
                                    <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-primary-400 transition-colors" />
                                    <input 
                                        type="text" 
                                        placeholder="Tìm kiếm địa điểm, khách sạn..." 
                                        className="bg-zinc-900/50 border border-white/10 rounded-full py-2 pl-10 pr-4 w-64 md:w-96 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-transparent transition-all placeholder:text-zinc-600"
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <button className="p-2 rounded-full hover:bg-white/5 text-zinc-400 relative">
                                    <Icon name="bell" size={20} />
                                    <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-dark-900"></span>
                                </button>
                            </div>
                        </header>

                        {/* Scrollable Content */}
                        <div className="flex-1 overflow-y-auto p-6 md:p-8 scroll-smooth">
                            <div className="max-w-6xl mx-auto space-y-8">
                                
                                {/* Welcome Section */}
                                <div>
                                    <h1 className="text-3xl font-bold text-white mb-2">Xin chào, Văn A! 👋</h1>
                                    <p className="text-zinc-400">Bạn đã sẵn sàng cho chuyến phiêu lưu tiếp theo chưa?</p>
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
                                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                                <Icon name="history" size={20} className="text-primary-500" />
                                                Lịch sử tra cứu gần đây
                                            </h2>
                                            <button className="text-sm text-primary-400 hover:text-primary-300 font-medium">Xem tất cả</button>
                                        </div>
                                        
                                        <div className="glass rounded-2xl border border-white/5 overflow-hidden">
                                            <div className="divide-y divide-white/5">
                                                {MOCK_HISTORY.map((item) => (
                                                    <HistoryRow key={item.id} item={item} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column: Suggestions */}
                                    <div className="space-y-6">
                                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                            <Icon name="sparkles" size={20} className="text-yellow-500" />
                                            Gợi ý cho bạn
                                        </h2>
                                        
                                        <div className="space-y-4">
                                            {/* Suggestion Card 1 */}
                                            <div className="group relative h-48 rounded-2xl overflow-hidden cursor-pointer">
                                                <img src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=600&q=80" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" alt="Vietnam" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                                                <div className="absolute bottom-0 left-0 p-4">
                                                    <span className="text-xs font-bold text-yellow-400 mb-1 block">Trending</span>
                                                    <h3 className="text-lg font-bold text-white">Khám phá Hang Sơn Đoòng</h3>
                                                    <p className="text-xs text-zinc-300 mt-1 flex items-center gap-1">
                                                        <Icon name="map-pin" size={12} /> Quảng Bình
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Suggestion Card 2 */}
                                            <div className="glass p-4 rounded-2xl border border-white/5">
                                                <div className="flex items-center gap-3 mb-3">
                                                    <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                                                        <Icon name="utensils" size={18} />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-zinc-100">Ẩm thực Hà Nội</h4>
                                                        <p className="text-xs text-zinc-500">5 địa điểm mới</p>
                                                    </div>
                                                </div>
                                                <button className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium text-zinc-300 transition-colors">
                                                    Khám phá ngay
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </main>
                </div>
            );
        };

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    </script>
</body>
</html>
