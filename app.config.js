module.exports = {
  expo: {
    name: 'komment',
    slug: 'komment',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    backgroundColor: '#151124',
    web: {
      bundler: 'metro',
      output: 'single',
    },
    android: {
      package: 'com.komment.app',
      allowBackup: false,
      softwareKeyboardLayoutMode: 'resize',
    },
    plugins: [
      'expo-asset',
      'expo-font',
      'expo-image',
      ['expo-navigation-bar', { enforceContrast: false, style: 'dark' }],
      ['expo-audio', { microphonePermission: 'Allow komment to record voice notes.' }],
      ['expo-location', { locationWhenInUsePermission: 'Allow komment to find conversations near you.' }],
      ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY ? [
        ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }],
      ] : []),
    ],
  },
};
