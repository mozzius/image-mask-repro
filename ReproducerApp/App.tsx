import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Button,
  Image,
  type ImageStyle,
  Settings,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const photo = require('./assets/photo.png');
const COUNT = 40;

// Launch with `-scene square|circle|cases` to pick a scene without tapping.
const SCENES = ['square', 'circle', 'cases'] as const;
type Scene = (typeof SCENES)[number];

const CASES: [string, ImageStyle][] = [
  ['no radius', {}],
  ['radius 16', { borderRadius: 16 }],
  ['circle', { borderRadius: 999 }],
  ['continuous', { borderRadius: 24, borderCurve: 'continuous' }],
  ['top corners', { borderTopLeftRadius: 24, borderTopRightRadius: 24 }],
  ['padding', { borderRadius: 24, padding: 10 }],
  ['border', { borderRadius: 24, borderWidth: 6 }],
  ['one border', { borderRadius: 24, borderBottomWidth: 6 }],
  ['shadow', { borderRadius: 24, boxShadow: '0 4 8 rgba(0,0,0,0.5)' }],
];

function App() {
  const [scene, setScene] = useState<Scene>(Settings.get('scene') ?? 'square');

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.buttons}>
          {SCENES.map(s => (
            <Button key={s} title={s} onPress={() => setScene(s)} />
          ))}
        </View>
        {scene === 'cases' ? (
          <View style={styles.grid}>
            {CASES.map(([name, style]) => (
              <View key={name} style={styles.case}>
                <Image source={photo} style={[styles.large, style]} />
                <Text>{name}</Text>
              </View>
            ))}
          </View>
        ) : (
          <>
            <Text style={styles.title}>
              {COUNT} {scene} images
            </Text>
            <Moving>
              <View style={styles.grid}>
                {Array.from({ length: COUNT }, (_, i) => (
                  <Image
                    key={i}
                    source={photo}
                    style={[styles.small, scene === 'circle' && styles.circle]}
                  />
                ))}
              </View>
            </Moving>
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

// Keeps the images moving, as in a scroll. The render server only redraws the
// parts of the screen that change.
function Moving({ children }: { children: ReactNode }) {
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const move = (toValue: number) =>
      Animated.timing(y, { toValue, duration: 1000, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([move(150), move(0)]));
    loop.start();
    return () => loop.stop();
  }, [y]);

  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  buttons: { flexDirection: 'row', justifyContent: 'center' },
  title: { textAlign: 'center', marginBottom: 12 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  small: { width: 56, height: 56 },
  circle: { borderRadius: 28 },
  case: { alignItems: 'center', gap: 4 },
  large: { width: 104, height: 104, borderColor: 'black' },
});

export default App;
