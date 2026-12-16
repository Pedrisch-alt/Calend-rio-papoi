import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import html from './src/html';

// PAPOI_CLOUD liga o login e a sincronização com o servidor.
const FLAG = 'window.PAPOI_CLOUD = true; true;';

export default function App() {
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <WebView
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://papoi.local/' }}
        injectedJavaScriptBeforeContentLoaded={FLAG}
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
