import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BouncingDots, Field, GhostButton, PrimaryButton } from '@/components/ui';
import { firebaseConfigured } from '@/lib/config';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const { signIn, signInWithEmail, signUpWithEmail, resetPasswordForEmail, continueAsGuest } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const [mode, setMode] = useState<'menu' | 'login' | 'signup' | 'forgot'>('menu');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (!firebaseConfigured) {
      setError('Accounts are not set up for this app yet — guest mode works fully until then.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Enter your display name.');
        return;
      }
      if (password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      void run(() => signUpWithEmail(name, email, password));
      return;
    }
    void run(() => signInWithEmail(email, password));
  };

  const submitForgot = () => {
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    void run(async () => {
      await resetPasswordForEmail(email);
      setMessage('Password reset email sent. Check your inbox.');
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.heroMark}>🚗</Text>
          <Text style={styles.kicker}>CARCARE</Text>
          <Text style={styles.display}>Never miss{'\n'}a service.</Text>
          <Text style={styles.intro}>
            Know every warning light, track every service, and ask about any noise, smell or quote —
            in plain language.
          </Text>
        </View>

        {mode === 'menu' ? (
          <>
            <PrimaryButton
              label="Continue with Google"
              onPress={() => {
                if (!firebaseConfigured) {
                  setError('Accounts are not set up for this app yet — guest mode works fully until then.');
                  return;
                }
                void run(() => signIn());
              }}
            />
            <View style={styles.gap} />
            <PrimaryButton label="Create account" onPress={() => setMode('signup')} />
            <View style={styles.gap} />
            <GhostButton label="Log in" onPress={() => setMode('login')} />
            <View style={styles.gap} />
            <GhostButton label="Continue without an account" onPress={() => { continueAsGuest(); router.replace('/'); }} />
            <Text style={styles.guestNote}>Guest mode lasts for this visit only.</Text>
          </>
        ) : (
          <>
            {mode === 'signup' ? (
              <Field label="Display name" placeholder="Your name" value={name} onChangeText={setName} />
            ) : null}
            <Field
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
            />
            {mode !== 'forgot' ? (
              <Field
                label="Password"
                placeholder="Your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            ) : null}
            {mode === 'signup' ? (
              <Field
                label="Confirm password"
                placeholder="Repeat your password"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
              />
            ) : null}
            {busy ? (
              <BouncingDots />
            ) : (
              <PrimaryButton
                label={mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset email' : 'Log in'}
                onPress={mode === 'forgot' ? submitForgot : submit}
              />
            )}
            <View style={styles.gap} />
            {mode === 'login' ? (
              <>
                <GhostButton label="Forgot password?" onPress={() => setMode('forgot')} />
                <View style={styles.gap} />
              </>
            ) : null}
            <GhostButton label="← Back" onPress={() => { setMode('menu'); setError(null); setMessage(null); }} />
          </>
        )}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {message ? <Text style={styles.messageText}>{message}</Text> : null}
        <Text style={styles.privacy}>
          CarCare never stores bank details. Your garage data stays on your device until accounts are set up.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ink },
  scroll: { flex: 1 },
  content: { paddingTop: 40, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  hero: { marginBottom: 28 },
  heroMark: { fontSize: 56 },
  kicker: { ...type.label, color: palette.yellow, marginTop: 12, textTransform: 'uppercase' },
  display: { fontFamily: 'BarlowCondensed_800ExtraBold', fontSize: 54, lineHeight: 58, color: '#F6F4EF', marginTop: 6 },
  intro: { fontSize: 16, lineHeight: 24, color: '#D1D5DB', marginTop: 12 },
  gap: { height: 12 },
  guestNote: { ...type.caption, color: '#9CA3AF', textAlign: 'center', marginTop: 12 },
  errorText: { color: '#FCA5A5', ...type.body, marginTop: 14 },
  messageText: { color: palette.yellow, ...type.body, marginTop: 14 },
  privacy: { ...type.caption, color: '#9CA3AF', marginTop: 22, textAlign: 'center' },
});
