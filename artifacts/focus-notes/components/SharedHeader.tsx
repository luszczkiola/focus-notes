import React from 'react';
import { View, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SharedHeader() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? 52 : insets.top;
  return <View style={{ height: topPad }} />;
}
