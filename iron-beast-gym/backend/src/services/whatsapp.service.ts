import { env } from '../config/env';
import { sheetsService } from './sheets.service';
import { generateId, nowIso } from '../utils/ids';

export async function sendWhatsAppTemplate(params: {
  memberId: string;
  phoneE164: string;
  messageType: string;
  templateName: string;
  components?: unknown[];
}): Promise<{ success: boolean; providerMessageId: string; error?: string }> {
  const now = nowIso();

  if (env.MOCK_MODE || !env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    const mockId = generateId('wamid_mock');
    await sheetsService.appendRow('WhatsApp_Logs', {
      log_id: generateId('WLOG'),
      member_id: params.memberId,
      phone_e164: params.phoneE164,
      message_type: params.messageType,
      template_name: params.templateName,
      provider_message_id: mockId,
      delivery_status: env.MOCK_MODE ? 'SENT_MOCK' : 'SKIPPED_UNCONFIGURED',
      error_code: '',
      sent_at: now,
      delivered_at: '',
      read_at: '',
      created_at: now,
    });
    return { success: true, providerMessageId: mockId };
  }

  const url = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: params.phoneE164.replace('+', ''),
      type: 'template',
      template: {
        name: params.templateName,
        language: { code: 'en' },
        components: params.components || [],
      },
    }),
  });

  const data = (await res.json()) as { messages?: { id: string }[]; error?: { code: number; message: string } };
  const msgId = data.messages?.[0]?.id || '';
  const status = res.ok ? 'SENT' : 'FAILED';

  await sheetsService.appendRow('WhatsApp_Logs', {
    log_id: generateId('WLOG'),
    member_id: params.memberId,
    phone_e164: params.phoneE164,
    message_type: params.messageType,
    template_name: params.templateName,
    provider_message_id: msgId,
    delivery_status: status,
    error_code: data.error ? String(data.error.code) : '',
    sent_at: now,
    delivered_at: '',
    read_at: '',
    created_at: now,
  });

  return { success: res.ok, providerMessageId: msgId, error: data.error?.message };
}
