/**
 * Security utility for preventing XSS attacks
 * Escapes HTML entities and validates input
 */

/**
 * Escape HTML special characters to prevent XSS
 */
export const escapeHtml = (text: string | null | undefined): string => {
  if (!text) return '';
  
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  
  return String(text).replace(/[&<>"']/g, (char) => map[char]);
};

/**
 * Validate URL to prevent javascript: and data: protocols
 */
export const isValidUrl = (url: string | null | undefined): boolean => {
  if (!url) return false;
  
  try {
    const parsed = new URL(url, window.location.origin);
    const validProtocols = ['http:', 'https:', 'mailto:'];
    return validProtocols.includes(parsed.protocol);
  } catch {
    return false;
  }
};

/**
 * Sanitize URL or return empty string if invalid
 */
export const sanitizeUrl = (url: string | null | undefined): string => {
  return isValidUrl(url) ? url : '';
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate latitude coordinate (-90 to 90)
 */
export const isValidLat = (lat: number | null | undefined): boolean => {
  if (lat === null || lat === undefined) return false;
  return lat >= -90 && lat <= 90;
};

/**
 * Validate longitude coordinate (-180 to 180)
 */
export const isValidLng = (lng: number | null | undefined): boolean => {
  if (lng === null || lng === undefined) return false;
  return lng >= -180 && lng <= 180;
};

/**
 * Validate file size (in bytes)
 */
export const isValidFileSize = (fileSizeBytes: number, maxSizeMB: number = 5): boolean => {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return fileSizeBytes <= maxSizeBytes;
};

/**
 * Validate file type by extension
 */
export const isValidFileType = (filename: string, allowedExtensions: string[]): boolean => {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return allowedExtensions.includes(ext);
};
