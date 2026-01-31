/**
 * InputBox Component - Chat input with auto-resize and debouncing
 * 
 * Features:
 * - Textarea with auto-resize functionality
 * - Debouncing for input events (300ms)
 * - Send button with loading state
 * - Enter key for sending (Shift+Enter for new line)
 * - Disabled state when Office.js not ready
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { 
  makeStyles, 
  tokens, 
  Textarea, 
  Button,
  Tooltip,
} from '@fluentui/react-components';
import { SendRegular } from '@fluentui/react-icons';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    padding: '16px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  inputRow: {
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-end',
  },
  textarea: {
    flex: 1,
    minHeight: '40px',
    maxHeight: '200px',
    resize: 'none',
  },
  sendButton: {
    minWidth: '40px',
    height: '40px',
  },
  characterCount: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    textAlign: 'right',
  },
  characterCountWarning: {
    color: tokens.colorPaletteYellowForeground2,
  },
  characterCountError: {
    color: tokens.colorPaletteRedForeground2,
  },
  disabledHint: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    fontStyle: 'italic',
  },
});

export interface InputBoxProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  isDisabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  debounceMs?: number;
}

export const InputBox: React.FC<InputBoxProps> = ({
  onSend,
  isLoading = false,
  isDisabled = false,
  placeholder = 'Ask me to create a financial model...',
  maxLength = 5000,
  debounceMs = 300,
}) => {
  const styles = useStyles();
  const [value, setValue] = useState('');
  const [debouncedValue, setDebouncedValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Debounce input changes
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, debounceMs);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [value, debounceMs]);

  // Auto-resize textarea
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, []);

  useEffect(() => {
    adjustTextareaHeight();
  }, [value, adjustTextareaHeight]);

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = event.target.value;
    if (newValue.length <= maxLength) {
      setValue(newValue);
    }
  };

  const handleSend = useCallback(() => {
    const trimmedValue = value.trim();
    if (trimmedValue && !isLoading && !isDisabled) {
      onSend(trimmedValue);
      setValue('');
      setDebouncedValue('');
      
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [value, isLoading, isDisabled, onSend]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Send on Enter (without Shift)
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const getCharacterCountStyle = () => {
    const length = value.length;
    const percentage = (length / maxLength) * 100;

    if (percentage >= 100) {
      return styles.characterCountError;
    } else if (percentage >= 90) {
      return styles.characterCountWarning;
    }
    return '';
  };

  const canSend = value.trim().length > 0 && !isLoading && !isDisabled;

  return (
    <div className={styles.container}>
      {isDisabled && (
        <div className={styles.disabledHint}>
          Waiting for Office.js to initialize...
        </div>
      )}
      
      <div className={styles.inputRow}>
        <Textarea
          ref={textareaRef}
          className={styles.textarea}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isDisabled || isLoading}
          resize="none"
          appearance="outline"
        />
        
        <Tooltip content={canSend ? 'Send message' : 'Type a message to send'} relationship="label">
          <Button
            className={styles.sendButton}
            appearance="primary"
            icon={<SendRegular />}
            onClick={handleSend}
            disabled={!canSend}
            aria-label="Send message"
          />
        </Tooltip>
      </div>

      <div className={`${styles.characterCount} ${getCharacterCountStyle()}`}>
        {value.length} / {maxLength}
      </div>
    </div>
  );
};
