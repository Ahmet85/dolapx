import { Alert, Platform } from 'react-native';

/** Onay sorusu: evet → true. */
export function sor(soru: string, evet: string, vazgec: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(soru));
  return new Promise((coz) => Alert.alert(soru, undefined, [{ text: vazgec, style: 'cancel', onPress: () => coz(false) }, { text: evet, style: 'destructive', onPress: () => coz(true) }], { onDismiss: () => coz(false) }));
}
