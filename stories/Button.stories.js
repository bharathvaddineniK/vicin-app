import React from 'react';
import { View, Alert } from 'react-native';
import { storiesOf } from '@storybook/react-native';

import Button from '../src/components/Button';

const CenterView = ({ children }) => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
    {children}
  </View>
);

const handlePress = (buttonType) => {
  Alert.alert('Button Pressed!', `You pressed the ${buttonType} button`);
};

storiesOf('Button', module)
  .addDecorator((getStory) => <CenterView>{getStory()}</CenterView>)
  .add('Default', () => (
    <Button
      title="Default Button"
      onPress={() => handlePress('Default')}
    />
  ))
  .add('Variants', () => (
    <View style={{ gap: 16 }}>
      <Button
        title="Primary"
        variant="primary"
        onPress={() => handlePress('Primary')}
      />
      <Button
        title="Secondary"
        variant="secondary"
        onPress={() => handlePress('Secondary')}
      />
      <Button
        title="Outline"
        variant="outline"
        onPress={() => handlePress('Outline')}
      />
      <Button
        title="Ghost"
        variant="ghost"
        onPress={() => handlePress('Ghost')}
      />
    </View>
  ))
  .add('Sizes', () => (
    <View style={{ gap: 16 }}>
      <Button
        title="Small Button"
        size="small"
        onPress={() => handlePress('Small')}
      />
      <Button
        title="Medium Button"
        size="medium"
        onPress={() => handlePress('Medium')}
      />
      <Button
        title="Large Button"
        size="large"
        onPress={() => handlePress('Large')}
      />
    </View>
  ))
  .add('States', () => (
    <View style={{ gap: 16 }}>
      <Button
        title="Normal Button"
        onPress={() => handlePress('Normal')}
      />
      <Button
        title="Disabled Button"
        disabled={true}
        onPress={() => handlePress('Disabled')}
      />
    </View>
  ));
