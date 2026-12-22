import React, { useEffect } from "react";
import { StyleSheet, Dimensions, Text, View } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  Easing,
  useReducedMotion,
} from "react-native-reanimated";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useTranslation } from "react-i18next";
import FlipBoard from "./ui/FlipBoard";
import PilotHead from "./pilot/PilotHead";
import { Torso } from "./pilot/Pilot";
import { color, mascot as m, space, type } from "../theme/tokens";

const { width } = Dimensions.get("window");

type Props = { onFinish?: () => void };

export default function PeerTSplash({ onFinish }: Props) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const flyX     = useSharedValue(-width);
  const scale    = useSharedValue(0.9);
  const translateY = useSharedValue(0);
  const opacity  = useSharedValue(0);
  const bobY     = useSharedValue(0);
  const armRotate = useSharedValue(-12);
  const textOpacity = useSharedValue(0);
  const textY    = useSharedValue(14);

  useEffect(() => {
    const timer = setTimeout(() => onFinish?.(), 2600);
    if (reduceMotion) {
      flyX.value = 0;
      scale.value = 1;
      opacity.value = 1;
      textOpacity.value = 1;
      textY.value = 0;
      return () => clearTimeout(timer);
    }

    // Vuela desde la izquierda al centro
    flyX.value = withTiming(0, { duration: 650, easing: Easing.out(Easing.cubic) });
    opacity.value = withTiming(1, { duration: 350 });

    // Bounce al llegar al centro
    scale.value = withDelay(520, withSequence(
      withTiming(1.1,  { duration: 260, easing: Easing.out(Easing.quad) }),
      withTiming(0.95, { duration: 130 }),
      withTiming(1,    { duration: 110 }),
    ));
    translateY.value = withDelay(520, withSequence(
      withTiming(-8, { duration: 260 }),
      withTiming(3,  { duration: 130 }),
      withTiming(0,  { duration: 110 }),
    ));

    // Bob continuo después del aterrizaje
    bobY.value = withDelay(900, withRepeat(
      withSequence(
        withTiming(-10, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0,   { duration: 1500, easing: Easing.inOut(Easing.sin) }),
      ),
      -1, true
    ));

    // Saludo del brazo
    armRotate.value = withDelay(900, withRepeat(
      withSequence(
        withTiming(22,  { duration: 450, easing: Easing.inOut(Easing.sin) }),
        withTiming(-12, { duration: 450, easing: Easing.inOut(Easing.sin) }),
      ),
      -1, false
    ));

    // Texto
    textOpacity.value = withDelay(700, withTiming(1, { duration: 500 }));
    textY.value       = withDelay(700, withTiming(0, { duration: 500 }));

    return () => clearTimeout(timer);
  }, []);

  const sceneStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: flyX.value },
      { scale: scale.value },
      { translateY: translateY.value + bobY.value },
    ],
  }));

  const armStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${armRotate.value}deg` }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));

  return (
    <View style={styles.splash}>
      <Animated.View style={sceneStyle}>
        <Svg width={SCENE_W} height={SCENE_H} viewBox="0 0 280 210">
          <G strokeLinejoin="round" strokeLinecap="round" stroke={m.outline} strokeWidth={3.5}>
            {/* COLA Y ALA DE ATRÁS */}
            <Path d="M34 142 L18 92 L44 92 L72 134 Z" fill={m.planeStripe} />
            <Path d="M122 132 L104 112 L128 112 L152 132 Z" fill={m.planeShade} />
          </G>

          {/* PILOTO, asomado a la cabina */}
          <G transform="translate(98 14) scale(0.86)">
            <Torso />
            <G transform="translate(28 2) scale(1.04)">
              <PilotHead mood="greeting" />
            </G>
          </G>

          {/* FUSELAJE */}
          <G strokeLinejoin="round" strokeLinecap="round" stroke={m.outline} strokeWidth={3.5}>
            <Path
              d="M22 142 Q60 126 120 126 L206 126 Q252 128 262 152 Q254 178 200 180 L96 180 Q48 176 22 142 Z"
              fill={m.planeBody}
            />
            <Path d="M214 128 Q240 130 252 146 L222 146 Q214 140 214 128 Z" fill={m.planeWindow} />
            {[84, 106].map((x) => <Circle key={x} cx={x} cy={148} r={6} fill={m.planeWindow} />)}
            <Path d="M126 160 L188 160 L148 200 L112 200 Z" fill={m.planeShade} />
          </G>
          <Path d="M196 164 L248 164" stroke={m.planeStripe} strokeWidth={5} strokeLinecap="round" />
        </Svg>

        {/* BRAZO QUE SALUDA: el contenedor gira sobre su centro, el hombro */}
        <Animated.View style={[styles.armContainer, armStyle]}>
          <Svg width={ARM_BOX} height={ARM_BOX} viewBox="0 0 110 110">
            <G strokeLinecap="round">
              <Path d="M55 55 Q76 46 80 24" stroke={m.outline} strokeWidth={18} fill="none" />
              <Path d="M55 55 Q76 46 80 24" stroke={m.uniform} strokeWidth={12} fill="none" />
              <Circle cx={81} cy={17} r={9} fill={m.faceLight} stroke={m.outline} strokeWidth={3.5} />
            </G>
          </Svg>
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[styles.brand, textStyle]}
        accessible
        accessibilityLabel={`${t("common.appName")}. ${t("common.tagline")}`}
      >
        <FlipBoard value={t("common.appName")} size="md" />
        <Text style={styles.tagline}>{t("common.tagline")}</Text>
      </Animated.View>
    </View>
  );
}

const SCENE_W = 280;
const SCENE_H = 210;
const ARM_BOX = 110;
// Shoulder position inside the scene.
const SHOULDER = { x: 193, y: 118 };

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: color.signal,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  armContainer: {
    position: "absolute",
    left: SHOULDER.x - ARM_BOX / 2,
    top: SHOULDER.y - ARM_BOX / 2,
  },
  brand: { alignItems: "center", marginTop: space.xxl, gap: space.sm },
  tagline: { ...type.body, color: color.onSignal },
});
