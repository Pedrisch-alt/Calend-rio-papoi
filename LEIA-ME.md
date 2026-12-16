# Calendário de Papoi — gerar o APK (Windows)

Requisitos: Node.js 20+ instalado (nodejs.org) e conta grátis em expo.dev.

1. Extraia esta pasta (ex.: Documentos\papoi-apk) e abra o PowerShell dentro dela.
2. `npm install --legacy-peer-deps`
3. `npx expo install react-native-webview --legacy-peer-deps`
4. `npx eas-cli login`  (entre com sua conta do Expo)
5. `npx eas-cli init`   (aceite criar o projeto "papoi")
6. `npm run apk`        (aguarde ~10-15 min; no fim aparece um link para baixar o .apk)
7. Abra o link no celular (ou mande o arquivo por WhatsApp/Drive), toque no .apk e permita "instalar de fontes desconhecidas".

A tela do app fica em `www/index.html` (+ `cloud.js` para login/servidor).
Depois de qualquer mudança em `www/`, rode `npm run apk` de novo.
