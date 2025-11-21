import React from 'react';
import { Plane, Facebook, Twitter, Instagram, Mail } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-gray-900 text-white pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-1">
            <div className="flex items-center gap-3 mb-6">
              <img src="/we2go-removebg-preview.png" alt="We2Go" className="h-8 w-auto" />
              <span className="text-2xl font-serif font-bold">We2Go</span>
            </div>
            <p className="text-gray-400 mb-6 leading-relaxed">
              Nền tảng du lịch tiên phong ứng dụng AI giúp bạn khám phá thế giới dễ dàng, tiết kiệm và trọn vẹn hơn.
            </p>
            <div className="flex space-x-4">
              <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center hover:bg-brand-600 transition-colors cursor-pointer">
                <Facebook className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center hover:bg-brand-600 transition-colors cursor-pointer">
                <Instagram className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center hover:bg-brand-600 transition-colors cursor-pointer">
                <Twitter className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-6">Khám phá</h4>
            <ul className="space-y-4 text-gray-400">
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Điểm đến hot</li>
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Vé máy bay</li>
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Khách sạn</li>
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Tour trọn gói</li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-6">Hỗ trợ</h4>
            <ul className="space-y-4 text-gray-400">
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Trung tâm trợ giúp</li>
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Chính sách bảo mật</li>
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Điều khoản sử dụng</li>
              <li className="hover:text-brand-400 cursor-pointer transition-colors">Liên hệ</li>
            </ul>
          </div>

          <div>
             <h4 className="text-lg font-bold mb-6">Đăng ký nhận tin</h4>
             <p className="text-gray-400 mb-4 text-sm">Nhận ưu đãi du lịch độc quyền vào hộp thư của bạn.</p>
             <div className="relative">
               <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
               <input 
                type="email" 
                placeholder="Email của bạn" 
                className="w-full bg-gray-800 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
               />
             </div>
             <button className="mt-3 w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-lg transition-colors">
               Đăng ký
             </button>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 text-center text-gray-500 text-sm">
          &copy; {new Date().getFullYear()} We2Go Travel Technology. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;