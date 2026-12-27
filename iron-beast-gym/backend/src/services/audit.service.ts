import { sheetsService } from './sheets.service';
import { generateId, nowIso } from '../utils/ids';

export async function logAudit(params: {
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  requestId?: string;
}): Promise<void> {
  await sheetsService.appendRow('Audit_Log', {
    audit_id: generateId('AUD'),
    actor_user_id: params.actorUserId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    before_json: params.before ? JSON.stringify(params.before) : '',
    after_json: params.after ? JSON.stringify(params.after) : '',
    created_at: nowIso(),
    request_id: params.requestId || '',
  });
}
