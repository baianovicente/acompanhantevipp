const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com').replace(/\/api$/, '');

export const FRONTEND_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://acompanhantevipp.com';

export function getImageUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
  return `${API_BASE_URL}/${url}`;
}

export function getPhotoUrl(photo?: string | null): string {
  return getImageUrl(photo);
}

export function getLocalImageUrl(url?: string | null): string {
  return getImageUrl(url);
}

export function getLocalImageUrls(urls?: string[] | null): string[] {
  if (!Array.isArray(urls)) return [];
  return urls.map(u => getImageUrl(u)).filter(Boolean) as string[];
}

export function fixUrl(url?: string | null): string {
  return getImageUrl(url);
}
