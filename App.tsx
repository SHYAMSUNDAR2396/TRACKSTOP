import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DashboardScreen from './src/screens/DashboardScreen';
import AppDetailScreen from './src/screens/AppDetailScreen';
import ReportScreen from './src/screens/ReportScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import { TrackerHit } from './src/types';

export type RootStackParamList = {
  Dashboard: undefined;
  AppDetail: {
    appName: string;
    hits: TrackerHit[];
  };
  Report: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const ONBOARDED_KEY = 'onboarded';

function App() {
  const [isCheckingOnboarding, setIsCheckingOnboarding] = useState<boolean>(true);
  const [isOnboarded, setIsOnboarded] = useState<boolean>(false);

  useEffect(() => {
    const loadOnboarding = async () => {
      try {
        const flag = await AsyncStorage.getItem(ONBOARDED_KEY);
        setIsOnboarded(flag === 'true');
      } finally {
        setIsCheckingOnboarding(false);
      }
    };

    loadOnboarding().catch(() => {
      setIsCheckingOnboarding(false);
      setIsOnboarded(false);
    });
  }, []);

  const handleFinishOnboarding = async () => {
    await AsyncStorage.setItem(ONBOARDED_KEY, 'true');
    setIsOnboarded(true);
  };

  if (isCheckingOnboarding) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#1A56A0" />
      </View>
    );
  }

  if (!isOnboarded) {
    return <OnboardingScreen onFinish={handleFinishOnboarding} />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Dashboard">
        <Stack.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AppDetail"
          component={AppDetailScreen}
          options={({ route }) => ({
            title: route.params.appName,
          })}
        />
        <Stack.Screen
          name="Report"
          component={ReportScreen}
          options={{ title: 'Privacy Report' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
});

export default App;
