/**
 * MessageItem Component - Individual message display
 * 
 * Features:
 * - Role-based styling (user vs assistant messages)
 * - Timestamp display
 * - Status indicators
 * - Code block rendering
 */

import React from 'react';
import { ChatMessage } from '../../../shared/types/chat';
import { makeStyles, tokens, Text, Badge } from '@fluentui/react-components';
import { PersonRegular, BotRegular, ErrorCircleRegular } from '@fluentui/react-icons';

const useStyles = makeStyles({
  messageItem: {
    display: 'flex',
    flexDirection: 'column',
    padding: '12px 16px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
  },
  messageHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
  },
  messageIcon: {
    fontSize: '20px',
    color: tokens.colorBrandForeground1,
  },
  userIcon: {
    color: tokens.colorPaletteBlueForeground2,
  },
  assistantIcon: {
    color: tokens.colorPalettePurpleForeground2,
  },
  systemIcon: {
    color: tokens.colorPaletteRedForeground2,
  },
  messageRole: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
    textTransform: 'capitalize',
  },
  messageTimestamp: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    marginLeft: 'auto',
  },
  messageContent: {
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  messageFooter: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '8px',
  },
  streamingIndicator: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
  },
  errorMessage: {
    backgroundColor: tokens.colorPaletteRedBackground1,
    borderLeft: `4px solid ${tokens.colorPaletteRedBorder1}`,
  },
});

export interface MessageItemProps {
  message: ChatMessage;
  style?: React.CSSProperties;
}

export const MessageItem: React.FC<MessageItemProps> = ({ message, style }) => {
  const styles = useStyles();

  const getIcon = () => {
    switch (message.role) {
      case 'user':
        return <PersonRegular className={`${styles.messageIcon} ${styles.userIcon}`} />;
      case 'assistant':
        return <BotRegular className={`${styles.messageIcon} ${styles.assistantIcon}`} />;
      case 'system':
        return <ErrorCircleRegular className={`${styles.messageIcon} ${styles.systemIcon}`} />;
      default:
        return null;
    }
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffMs = now.getTime() - messageDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const hasError = message.metadata?.error;
  const isStreaming = message.metadata?.isStreaming;

  return (
    <div 
      className={`${styles.messageItem} ${hasError ? styles.errorMessage : ''}`}
      style={style}
    >
      <div className={styles.messageHeader}>
        {getIcon()}
        <Text className={styles.messageRole}>{message.role}</Text>
        <Text className={styles.messageTimestamp}>
          {formatTimestamp(message.timestamp)}
        </Text>
      </div>

      <div className={styles.messageContent}>
        {message.content}
      </div>

      {(isStreaming || hasError) && (
        <div className={styles.messageFooter}>
          {isStreaming && (
            <Badge appearance="tint" color="informative" size="small">
              Streaming...
            </Badge>
          )}
          {hasError && (
            <Badge appearance="filled" color="danger" size="small">
              Error: {hasError.code}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
};
