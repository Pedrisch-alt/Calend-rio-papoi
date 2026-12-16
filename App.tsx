import React, { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import html from './src/html';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function getPushToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Papoi', importance: Notifications.AndroidImportance.HIGH,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;
    const t = await Notifications.getDevicePushTokenAsync(); // token FCM nativo
    return typeof t.data === 'string' ? t.data : null;
  } catch {
    return null;
  }
}

export default function App() {
  const web = useRef<WebView>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { getPushToken().then(setToken); }, []);

  useEffect(() => {
    if (token && loaded) {
      web.current?.injectJavaScript(
        `window.PAPOI_PUSH_TOKEN=${JSON.stringify(token)};window.dispatchEvent(new Event('papoi-token'));true;`);
    }
  }, [token, loaded]);

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <WebView
        ref={web}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://papoi.local/' }}
        injectedJavaScriptBeforeContentLoaded={'window.PAPOI_CLOUD = true; true;'}
        onLoadEnd={() => setLoaded(true)}
        javaScriptEnabled
        domStorageEnabled
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        overScrollMode="never"
        setSupportMultipleWindows={false}
        style={s.web}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  web: { flex: 1, backgroundColor: '#FFFFFF' },
});
