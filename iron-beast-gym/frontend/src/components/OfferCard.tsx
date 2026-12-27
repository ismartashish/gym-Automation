import React from 'react';
import { Trash2 } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { getStoredUser } from '../services/auth';

export const OfferCard: React.FC<{
  offer: any;
  onDistribute?: (offerId: string) => void;
  onDelete?: (offerId: string) => void;
}> = ({ offer, onDistribute, onDelete }) => {
  const isStaffOrOwner = getStoredUser()?.role !== 'MEMBER';
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {offer.drive_file_id && !offer.drive_file_id.startsWith('MOCK_') ? (
        <img
          src={`/api/offers/poster/${offer.drive_file_id}`}
          alt={offer.title}
          style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '6px' }}
        />
      ) : (
        <div
          style={{
            height: '120px',
            background: 'var(--bg-secondary)',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontSize: '0.85rem',
          }}
        >
          IRON BEAST PROMO POSTER
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '1.1rem' }}>{offer.title}</h3>
        <StatusBadge status={offer.offer_status} />
      </div>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{offer.description}</p>
      <div style={{ display: 'flex', gap: '12px', fontSize: '0.8rem', color: 'var(--accent)' }}>
        <span>Code: <strong>{offer.coupon_code || 'N/A'}</strong></span>
        <span>•</span>
        <span>{offer.discount_type === 'PERCENTAGE' ? `${offer.discount_value}% OFF` : `₹${offer.discount_value} OFF`}</span>
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        Valid: {offer.starts_at} to {offer.ends_at}
        {isStaffOrOwner ? ` • Target: ${offer.target_segment}` : ''}
      </div>
      {isStaffOrOwner && offer.stats && (
        <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          <span>Sent: {offer.stats.recipients}</span>
          <span>Delivered: {offer.stats.delivered}</span>
          <span>Clicks: {offer.stats.clicks}</span>
          <span>Redeemed: {offer.stats.redemptions}</span>
        </div>
      )}
      {(onDistribute || onDelete) && (
        <div style={{ display: 'flex', gap: '8px' }}>
          {onDistribute && (
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => onDistribute(offer.offer_id)}>
              Send WhatsApp Campaign
            </button>
          )}
          {onDelete && (
            <button
              className="btn btn-secondary"
              title="Delete Offer"
              style={{ color: 'var(--error)', borderColor: 'rgba(239,68,68,0.3)' }}
              onClick={() => onDelete(offer.offer_id)}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
