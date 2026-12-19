import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { listRemindersApi } from '../api/endpoints';
import { LoadingView } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { DeckDetailScreen } from '../screens/DeckDetailScreen';
import { DeckFormScreen } from '../screens/DeckFormScreen';
import { DecksScreen } from '../screens/DecksScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { RemindersScreen } from '../screens/RemindersScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { StudyScreen } from '../screens/StudyScreen';
import { TodayScreen } from '../screens/TodayScreen';
import { colors } from '../theme';
import type { AppStackParamList, AuthStackParamList, MainTabParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const remindersQuery = useQuery({
    queryKey: ['reminders'],
    queryFn: listRemindersApi,
  });
  const unreadCount = remindersQuery.data?.meta.unreadCount ?? 0;

  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: { fontWeight: '700', color: colors.text },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
            Today: 'today-outline',
            Decks: 'layers-outline',
            Stats: 'bar-chart-outline',
            Reminders: 'notifications-outline',
            Profile: 'person-outline',
          };
          return <Ionicons name={iconMap[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="Today" component={TodayScreen} options={{ title: 'Bugun' }} />
      <Tabs.Screen name="Decks" component={DecksScreen} options={{ title: "To'plamlar" }} />
      <Tabs.Screen name="Stats" component={StatsScreen} options={{ title: 'Statistika' }} />
      <Tabs.Screen
        name="Reminders"
        component={RemindersScreen}
        options={{
          title: 'Eslatmalar',
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
        }}
      />
      <Tabs.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <LoadingView label="Sessiya tekshirilmoqda..." />;
  }

  return (
    <NavigationContainer>
      {!isAuthenticated ? (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      ) : (
        <AppStack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.card },
            headerTitleStyle: { fontWeight: '700', color: colors.text },
          }}
        >
          <AppStack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <AppStack.Screen
            name="DeckDetail"
            component={DeckDetailScreen}
            options={({ route }) => ({ title: route.params.title ?? "To'plam" })}
          />
          <AppStack.Screen
            name="DeckForm"
            component={DeckFormScreen}
            options={({ route }) => ({
              title: route.params?.deckId ? "To'plamni tahrirlash" : "Yangi to'plam",
            })}
          />
          <AppStack.Screen
            name="Study"
            component={StudyScreen}
            options={({ route }) => ({ title: route.params.title ?? 'Takrorlash' })}
          />
        </AppStack.Navigator>
      )}
    </NavigationContainer>
  );
}
