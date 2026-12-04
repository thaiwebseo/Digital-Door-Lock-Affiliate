export interface HostingerMediaFile {
  name: string;
  brand: string;
  path: string;
  url: string;
  size: number | null;
  createdAt: string | null;
}

export interface HostingerBridgeConfig {
  isConfigured: boolean;
  bridgeUrl: string | null;
  secret: string | null;
}

export function getHostingerBridgeConfig(): HostingerBridgeConfig {
  const bridgeUrl = process.env.HOSTINGER_MEDIA_BRIDGE_URL?.trim() || null;
  const secret = process.env.HOSTINGER_MEDIA_SECRET?.trim() || null;

  const isConfigured = Boolean(
    bridgeUrl &&
      secret &&
      secret.length >= 16 &&
      !secret.includes('your-random-bridge-secret') &&
      !secret.includes('CHANGE_ME')
  );

  return {
    isConfigured,
    bridgeUrl: isConfigured ? bridgeUrl : null,
    secret: isConfigured ? secret : null,
  };
}

export function sanitizeBrandSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function parseBridgeResponse<T>(res: Response): Promise<T & { ok?: boolean; error?: string }> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Hostinger Bridge ตอบกลับผิดรูปแบบ (HTTP ${res.status})`);
  }
}

export async function listHostingerMedia(brandSlug?: string): Promise<{
  folders: string[];
  files: HostingerMediaFile[];
}> {
  const cfg = getHostingerBridgeConfig();
  if (!cfg.isConfigured || !cfg.bridgeUrl || !cfg.secret) {
    throw new Error('ยังไม่ได้ตั้งค่า HOSTINGER_MEDIA_BRIDGE_URL และ HOSTINGER_MEDIA_SECRET');
  }

  const url = new URL(cfg.bridgeUrl);
  url.searchParams.set('action', 'list');
  if (brandSlug) {
    url.searchParams.set('brand', brandSlug);
  }

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'X-Doorlock-Secret': cfg.secret,
    },
    cache: 'no-store',
  });

  const data = await parseBridgeResponse<{
    folders?: string[];
    files?: HostingerMediaFile[];
  }>(res);

  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Hostinger Bridge error (HTTP ${res.status})`);
  }

  return {
    folders: data.folders || [],
    files: data.files || [],
  };
}

export async function createHostingerBrandFolder(brandSlug: string): Promise<{
  ok: boolean;
  skipped?: boolean;
  brand?: string;
  url?: string;
  folders?: string[];
  error?: string;
}> {
  const cfg = getHostingerBridgeConfig();
  if (!cfg.isConfigured || !cfg.bridgeUrl || !cfg.secret) {
    return {
      ok: false,
      skipped: true,
      error: 'ยังไม่ได้ตั้งค่า Hostinger Media Bridge ใน .env.local',
    };
  }

  const cleanBrand = sanitizeBrandSlug(brandSlug);
  if (!cleanBrand) {
    return { ok: false, error: 'ชื่อโฟลเดอร์แบรนด์ไม่ถูกต้อง' };
  }

  try {
    const fd = new FormData();
    fd.append('action', 'create_folder');
    fd.append('brand', cleanBrand);

    const res = await fetch(cfg.bridgeUrl, {
      method: 'POST',
      headers: {
        'X-Doorlock-Secret': cfg.secret,
      },
      body: fd,
    });

    const data = await parseBridgeResponse<{
      brand?: string;
      url?: string;
      folders?: string[];
    }>(res);

    if (!res.ok || data.ok === false) {
      return { ok: false, error: data.error || `HTTP ${res.status}` };
    }

    return {
      ok: true,
      brand: data.brand || cleanBrand,
      url: data.url,
      folders: data.folders,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Hostinger Bridge ได้',
    };
  }
}

export async function uploadToHostingerBridge(params: {
  brandSlug: string;
  file: File;
  slugHint?: string;
}): Promise<HostingerMediaFile> {
  const cfg = getHostingerBridgeConfig();
  if (!cfg.isConfigured || !cfg.bridgeUrl || !cfg.secret) {
    throw new Error('ยังไม่ได้ตั้งค่า Hostinger Media Bridge');
  }

  const fd = new FormData();
  fd.append('action', 'upload');
  fd.append('brand', sanitizeBrandSlug(params.brandSlug) || 'conlock');
  if (params.slugHint) {
    fd.append('slugHint', params.slugHint);
  }
  fd.append('file', params.file, params.file.name);

  const res = await fetch(cfg.bridgeUrl, {
    method: 'POST',
    headers: {
      'X-Doorlock-Secret': cfg.secret,
    },
    body: fd,
  });

  const data = await parseBridgeResponse<{ file?: HostingerMediaFile }>(res);
  if (!res.ok || data.ok === false || !data.file) {
    throw new Error(data.error || `อัปโหลดขึ้น Hostinger ไม่สำเร็จ (HTTP ${res.status})`);
  }

  return data.file;
}

export async function deleteFromHostingerBridge(relPath: string): Promise<void> {
  const cfg = getHostingerBridgeConfig();
  if (!cfg.isConfigured || !cfg.bridgeUrl || !cfg.secret) {
    throw new Error('ยังไม่ได้ตั้งค่า Hostinger Media Bridge');
  }

  const fd = new FormData();
  fd.append('action', 'delete');
  fd.append('path', relPath);

  const res = await fetch(cfg.bridgeUrl, {
    method: 'POST',
    headers: {
      'X-Doorlock-Secret': cfg.secret,
    },
    body: fd,
  });

  const data = await parseBridgeResponse<Record<string, unknown>>(res);
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `ลบไฟล์บน Hostinger ไม่สำเร็จ (HTTP ${res.status})`);
  }
}
