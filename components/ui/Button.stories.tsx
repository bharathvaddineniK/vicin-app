import React from 'react';
import { storiesOf } from '@storybook/react-native';
import { Button } from './Button';
import { View } from 'react-native';

storiesOf('Button', module)
  .add('Primary', () => (
    <View style={{ padding: 20 }}>
      <Button title="Primary" onPress={() => {}} variant="primary" />
    </View>
  ))
  .add('Accent', () => (
    <View style={{ padding: 20 }}>
      <Button title="Accent" onPress={() => {}} variant="accent" />
    </View>
  ))
  .add('Outline', () => (
    <View style={{ padding: 20 }}>
      <Button title="Outline" onPress={() => {}} variant="outline" />
    </View>
  ))
  .add('Disabled', () => (
    <View style={{ padding: 20 }}>
      <Button title="Disabled" onPress={() => {}} disabled />
    </View>
  ));
