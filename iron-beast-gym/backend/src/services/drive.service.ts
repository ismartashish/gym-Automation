import { google, drive_v3 } from 'googleapis';
import { Readable } from 'stream';
import { env } from '../config/env';
import { generateId } from '../utils/ids';

export type DriveFolderType =
  | '01_MEMBER_SELFIES'
  | '02_MEMBER_DOCUMENTS'
  | '03_OFFER_POSTERS'
  | '04_PAYMENT_RECEIPTS'
  | '05_MONTHLY_REPORTS'
  | '06_DATABASE_BACKUPS'
  | '07_GYM_BRANDING';

class DriveService {
  private client: drive_v3.Drive | null = null;
  private mockFiles = new Map<string, { buffer: Buffer; mimeType: string; name: string }>();

  private getClient(): drive_v3.Drive {
    if (this.client) return this.client;
    if (!env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not configured');
    }
    const credentials = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    });
    this.client = google.drive({ version: 'v3', auth });
    return this.client;
  }

  async uploadFile(
    folderId: string,
    fileName: string,
    mimeType: string,
    buffer: Buffer
  ): Promise<string> {
    if (env.MOCK_MODE) {
      const fileId = generateId('DRV');
      this.mockFiles.set(fileId, { buffer, mimeType, name: fileName });
      return fileId;
    }

    const client = this.getClient();
    const res = await client.files.create({
      requestBody: {
        name: fileName,
        parents: folderId ? [folderId] : undefined,
      },
      media: {
        mimeType,
        body: Readable.from(buffer),
      },
      fields: 'id',
    });

    if (!res.data.id) {
      throw new Error('Failed to upload file to Google Drive');
    }
    return res.data.id;
  }

  async getFileStream(fileId: string): Promise<{ stream: Readable; mimeType: string } | null> {
    if (env.MOCK_MODE) {
      const file = this.mockFiles.get(fileId);
      if (!file) return null;
      return { stream: Readable.from(file.buffer), mimeType: file.mimeType };
    }

    const client = this.getClient();
    const meta = await client.files.get({ fileId, fields: 'mimeType' });
    const res = await client.files.get(
      { fileId, alt: 'media' },
      { responseType: 'stream' }
    );
    return {
      stream: res.data as unknown as Readable,
      mimeType: meta.data.mimeType || 'application/octet-stream',
    };
  }
}

export const driveService = new DriveService();
