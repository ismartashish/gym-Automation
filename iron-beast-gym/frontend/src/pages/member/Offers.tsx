import React, { useEffect, useState } from 'react';
import { offersApi } from '../../services/offers';
import { OfferCard } from '../../components/OfferCard';

export const MemberOffers: React.FC = () => {
  const [offers, setOffers] = useState<any[]>([]);

  useEffect(() => {
    offersApi.getOffers().then((r) => setOffers(r.offers)).catch(console.error);
  }, []);

  return (
    <div className="mobile-content">
      <h3>Active Offers</h3>
      {offers.map((o) => (
        <OfferCard key={o.offer_id} offer={o} />
      ))}
    </div>
  );
};
