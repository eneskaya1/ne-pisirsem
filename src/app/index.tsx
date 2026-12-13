import { Text, View } from 'react-native';

import { RECIPES } from '@data/index';

export default function Home() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Ne Pişirsem? · {RECIPES.length} tarif</Text>
    </View>
  );
}
