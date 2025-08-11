import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';

const BentoGrid = ({ posts, onPostPress, onComment, onShare, onReport }) => {
  // Create a bento-style layout pattern
  const createBentoLayout = (posts) => {
    const layouts = [];
    let currentIndex = 0;

    while (currentIndex < posts.length) {
      // Pattern 1: Large + 2 Small
      if (currentIndex + 2 < posts.length) {
        layouts.push({
          type: 'largeWithSmall',
          posts: [
            { ...posts[currentIndex], size: 'large' },
            { ...posts[currentIndex + 1], size: 'small' },
            { ...posts[currentIndex + 2], size: 'small' }
          ]
        });
        currentIndex += 3;
      }
      // Pattern 2: 2 Medium
      else if (currentIndex + 1 < posts.length) {
        layouts.push({
          type: 'twoMedium',
          posts: [
            { ...posts[currentIndex], size: 'medium' },
            { ...posts[currentIndex + 1], size: 'medium' }
          ]
        });
        currentIndex += 2;
      }
      // Pattern 3: Single remaining
      else {
        layouts.push({
          type: 'single',
          posts: [{ ...posts[currentIndex], size: 'medium' }]
        });
        currentIndex += 1;
      }
    }

    return layouts;
  };

  const layouts = createBentoLayout(posts);

  const renderLayout = (layout, index) => {
    switch (layout.type) {
      case 'largeWithSmall':
        return (
          <View key={index} style={styles.largeWithSmallLayout}>
            <View style={styles.largeSection}>
              {renderPost(layout.posts[0])}
            </View>
            <View style={styles.smallSection}>
              {renderPost(layout.posts[1])}
              {renderPost(layout.posts[2])}
            </View>
          </View>
        );
      
      case 'twoMedium':
        return (
          <View key={index} style={styles.twoMediumLayout}>
            {renderPost(layout.posts[0])}
            {renderPost(layout.posts[1])}
          </View>
        );
      
      case 'single':
        return (
          <View key={index} style={styles.singleLayout}>
            {renderPost(layout.posts[0])}
          </View>
        );
      
      default:
        return null;
    }
  };

  const renderPost = (post) => {
    const PostCard = require('./PostCard').default;
    
    return (
      <PostCard
        key={post.id}
        title={post.title}
        content={post.content}
        author={post.author}
        distance={post.distance}
        timeAgo={post.timeAgo}
        category={post.category}
        imageUrl={post.imageUrl}
        size={post.size}
        onPress={() => onPostPress(post)}
        onComment={() => onComment(post)}
        onShare={() => onShare(post)}
        onReport={() => onReport(post)}
      />
    );
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {layouts.map((layout, index) => renderLayout(layout, index))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  
  // Layout patterns
  largeWithSmallLayout: {
    flexDirection: 'row',
    marginBottom: 16,
    height: 280,
  },
  largeSection: {
    flex: 1,
    marginRight: 8,
  },
  smallSection: {
    width: 160,
    justifyContent: 'space-between',
  },
  
  twoMediumLayout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    height: 240,
  },
  
  singleLayout: {
    alignItems: 'center',
    marginBottom: 16,
  },
});

export default BentoGrid;
