// Akış'a gidecek resmi hazırlama şimdilik yalnız web (akisGorsel.web.ts).
import type { Parca } from './gardirop';
import type { KombinOgesi } from './tarz';

export interface AkisGorseli { gorsel: string; oran: number }
export const akisGorselDestekleniyor = false;
export async function kolajCiz(_ogeler: KombinOgesi[], _parfum?: Parca): Promise<AkisGorseli> {
  throw new Error('desteklenmiyor');
}
export async function fotoHazirla(_uri: string): Promise<AkisGorseli> {
  throw new Error('desteklenmiyor');
}
