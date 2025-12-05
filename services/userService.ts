import { supabase } from '../lib/supabaseClient';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  daily_credits: number;
  extra_credits: number;
  subscription_tier: 'free' | 'plus';
  subscription_end_date?: string;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  category: string;
  created_at: string;
  result_summary?: string;
}

export const userService = {
  // Lấy thông tin profile và credit
  async getProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    // Gọi hàm reset daily credits nếu qua ngày (để UI hiển thị đúng)
    await supabase.rpc('reset_daily_credits_if_needed', { user_uuid: user.id });

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    return data as UserProfile;
  },

  // Kiểm tra và trừ credit
  async checkAndDeductCredit(): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabase.rpc('deduct_credit', { user_uuid: user.id });
    
    if (error) {
      console.error('Error deducting credit:', error);
      return false;
    }
    
    return data as boolean; // Trả về true nếu trừ thành công, false nếu hết credit
  },

  // Lưu lịch sử tra cứu
  async logSearchHistory(query: string, category: string, summary: string = '') {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('search_history').insert({
      user_id: user.id,
      query,
      category,
      result_summary: summary
    });
  },

  // Lấy lịch sử tra cứu
  async getSearchHistory() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('search_history')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20); // Lấy 20 lịch sử gần nhất

    if (error) {
      console.error('Error fetching history:', error);
      return [];
    }
    return data as SearchHistoryItem[];
  },

  // Giả lập nạp tiền thành công (Gọi RPC upgrade_to_plus)
  // Lưu ý: Trong thực tế nên gọi từ Backend sau khi xác thực IPN từ ngân hàng
  async confirmPaymentAndUpgrade() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { error } = await supabase.rpc('upgrade_to_plus', { user_uuid: user.id });
    
    if (error) {
      console.error('Error upgrading:', error);
      return false;
    }
    return true;
  }
};
