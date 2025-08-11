import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';

const PostCard = ({
  title,
  content,
  author,
  distance,
  timeAgo,
  category,
  imageUrl,
  onPress,
  onComment,
  onShare,
  onReport,
  size = 'medium', // small, medium, large for bento grid
  ...props
}) => {
  const cardStyle = [
    styles.card,
    styles[size],
    imageUrl && styles.hasImage
  ];

  return (
    <TouchableOpacity style={cardStyle} onPress={onPress} activeOpacity={0.9} {...props}>
      {imageUrl && (
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
      )}
      
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{category}</Text>
          </View>
          <Text style={styles.distance}>{distance}</Text>
        </View>

        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        <Text style={styles.contentText} numberOfLines={3}>{content}</Text>

        <View style={styles.footer}>
          <View style={styles.authorInfo}>
            <Text style={styles.author}>{author}</Text>
            <Text style={styles.timeAgo}>{timeAgo}</Text>
          </View>
          
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionButton} onPress={onComment}>
              <Text style={styles.actionText}>💬</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={onShare}>
              <Text style={styles.actionText}>📤</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={onReport}>
              <Text style={styles.actionText}>⚠️</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  
  // Bento grid sizes
  small: {
    width: 160,
    height: 200,
  },
  medium: {
    width: 180,
    height: 240,
  },
  large: {
    width: 200,
    height: 280,
  },
  
  hasImage: {
    // Additional styling when image is present
  },
  
  image: {
    width: '100%',
    height: 80,
  },
  
  content: {
    padding: 12,
    flex: 1,
  },
  
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  
  categoryBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  
  categoryText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  
  distance: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
  },
  
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    lineHeight: 20,
  },
  
  contentText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 18,
    flex: 1,
  },
  
  footer: {
    marginTop: 8,
  },
  
  authorInfo: {
    marginBottom: 4,
  },
  
  author: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  
  timeAgo: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  
  actionButton: {
    padding: 4,
    borderRadius: 6,
    backgroundColor: '#F9FAFB',
    minWidth: 32,
    alignItems: 'center',
  },
  
  actionText: {
    fontSize: 14,
  },
});

export default PostCard;
