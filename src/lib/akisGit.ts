import { router } from 'expo-router';
import { uyelikOku } from './akis';

/** Üyeyse paylaşma ekranı, değilse önce katılma ekranı. */
export async function akistaPaylas(params: { kombin: string } | { ornek: string }) {
  if (await uyelikOku()) router.push({ pathname: '/akis-paylas', params });
  else router.navigate('/akis');
}
