import {
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Acilis } from '@/components/Acilis';
import { UstSerit } from '@/components/UstSerit';
import { DilSaglayici } from '@/i18n';
import { GardiropSaglayici } from '@/lib/gardirop';
import { KombinSaglayici } from '@/lib/kombinler';
import { OrnekSaglayici } from '@/lib/ornekler';
import { ProfilSaglayici } from '@/lib/profil';
import { surumYenileKur } from '@/lib/surumYenile';
import { renk } from '@/theme';

surumYenileKur();

export default function KokDuzen() {
  const [yuklendi] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  // Açılış videosu her iki durumda da aynı yerde durur: yazı tipleri yüklenince yeniden başlamaz
  if (!yuklendi)
    return (
      <>
        <View style={{ flex: 1, backgroundColor: renk.zemin }} />
        <Acilis />
      </>
    );

  return (
    <>
    <SafeAreaProvider>
      <UstSerit>
      <DilSaglayici>
        <ProfilSaglayici>
          <GardiropSaglayici>
            <KombinSaglayici>
            <OrnekSaglayici>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="parca-ekle" options={{ presentation: 'modal' }} />
              <Stack.Screen name="toplu-ekle" options={{ presentation: 'modal' }} />
              <Stack.Screen name="parca/[id]" />
              <Stack.Screen name="kombin-kur" options={{ presentation: 'modal' }} />
              <Stack.Screen name="kombin/[id]" />
              <Stack.Screen name="kombin-onizle" />
              <Stack.Screen name="ornek/[id]" />
              <Stack.Screen name="ornek-gorsel" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
              <Stack.Screen name="parca-gorsel" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
              <Stack.Screen name="analiz" />
              <Stack.Screen name="valiz" />
              <Stack.Screen name="sezon" />
              <Stack.Screen name="ihtiyac" />
              <Stack.Screen name="indirimler" />
              <Stack.Screen name="magazalar" />
              <Stack.Screen name="olculer" />
              <Stack.Screen name="akis-paylas" />
              <Stack.Screen name="akis-grup" />
              <Stack.Screen name="akis-yorum/[id]" />
              <Stack.Screen name="akis-uye/[id]" />
              <Stack.Screen name="akis-hareket" />
              <Stack.Screen name="yakisir" />
              <Stack.Screen name="ilan/[id]" />
              <Stack.Screen name="utu/[id]" />
              <Stack.Screen name="uzerimde" />
              <Stack.Screen name="giydir/[id]" />
              <Stack.Screen name="hosgeldin" options={{ gestureEnabled: false, animation: 'fade' }} />
            </Stack>
            </OrnekSaglayici>
            </KombinSaglayici>
          </GardiropSaglayici>
        </ProfilSaglayici>
      </DilSaglayici>
      </UstSerit>
    </SafeAreaProvider>
    <Acilis />
    </>
  );
}
