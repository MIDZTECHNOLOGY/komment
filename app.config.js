module.exports = {
  expo: {
    name: 'komment',
    slug: 'komment',
    owner: 'midz',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    backgroundColor: '#151124',
    extra: {
      eas: {
        projectId: '83f4a1c2-6dd7-4bad-a28d-33b68d9f3f6f',
      },
    },
    icon: './assets/icon.png',
    ios: {
      bundleIdentifier: 'com.komment.app',
      buildNumber: '1',
    },
    web: {
      bundler: 'metro',
      output: 'single',
    },
    android: {
      package: 'com.komment.app',
      versionCode: 1,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-foreground.png',
        backgroundColor: '#151124',
      },
      allowBackup: false,
      softwareKeyboardLayoutMode: 'resize',
    },
    plugins: [
      ['expo-splash-screen', {
        image: './assets/splash.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#151124',
      }],
      'expo-asset',
      'expo-font',
      'expo-image',
      ['expo-navigation-bar', { enforceContrast: false, style: 'dark' }],
      ['expo-image-picker', {
        photosPermission: 'Allow Komment to select profile pictures and images for messages.',
        cameraPermission: false,
        microphonePermission: 'Allow Komment to record voice notes.',
      }],
      ['expo-audio', {
        microphonePermission: 'Allow Komment to record voice notes.',
        enableBackgroundPlayback: false,
      }],
      ['expo-location', {
        locationWhenInUsePermission: 'Allow Komment to find conversations near you.',
        locationAlwaysPermission: false,
        locationAlwaysAndWhenInUsePermission: false,
      }],
      ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY ? [
        ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }],
      ] : []),
    ],
  },
};
