import { router } from 'expo-router';

// Geri gidilecek ekran yoksa (ör. sayfa doğrudan açıldıysa) gardıroba dön.
export function geriDon() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
