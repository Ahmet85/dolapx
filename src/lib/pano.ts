// Panodaki yazıyı okur. Web karşılığı: pano.web.ts
import * as Clipboard from 'expo-clipboard';

export const panoOku = (): Promise<string> => Clipboard.getStringAsync().catch(() => '');
