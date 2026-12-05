export interface Exchange {
  id: string;
  name: string;
  code: string;
  admin_id: string;
  min_price: number | null;
  max_price: number;
  currency: string;
  event_at: string | null;
  location: string | null;
  status: 'open' | 'drawn';
  drawn_at: string | null;
  created_at: string;
}

export interface Profile {
  display_name: string;
  avatar_url: string | null;
}

export interface Participant {
  user_id: string;
  has_wishlist: boolean;
  joined_at: string;
  profiles: Profile | null;
}

export interface Wishlist {
  likes: string;
  dislikes: string;
  size_shirt: string;
  size_pants: string;
  size_shoes_socks: string;
  size_other: string;
  notes: string;
}

export const EMPTY_WISHLIST: Wishlist = {
  likes: '', dislikes: '', size_shirt: '', size_pants: '', size_shoes_socks: '', size_other: '', notes: '',
};

export interface MyAssignment {
  receiver_id: string;
  display_name: string;
  avatar_url: string | null;
  revealed_at: string | null;
}
