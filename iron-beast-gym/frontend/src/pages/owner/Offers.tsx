import React, { useEffect, useState } from 'react';
import { offersApi } from '../../services/offers';
import { OfferCard } from '../../components/OfferCard';

export const Offers: React.FC = () => {
  const [offers, setOffers] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discountValue, setDiscountValue] = useState('20');
  const [targetSegment, setTargetSegment] = useState('ALL_ACTIVE');
  const [poster, setPoster] = useState<File | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  const load = () => offersApi.getOffers().then((r) => setOffers(r.offers)).catch(console.error);
  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', title);
    fd.append('description', description);
    fd.append('coupon_code', couponCode);
    fd.append('discount_value', discountValue);
    fd.append('target_segment', targetSegment);
    if (poster) fd.append('poster', poster);

    await offersApi.createOffer(fd);
    setTitle('');
    setDescription('');
    setCouponCode('');
    setPoster(null);
    load();
  };

  const handleDistribute = async (offerId: string) => {
    const res = await offersApi.distributeOffer(offerId);
    setStatusMsg(`Campaign sent to ${res.sentCount} opted-in members.`);
    load();
  };

  const handleDelete = async (offerId: string) => {
    await offersApi.deleteOffer(offerId);
    setStatusMsg('Offer deleted.');
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
      {statusMsg && (
        <div className="glass-card" style={{ borderColor: 'var(--success)', color: 'var(--success)', padding: '12px 16px' }}>
          {statusMsg}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 380px) 1fr', gap: '20px', alignItems: 'start' }}>
        <form className="glass-card" onSubmit={handleCreate} style={{ display: 'grid', gap: '12px' }}>
          <h3>Create Offer &amp; Upload Poster</h3>
          <input className="input" placeholder="Offer Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="input" rows={3} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div style={{ display: 'flex', gap: '12px' }}>
            <input className="input" placeholder="Coupon Code" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
            <input className="input" placeholder="Discount %" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
          </div>
          <select className="input" value={targetSegment} onChange={(e) => setTargetSegment(e.target.value)}>
            <option value="ALL_ACTIVE">All Active Members</option>
            <option value="EXPIRING_7_DAYS">Expiring in 7 Days</option>
            <option value="EXPIRED">Already Expired</option>
            <option value="UNPAID">Unpaid Members</option>
            <option value="PARTIAL">Partial Payments</option>
          </select>
          <input type="file" accept="image/*" onChange={(e) => setPoster(e.target.files?.[0] || null)} />
          <button className="btn btn-primary" type="submit">Create Offer</button>
        </form>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {offers.map((o) => (
            <OfferCard key={o.offer_id} offer={o} onDistribute={handleDistribute} onDelete={handleDelete} />
          ))}
        </div>
      </div>
    </div>
  );
};
