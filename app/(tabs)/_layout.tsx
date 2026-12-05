// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { Compass, Navigation, Trophy, Award, User } from 'lucide-react-native';
import { useAppTheme } from '@/lib/theme';

type TabIconProps = { color: string; size: number; focused: boolean };

function ExploreIcon({ color, focused }: TabIconProps) {
  return <Compass size={22} color={color} strokeWidth={focused ? 2.3 : 1.75} />;
}
function HikeIcon({ color, focused }: TabIconProps) {
  return <Navigation size={21} color={color} strokeWidth={focused ? 2.3 : 1.75} />;
}
function LeadersIcon({ color, focused }: TabIconProps) {
  return <Trophy size={21} color={color} strokeWidth={focused ? 2.3 : 1.75} />;
}
function BadgesIcon({ color, focused }: TabIconProps) {
  return <Award size={22} color={color} strokeWidth={focused ? 2.3 : 1.75} />;
}
function ProfileIcon({ color, focused }: TabIconProps) {
  return <User size={22} color={color} strokeWidth={focused ? 2.3 : 1.75} />;
}

export default function TabLayout() {
  const { isDark, colors } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 86 : 68,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 22 : 8,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
          justifyContent: 'center',
        },
        tabBarActiveTintColor: isDark ? colors.lime : colors.forest,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          lineHeight: 14,
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explore', tabBarIcon: ExploreIcon }} />
      <Tabs.Screen name="hike" options={{ title: 'Hike', tabBarIcon: HikeIcon }} />
      <Tabs.Screen name="leaderboard" options={{ title: 'Leaders', tabBarIcon: LeadersIcon }} />
      <Tabs.Screen name="achievements" options={{ title: 'Badges', tabBarIcon: BadgesIcon }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ProfileIcon }} />
    </Tabs>
  );
}
