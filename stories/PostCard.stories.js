import React from 'react';
import { View } from 'react-native';
import { storiesOf } from '@storybook/react-native';
import { action } from '@storybook/addon-actions';
import { select, boolean, text } from '@storybook/addon-knobs';

import PostCard from '../src/components/PostCard';

const CenterView = ({ children }) => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#F9FAFB' }}>
    {children}
  </View>
);

storiesOf('PostCard', module)
  .addDecorator((getStory) => <CenterView>{getStory()}</CenterView>)
  .add('Default', () => (
    <PostCard
      title="New Coffee Shop Opening"
      content="Amazing local roastery just opened on Main Street. They have the best espresso in town!"
      author="Sarah M."
      distance="0.3 mi"
      timeAgo="2h ago"
      category="Food"
      onPress={action('card-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ))
  .add('With Image', () => (
    <PostCard
      title="Farmers Market Today"
      content="Fresh produce, local honey, and handmade crafts. Open until 3 PM at City Square."
      author="Downtown Assoc."
      distance="2.1 mi"
      timeAgo="6h ago"
      category="Event"
      imageUrl="https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=300&h=200&fit=crop"
      onPress={action('card-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ))
  .add('Different Sizes', () => (
    <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
      <PostCard
        title="Small Card"
        content="This is a small card example."
        author="User A"
        distance="0.5 mi"
        timeAgo="1h ago"
        category="Alert"
        size="small"
        onPress={action('small-press')}
        onComment={action('comment-press')}
        onShare={action('share-press')}
        onReport={action('report-press')}
      />
      <PostCard
        title="Medium Card"
        content="This is a medium card example with more content to show how it looks."
        author="User B"
        distance="1.2 mi"
        timeAgo="3h ago"
        category="Service"
        size="medium"
        onPress={action('medium-press')}
        onComment={action('comment-press')}
        onShare={action('share-press')}
        onReport={action('report-press')}
      />
      <PostCard
        title="Large Card"
        content="This is a large card example with even more content to demonstrate how the layout adapts to different sizes and content lengths."
        author="User C"
        distance="2.0 mi"
        timeAgo="5h ago"
        category="Event"
        size="large"
        onPress={action('large-press')}
        onComment={action('comment-press')}
        onShare={action('share-press')}
        onReport={action('report-press')}
      />
    </View>
  ))
  .add('Different Categories', () => (
    <View style={{ gap: 16 }}>
      <PostCard
        title="Food & Dining"
        content="New restaurant opening soon!"
        author="Local Foodie"
        distance="0.8 mi"
        timeAgo="1h ago"
        category="Food"
        size="medium"
        onPress={action('food-press')}
        onComment={action('comment-press')}
        onShare={action('share-press')}
        onReport={action('report-press')}
      />
      <PostCard
        title="Community Alert"
        content="Road construction on Main Street."
        author="City Works"
        distance="1.5 mi"
        timeAgo="2h ago"
        category="Alert"
        size="medium"
        onPress={action('alert-press')}
        onComment={action('comment-press')}
        onShare={action('share-press')}
        onReport={action('report-press')}
      />
      <PostCard
        title="Local Service"
        content="Piano lessons available for kids."
        author="Music Teacher"
        distance="0.6 mi"
        timeAgo="4h ago"
        category="Service"
        size="medium"
        onPress={action('service-press')}
        onComment={action('comment-press')}
        onShare={action('share-press')}
        onReport={action('report-press')}
      />
    </View>
  ))
  .add('Interactive', () => (
    <PostCard
      title={text('Title', 'Interactive Post')}
      content={text('Content', 'This post content can be customized using the knobs panel.')}
      author={text('Author', 'Test User')}
      distance={text('Distance', '1.0 mi')}
      timeAgo={text('Time Ago', '30m ago')}
      category={select('Category', ['Food', 'Alert', 'Event', 'Service', 'Sale'], 'Food')}
      size={select('Size', ['small', 'medium', 'large'], 'medium')}
      imageUrl={boolean('Show Image', false) ? 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=300&h=200&fit=crop' : undefined}
      onPress={action('interactive-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ));
