import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sourdoughstudios.bloodandguts',
  appName: 'Blood and Guts',
  webDir: 'dist',
  backgroundColor: '#0c090a',
  ios: {
    contentInset: 'never',
    backgroundColor: '#0c090a',
    allowsLinkPreview: false,
  },
};

export default config;
