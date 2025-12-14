import React, { useState, useEffect } from 'react';
import { Menu, X, Plane, Globe, MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { ViewState } from '../types';

interface NavbarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, onChangeView }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (user) {
        setUserEmail(user.email ?? null);
        const meta = user.user_metadata || {} as any;
        setUserAvatar(meta.picture || null);
      }
    };
    init();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (u) {
        setUserEmail(u.email ?? null);
        const meta = u.user_metadata || {} as any;
        setUserAvatar(meta.picture || null);
      } else {
        setUserEmail(null);
        setUserAvatar(null);
      }
    });
    return () => { sub.subscription.unsubscribe(); };
  }, []);

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/dashboard' }
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const navClass = `fixed w-full z-50 transition-all duration-300 ${isScrolled || currentView !== ViewState.HOME
      ? 'bg-white/80 backdrop-blur-md shadow-lg py-3 text-gray-800'
      : 'bg-black/20 backdrop-blur-md py-5 text-white'
    }`;

  const linkClass = `hover:text-brand-500 transition-colors cursor-pointer font-medium ${isScrolled || currentView !== ViewState.HOME ? 'text-gray-700' : 'text-white/90'
    }`;

  return (
    <nav className={navClass}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => onChangeView(ViewState.HOME)}
          >
            <img
              src="/we2go-removebg-preview.png"
              alt="We2Go"
              className={`h-12 w-auto ${isScrolled || currentView !== ViewState.HOME ? '' : 'drop-shadow-md'}`}
            />
            <span className={`text-xl font-serif font-bold ${isScrolled || currentView !== ViewState.HOME ? 'text-brand-900' : 'text-white'
              }`}>
              Khám phá thế giới của bạn bằng AI
            </span>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            <span onClick={() => onChangeView(ViewState.HOME)} className={linkClass}>Trang chủ</span>
            <span onClick={() => onChangeView(ViewState.PLANNER)} className={linkClass}>Lập kế hoạch AI</span>
            <span onClick={() => onChangeView(ViewState.FORUM)} className={linkClass}>Diễn đàn</span>
            {userEmail && (
              <span onClick={() => onChangeView(ViewState.MESSAGE)} className={`${linkClass} flex items-center gap-1`}>
                <MessageCircle size={18} />
                Nhắn tin
              </span>
            )}

            <div className="flex items-center gap-4 ml-4">
              <button className="text-current opacity-70 hover:opacity-100">
                <Globe className="w-5 h-5" />
              </button>
              {userEmail ? (
                <div className="flex items-center gap-3 cursor-pointer" onClick={() => onChangeView(ViewState.USER)}>
                  {userAvatar ? (
                    <img src={userAvatar} alt="avatar" className="w-8 h-8 rounded-full" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold">
                      {(userEmail[0] || 'U').toUpperCase()}
                    </div>
                  )}
                  <span className="text-sm font-medium">{userEmail}</span>
                  <button onClick={handleLogout} className="px-4 py-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold">Đăng xuất</button>
                </div>
              ) : (
                <button onClick={handleLogin} className={`px-5 py-2 rounded-full font-semibold transition-all ${isScrolled || currentView !== ViewState.HOME
                  ? 'bg-brand-600 text-white hover:bg-brand-700'
                  : 'bg-white text-brand-600 hover:bg-gray-100'
                  }`}>
                  Đăng nhập
                </button>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-white shadow-lg py-4 px-4 flex flex-col gap-4 text-gray-800 border-t">
          <span onClick={() => { onChangeView(ViewState.HOME); setIsMobileMenuOpen(false) }} className="block py-2 font-medium">Trang chủ</span>
          <span onClick={() => { onChangeView(ViewState.PLANNER); setIsMobileMenuOpen(false) }} className="block py-2 font-medium text-brand-600">Lập kế hoạch AI</span>
          <span onClick={() => { onChangeView(ViewState.FORUM); setIsMobileMenuOpen(false) }} className="block py-2 font-medium">Diễn đàn</span>
          {userEmail && (
            <span onClick={() => { onChangeView(ViewState.MESSAGE); setIsMobileMenuOpen(false) }} className="block py-2 font-medium flex items-center gap-2">
              <MessageCircle size={18} />
              Nhắn tin
            </span>
          )}
          {userEmail ? (
            <button onClick={() => { setIsMobileMenuOpen(false); handleLogout(); }} className="w-full py-3 rounded-lg bg-gray-100 text-gray-700 font-bold">Đăng xuất</button>
          ) : (
            <button onClick={() => { setIsMobileMenuOpen(false); handleLogin(); }} className="w-full py-3 rounded-lg bg-brand-600 text-white font-bold">Đăng nhập với Google</button>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
