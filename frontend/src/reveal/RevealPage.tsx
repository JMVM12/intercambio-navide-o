import { useCallback, useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { priceRange } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useExchange } from '../lib/useExchange';
import type { Wishlist } from '../lib/types';
import { BackLink, ErrorNote, Loading } from '../components/ui';
import { CalendarButtons } from '../components/CalendarButtons';
import { RevealExperience } from './RevealExperience';

export function RevealPage() {
  const { id = '' } = useParams();
  const { data, error } = useExchange(id);
  const [wishlist, setWishlist] = useState<Wishlist | null | undefined>(undefined);
  const [wishlistError, setWishlistError] = useState(false);

  const loadWishlist = useCallback(() => {
    setWishlistError(false);
    supabase.rpc('my_receiver_wishlist', { p_exchange: id }).then(({ data, error }) => {
      if (error) {
        setWishlistError(true);
        setWishlist(null);
        return;
      }
      setWishlist(((data as Wishlist[] | null) ?? [])[0] ?? null);
    });
  }, [id]);

  useEffect(loadWishlist, [loadWishlist]);

  if (error) return <div><BackLink to="/">Mis intercambios</BackLink><ErrorNote>{error}</ErrorNote></div>;
  if (!data || wishlist === undefined) return <Loading />;
  if (data.exchange.status !== 'drawn' || !data.assignment) return <Navigate to={`/i/${id}`} replace />;

  const { exchange, assignment } = data;
  return (
    <div>
      <BackLink to={`/i/${id}`}>{exchange.name}</BackLink>
      <RevealExperience
        receiverName={assignment.display_name}
        receiverAvatar={assignment.avatar_url}
        wishlistError={wishlistError}
        onRetryWishlist={loadWishlist}
        priceLabel={priceRange(exchange.min_price, exchange.max_price)}
        wishlist={wishlist}
        alreadyRevealed={Boolean(assignment.revealed_at)}
        onRevealed={() => api(`/exchanges/${id}/reveal`, { method: 'POST' }).catch(() => {})}
        footer={<CalendarButtons exchange={exchange} />}
      />
    </div>
  );
}
