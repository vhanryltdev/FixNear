/**
 * AuthGuardModal
 *
 * A lightweight bottom-sheet-style modal that prompts unauthenticated users
 * to sign in or create an account before accessing a protected action.
 *
 * Usage:
 *   const { showAuthGuard, AuthGuardModal } = useAuthGuard();
 *   showAuthGuard({ actionLabel: 'send a message' });
 *
 * Or use the standalone component directly:
 *   <AuthGuardModal
 *     visible={show}
 *     onClose={() => setShow(false)}
 *     actionLabel="book a service"
 *     onSignIn={() => router.push('/profile')}
 *     onCreateAccount={() => router.push('/profile?register=true')}
 *   />
 */

import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import {
  User,
  UserPlus,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { FixNearColors } from '@/constants/theme';

interface AuthGuardModalProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** Close the modal without navigating */
  onClose: () => void;
  /**
   * Short description of what the user tried to do, shown in the message.
   * e.g. "book a service", "send a message", "save a professional"
   */
  actionLabel?: string;
  /** Override the default sign-in navigation */
  onSignIn?: () => void;
  /** Override the default create-account navigation */
  onCreateAccount?: () => void;
}

export function AuthGuardModal({
  visible,
  onClose,
  actionLabel = 'do this',
  onSignIn,
  onCreateAccount,
}: AuthGuardModalProps) {
  const handleSignIn = () => {
    onClose();
    if (onSignIn) {
      onSignIn();
    } else {
      router.push('/profile');
    }
  };

  const handleCreateAccount = () => {
    onClose();
    if (onCreateAccount) {
      onCreateAccount();
    } else {
      // Profile screen with register param so it can open the register view
      router.push('/profile');
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          {/* Handle bar */}
          <View style={styles.handle} />

          {/* Close button */}
          <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={12} accessibilityLabel="Close">
            <X size={20} color={FixNearColors.secondaryText} strokeWidth={2} />
          </Pressable>

          {/* Icon */}
          <View style={styles.iconWrap}>
            <ShieldCheck size={32} color={FixNearColors.primary} strokeWidth={2} />
          </View>

          {/* Text */}
          <Text style={styles.title}>Sign in required</Text>
          <Text style={styles.desc}>
            You need to be signed in to {actionLabel}. It only takes a moment.
          </Text>

          {/* Buttons */}
          <View style={styles.btnGroup}>
            <Pressable
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              onPress={handleSignIn}
              accessibilityLabel="Sign In"
            >
              <User size={16} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.primaryBtnText}>Sign In</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressed]}
              onPress={handleCreateAccount}
              accessibilityLabel="Create Account"
            >
              <UserPlus size={16} color={FixNearColors.primary} strokeWidth={2.5} />
              <Text style={styles.outlineBtnText}>Create a Free Account</Text>
            </Pressable>

            <Pressable style={styles.skipBtn} onPress={onClose} accessibilityLabel="Cancel">
              <Text style={styles.skipText}>Maybe later</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Convenience hook for showing the AuthGuardModal from anywhere.
 *
 * @example
 * const { visible, actionLabel, showAuthGuard, hideAuthGuard } = useAuthGuard();
 * ...
 * <AuthGuardModal visible={visible} onClose={hideAuthGuard} actionLabel={actionLabel} />
 */
export function useAuthGuard() {
  const [visible, setVisible] = React.useState(false);
  const [actionLabel, setActionLabel] = React.useState('do this');

  const showAuthGuard = React.useCallback((opts?: { actionLabel?: string }) => {
    if (opts?.actionLabel) setActionLabel(opts.actionLabel);
    setVisible(true);
  }, []);

  const hideAuthGuard = React.useCallback(() => setVisible(false), []);

  return { visible, actionLabel, showAuthGuard, hideAuthGuard };
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 36 : 28,
    alignItems: 'center',
    gap: 10,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.1, shadowRadius: 10 },
      android: { elevation: 10 },
      web: { boxShadow: '0 -4px 20px rgba(0,0,0,0.12)' },
    }),
  } as any,
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 8,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 20,
    padding: 4,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    textAlign: 'center',
  },
  desc: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  btnGroup: {
    width: '100%',
    gap: 10,
  },
  primaryBtn: {
    backgroundColor: FixNearColors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: FixNearColors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    backgroundColor: '#FFFFFF',
  },
  outlineBtnText: {
    color: FixNearColors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  skipBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  skipText: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  pressed: { opacity: 0.72 },
});
