import { Platform } from 'react-native';

/** Phones animate outside of JavaScript. Browsers have no such driver. */
export const useNativeDriver = Platform.OS !== 'web';
