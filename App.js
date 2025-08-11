import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { LoginScreen, SignUpScreen, VerificationScreen, ProfileSetupScreen } from './src/screens';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login', 'signup', 'verification', 'profile-setup'
  const [screenParams, setScreenParams] = useState({});

  const navigation = {
    navigate: (screenName, params = {}) => {
      setCurrentScreen(screenName);
      setScreenParams(params);
    },
    goBack: () => {
      // Simple back navigation - go to previous screen
      if (currentScreen === 'profile-setup') {
        setCurrentScreen('verification');
      } else if (currentScreen === 'verification') {
        setCurrentScreen('signup');
      } else if (currentScreen === 'signup') {
        setCurrentScreen('login');
      }
      setScreenParams({});
    },
    reset: (resetParams) => {
      setCurrentScreen(resetParams.routes[0].name);
      setScreenParams({});
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'signup':
        return <SignUpScreen navigation={navigation} />;
      case 'verification':
        return <VerificationScreen navigation={navigation} route={{ params: screenParams }} />;
      case 'profile-setup':
        return <ProfileSetupScreen navigation={navigation} route={{ params: screenParams }} />;
      case 'login':
      default:
        return <LoginScreen navigation={navigation} />;
    }
  };

  return (
    <>
      {renderScreen()}
      <StatusBar style="auto" />
    </>
  );
}
