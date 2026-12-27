import { sheetsService, RowRecord } from './sheets.service';
import { generateId, nowIso, todayKolkata } from '../utils/ids';
import { sendWhatsAppTemplate } from './whatsapp.service';

export async function selectTargetMembers(segment: string, customMemberIds?: string[]): Promise<RowRecord[]> {
  const members = await sheetsService.getRows('Members');
  const invoices = await sheetsService.getRows('Invoices');
  const today = todayKolkata();

  const optedIn = members.filter((m) => m.whatsapp_opt_in === 'true' && m.marketing_opt_in === 'true');

  switch (segment) {
    case 'ALL_ACTIVE':
      return optedIn.filter((m) => m.member_status === 'ACTIVE');
    case 'EXPIRED':
      return optedIn.filter((m) => m.member_status === 'EXPIRED');
    case 'EXPIRING_7_DAYS': {
      const in7 = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
      return optedIn.filter((m) => m.membership_end >= today && m.membership_end <= in7);
    }
    case 'UNPAID': {
      const unpaidIds = new Set(
        invoices.filter((i) => i.invoice_status === 'UNPAID' || i.invoice_status === 'OVERDUE').map((i) => i.member_id)
      );
      return optedIn.filter((m) => unpaidIds.has(m.member_id));
    }
    case 'PARTIAL': {
      const partialIds = new Set(invoices.filter((i) => i.invoice_status === 'PARTIAL').map((i) => i.member_id));
      return optedIn.filter((m) => partialIds.has(m.member_id));
    }
    case 'CUSTOM':
      return optedIn.filter((m) => (customMemberIds || []).includes(m.member_id));
    default:
      return optedIn;
  }
}

export async function distributeOffer(offerId: string, customMemberIds?: string[]) {
  const offers = await sheetsService.getRows('Offers', true);
  const offer = offers.find((o) => o.offer_id === offerId);
  if (!offer) throw new Error('Offer not found');

  const targets = await selectTargetMembers(offer.target_segment, customMemberIds);
  const now = nowIso();
  const results = [];

  for (const member of targets) {
    const res = await sendWhatsAppTemplate({
      memberId: member.member_id,
      phoneE164: member.phone_e164,
      messageType: 'OFFER_CAMPAIGN',
      templateName: offer.whatsapp_template_name || 'iron_beast_promo_v1',
    });

    const dist = await sheetsService.appendRow('Offer_Distribution', {
      distribution_id: generateId('DIST'),
      offer_id: offerId,
      member_id: member.member_id,
      channel: 'WHATSAPP',
      template_name: offer.whatsapp_template_name || 'iron_beast_promo_v1',
      provider_message_id: res.providerMessageId,
      sent_at: now,
      delivery_status: res.success ? 'SENT' : 'FAILED',
      read_at: '',
      clicked_at: '',
      redeemed_at: '',
      redemption_payment_id: '',
      created_at: now,
    });
    results.push(dist);
  }

  return { sentCount: results.length, distributions: results };
}
