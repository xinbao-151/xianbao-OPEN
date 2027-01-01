import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yueerzhisheng.app',
  appName: '悦耳之声',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0a0b0f',
  },
  plugins: {
    // Patch fetch/XHR to go through the native HTTP stack. Provider APIs do not
    // send CORS headers, so this is required for the Android WebView.
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
