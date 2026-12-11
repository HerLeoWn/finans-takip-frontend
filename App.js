import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Wallet, PlusCircle, CalendarClock, PieChart } from 'lucide-react-native';

import HomeScreen from './src/screens/HomeScreen';
import TransactionsScreen from './src/screens/TransactionsScreen';
import DebtsScreen from './src/screens/DebtsScreen';
import PortfolioReportScreen from './src/screens/PortfolioReportScreen';
import AuthScreen from './src/screens/AuthScreen';
import SpotlightTour from './src/components/SpotlightTour';
import BackendPulseLoader from './src/components/BackendPulseLoader';
import VexaSystemOverlays from './src/components/VexaSystemOverlays';
import VexaSplashScreen from './src/components/VexaSplashScreen';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { setApiUserId } from './src/services/api';
import { registerForPushNotificationsAsync } from './src/services/notifications';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator();

function MainTabs({ currentUser, onLogout, onRestartTour }) {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useTheme();
  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 58 + bottomPadding,
            paddingBottom: bottomPadding,
            paddingTop: 8,
          },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
          tabBarIcon: ({ color, size }) => {
            if (route.name === 'Özet') return <Wallet size={size} color={color} />;
            if (route.name === 'İşlem Ekle') return <PlusCircle size={size} color={color} />;
            if (route.name === 'Borçlar') return <CalendarClock size={size} color={color} />;
            if (route.name === 'Portföy & Rapor') return <PieChart size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Özet">
          {(props) => <HomeScreen {...props} currentUser={currentUser} onLogout={onLogout} onRestartTour={onRestartTour} />}
        </Tab.Screen>
        <Tab.Screen name="İşlem Ekle" component={TransactionsScreen} />
        <Tab.Screen name="Borçlar" component={DebtsScreen} />
        <Tab.Screen name="Portföy & Rapor" component={PortfolioReportScreen} />
      </Tab.Navigator>
    </>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    const restoreSession = async () => {
      try {
        const saved = await AsyncStorage.getItem('vexa_user');
        if (saved) {
          const parsed = JSON.parse(saved);
          setApiUserId(parsed.id);
          setUser(parsed);
        }
      } catch (e) {}
      setBooting(false);
    };
    restoreSession();
    registerForPushNotificationsAsync();
  }, []);

  const handleAuthenticated = async (loggedUser, isNewUser) => {
    setApiUserId(loggedUser.id);
    setUser(loggedUser);
    await AsyncStorage.setItem('vexa_user', JSON.stringify(loggedUser));

    const tourDone = await AsyncStorage.getItem(`vexa_tour_${loggedUser.id}`);
    if (isNewUser || !tourDone) {
      setShowTour(true);
    }
  };

  const handleCompleteTour = async () => {
    setShowTour(false);
    if (user?.id) {
      await AsyncStorage.setItem(`vexa_tour_${user.id}`, 'true');
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('vexa_user');
    setUser(null);
    setShowTour(false);
  };

  if (!splashDone) {
    return <VexaSplashScreen onFinish={() => setSplashDone(true)} />;
  }

  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: '#0B0D11' }}>
          {booting ? (
            <>
              <BackendPulseLoader statusText="Vexa oturumu doğrulanıyor..." />
              <VexaSystemOverlays />
            </>
          ) : !user ? (
            <AuthScreen onAuthenticated={handleAuthenticated} />
          ) : (
            <View style={{ flex: 1 }}>
              <NavigationContainer>
                <MainTabs currentUser={user} onLogout={handleLogout} onRestartTour={() => setShowTour(true)} />
              </NavigationContainer>
              {showTour && <SpotlightTour userName={user.name || 'Dostum'} onComplete={handleCompleteTour} />}
            </View>
          )}
        </View>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
