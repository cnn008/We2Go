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

export interface SavedPlace {
    id: string;
    name: string;
    category: string;
    address?: string;
    notes?: string;
    created_at: string;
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

  // Trừ credit khi thực hiện tra cứu
  async checkAndDeductCredit(): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabase.rpc('deduct_credit', { user_uuid: user.id });
    if (error) {
      console.error('Error deducting credit:', error);
      return false;
    }
    return data as boolean;
  },

  // Nâng cấp lên gói Plus (Giả lập)
  async confirmPaymentAndUpgrade(): Promise<boolean> {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { error } = await supabase.rpc('upgrade_to_plus', { user_uuid: user.id });
      if (error) {
          console.error('Error upgrading:', error);
          return false;
      }
      return true;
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

  // --- Saved Places Functions ---

  // Check if a place is saved
  async isPlaceSaved(name: string) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data, error } = await supabase
          .from('saved_places')
          .select('id')
          .eq('user_id', user.id)
          .eq('name', name)
          .single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116 is 'not found'
          console.error('Error checking saved place:', error);
      }
      return !!data;
  },

  // Save a place
  async savePlace(name: string, category: string, address: string = '', notes: string = '') {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      // Check if already saved
      const isSaved = await this.isPlaceSaved(name);
      if (isSaved) return true;

      const { error } = await supabase.from('saved_places').insert({
          user_id: user.id,
          name,
          category,
          address,
          notes
      });

      if (error) {
          console.error('Error saving place:', error);
          return false;
      }
      return true;
  },

  // Remove a saved place
  async removeSavedPlace(name: string) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { error } = await supabase
          .from('saved_places')
          .delete()
          .eq('user_id', user.id)
          .eq('name', name);

      if (error) {
          console.error('Error removing saved place:', error);
          return false;
      }
      return true;
  },

  // Get all saved places
  async getSavedPlaces() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
          .from('saved_places')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

      if (error) {
          console.error('Error fetching saved places:', error);
          return [];
      }
      return data as SavedPlace[];
  }
};
