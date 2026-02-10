// Crypto polyfill MUST load before any other module (ethers.js requires it)
import 'react-native-get-random-values';

// Then load the Expo Router entry point
import 'expo-router/entry';
