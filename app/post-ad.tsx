import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function PostAd() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Post Your Ad</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0f',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
});
