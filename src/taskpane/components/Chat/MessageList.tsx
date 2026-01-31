/**
 * MessageList Component - Virtualized message list display
 * 
 * Features:
 * - react-window FixedSizeList for performance with large lists
 * - Auto-scroll to bottom on new messages
 * - Empty state display
 * - Loading indicator
 */

import React, { useEffect, useRef } from 'react';
import { FixedSizeList as List } from 'react-window';
import { ChatMessage } from '../../../shared/types/chat';
import { MessageItem } from './MessageItem';
import { makeStyles, tokens, Text, Spinner } from '@fluentui/react-components';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    backgroundColor: tokens.colorNeutralBackground1,
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: '32px',
    textAlign: 'center',
  },
  emptyStateTitle: {
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground2,
    marginBottom: '8px',
  },
  emptyStateText: {
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground3,
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
});

export interface MessageListProps {
  messages: ChatMessage[];
  isLoading?: boolean;
  height?: number;
  itemSize?: number;
  autoScrollToBottom?: boolean;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  isLoading = false,
  height = 600,
  itemSize = 120,
  autoScrollToBottom = true,
}) => {
  const styles = useStyles();
  const listRef = useRef<List>(null);
  const prevMessageCountRef = useRef(messages.length);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (autoScrollToBottom && messages.length > prevMessageCountRef.current) {
      if (listRef.current) {
        listRef.current.scrollToItem(messages.length - 1, 'end');
      }
    }
    prevMessageCountRef.current = messages.length;
  }, [messages.length, autoScrollToBottom]);

  // Show loading state
  if (isLoading && messages.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <Spinner label="Loading messages..." />
        </div>
      </div>
    );
  }

  // Show empty state
  if (messages.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <Text className={styles.emptyStateTitle}>
            Start a conversation
          </Text>
          <Text className={styles.emptyStateText}>
            Ask me to create financial models, DCF analyses, or scenario tables.
          </Text>
        </div>
      </div>
    );
  }

  // Render function for each message item
  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const message = messages[index];
    return <MessageItem message={message} style={style} />;
  };

  return (
    <div className={styles.container}>
      <List
        ref={listRef}
        height={height}
        itemCount={messages.length}
        itemSize={itemSize}
        width="100%"
        overscanCount={5}
      >
        {Row}
      </List>
    </div>
  );
};
