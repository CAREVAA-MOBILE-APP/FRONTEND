import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function Stars({ value, size = 16, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: onChange ? 8 : 2 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = value >= n ? 'star' : value >= n - 0.5 ? 'star-half' : 'star-outline';
        const star = <Ionicons name={icon} size={size} color="#F5A524" />;
        return onChange ? <Pressable key={n} onPress={() => onChange(n)} hitSlop={6} accessibilityLabel={`${n} star`}>{star}</Pressable> : <View key={n}>{star}</View>;
      })}
    </View>
  );
}
