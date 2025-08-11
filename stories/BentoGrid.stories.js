import React from 'react';
import { View } from 'react-native';
import { storiesOf } from '@storybook/react-native';
import { action } from '@storybook/addon-actions';

import BentoGrid from '../src/components/BentoGrid';

const FullScreenView = ({ children }) => (
  <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
    {children}
  </View>
);

// Sample posts data for stories
const samplePosts = [
  {
    id: 1,
    title: "New Coffee Shop Opening",
    content: "Amazing local roastery just opened on Main Street. They have the best espresso in town!",
    author: "Sarah M.",
    distance: "0.3 mi",
    timeAgo: "2h ago",
    category: "Food",
    imageUrl: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=300&h=200&fit=crop"
  },
  {
    id: 2,
    title: "Lost Dog - Please Help",
    content: "Golden retriever named Max went missing near Oak Park. Very friendly, wearing blue collar.",
    author: "Mike R.",
    distance: "1.2 mi",
    timeAgo: "4h ago",
    category: "Alert",
  },
  {
    id: 3,
    title: "Farmers Market Today",
    content: "Fresh produce, local honey, and handmade crafts. Open until 3 PM at City Square.",
    author: "Downtown Assoc.",
    distance: "2.1 mi",
    timeAgo: "6h ago",
    category: "Event",
    imageUrl: "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=300&h=200&fit=crop"
  },
  {
    id: 4,
    title: "Free Piano Lessons",
    content: "Offering beginner piano lessons for kids. 20 years experience. Contact for details.",
    author: "Jennifer L.",
    distance: "0.8 mi",
    timeAgo: "1d ago",
    category: "Service",
  },
  {
    id: 5,
    title: "Road Construction Alert",
    content: "Elm Street will be closed for repairs from 9 AM to 4 PM today. Use alternate routes.",
    author: "City Works",
    distance: "1.5 mi",
    timeAgo: "3h ago",
    category: "Alert",
  },
  {
    id: 6,
    title: "Garage Sale This Weekend",
    content: "Huge multi-family sale! Furniture, books, toys, and more. Saturday & Sunday 8 AM - 4 PM.",
    author: "Neighborhood Group",
    distance: "0.6 mi",
    timeAgo: "12h ago",
    category: "Sale",
    imageUrl: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300&h=200&fit=crop"
  }
];

const shortPosts = samplePosts.slice(0, 3);
const mediumPosts = samplePosts.slice(0, 4);

storiesOf('BentoGrid', module)
  .addDecorator((getStory) => <FullScreenView>{getStory()}</FullScreenView>)
  .add('Full Grid (6 posts)', () => (
    <BentoGrid
      posts={samplePosts}
      onPostPress={action('post-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ))
  .add('Medium Grid (4 posts)', () => (
    <BentoGrid
      posts={mediumPosts}
      onPostPress={action('post-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ))
  .add('Small Grid (3 posts)', () => (
    <BentoGrid
      posts={shortPosts}
      onPostPress={action('post-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ))
  .add('Single Post', () => (
    <BentoGrid
      posts={[samplePosts[0]]}
      onPostPress={action('post-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ))
  .add('Two Posts', () => (
    <BentoGrid
      posts={samplePosts.slice(0, 2)}
      onPostPress={action('post-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ))
  .add('Extended Grid (9 posts)', () => (
    <BentoGrid
      posts={[
        ...samplePosts,
        {
          id: 7,
          title: "Book Club Meeting",
          content: "Monthly book club meeting at the library. This month we're reading 'The Seven Husbands of Evelyn Hugo'.",
          author: "Library Staff",
          distance: "1.8 mi",
          timeAgo: "1d ago",
          category: "Event",
        },
        {
          id: 8,
          title: "Yoga in the Park",
          content: "Free outdoor yoga session every Sunday morning. Bring your own mat!",
          author: "Wellness Group",
          distance: "0.9 mi",
          timeAgo: "2d ago",
          category: "Event",
        },
        {
          id: 9,
          title: "Local Bakery Special",
          content: "Fresh croissants and pastries available. 20% off before 10 AM!",
          author: "Corner Bakery",
          distance: "0.4 mi",
          timeAgo: "8h ago",
          category: "Food",
          imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&h=200&fit=crop"
        }
      ]}
      onPostPress={action('post-press')}
      onComment={action('comment-press')}
      onShare={action('share-press')}
      onReport={action('report-press')}
    />
  ));
