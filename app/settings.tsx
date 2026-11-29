import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BouncingDots, Field, GhostButton, PrimaryButton, TabBar } from '@/components/ui';
import { firebaseConfigured, appVersion, appName } from '@/lib/config';
import { firebaseStatusMessage } from '@/lib/firebase';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const {
    user,
    guest,
    signOut,
    updateDisplayName,
    setAvatarData,
    sendPasswordReset,
    showDemoData,
    setShowDemoData,
    clearDemoData,
    clearHistory,
    car,
    updateCar,
  } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const [name, setName] = useState(user?.name ?? '');
  const [mileage, setMileage] = useState(String(car.mileage));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveProfile = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      if (name.trim() && name.trim() !== user?.name) {
        await updateDisplayName(name.trim());
      }
      const miles = Number(mileage);
      if (Number.isFinite(miles) && miles > 0 && miles !== car.mileage) {
        updateCar({ mileage: miles });
      }
      setMessage('Saved.');
    } catch {
      setError('Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const pickPhoto = async () => {
    if (!user) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    // Client-side resize before storing: keep the stored picture small.
    const resized = await ImageManipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 256 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true },
    );
    if (resized.base64) {
      await setAvatarData(`data:image/jpeg;base64,${resized.base64}`);
      setMessage('Profile picture updated.');
    }
  };

  const resetPassword = async () => {
    setError(null);
    setMessage(null);
    try {
      await sendPasswordReset();
      setMessage('Password reset email sent. Check your inbox.');
    } catch {
      setError('Could not send the reset email. Try again.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>SETTINGS</Text>
        <Text style={styles.display}>Profile &amp; garage</Text>

        <Text style={styles.sectionTitle}>Your profile</Text>
        {user ? (
          <View style={styles.card}>
            {user.photo ? (
              <Image source={{ uri: user.photo }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarLetter}>{(user.name ?? 'C').charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <Text style={styles.profileName}>{user.name ?? 'Driver'}</Text>
            <Text style={styles.profileMeta}>{user.email ?? ''}</Text>
            <Text style={styles.profileMeta}>
              Signed in with {user.provider === 'google.com' ? 'Google' : user.provider === 'password' ? 'email and password' : user.provider ?? 'an account'}
            </Text>
            <View style={styles.profileActions}>
              <GhostButton label="Change picture" onPress={() => void pickPhoto()} />
              {user.provider === 'password' ? (
                <GhostButton label="Send password reset email" onPress={() => void resetPassword()} />
              ) : null}
            </View>
            <Field label="Display name" placeholder="Your name" value={name} onChangeText={setName} />
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.body}>
              {guest
                ? 'You are browsing as a guest for this visit only. Sign in to keep your garage on your account.'
                : 'You are not signed in.'}
            </Text>
            <View style={styles.profileActions}>
              <PrimaryButton label="Sign in" onPress={() => router.push('/welcome')} />
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>Your car</Text>
        <View style={styles.card}>
          <Text style={styles.body}>
            {car.year} {car.make} {car.model} · Plate {car.plate}
          </Text>
          <Field
            label="Current mileage"
            placeholder="48200"
            value={mileage}
            onChangeText={setMileage}
            keyboardType="numeric"
          />
        </View>

        {saving ? <BouncingDots /> : <PrimaryButton label="Save changes" onPress={() => void saveProfile()} />}
        {message ? <Text style={styles.messageText}>{message}</Text> : null}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Text style={styles.sectionTitle}>Demo data</Text>
        <View style={styles.card}>
          <Text style={styles.body}>
            The seeded demo car and services are labelled DEMO. Turn them off to see only your own services.
          </Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Show demo data</Text>
            <GhostButton label={showDemoData ? 'On — tap to hide' : 'Off — tap to show'} onPress={() => setShowDemoData(!showDemoData)} />
          </View>
          <View style={styles.row}>
            <GhostButton label="Clear demo data" onPress={clearDemoData} />
            <GhostButton label="Clear history" onPress={clearHistory} />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Help &amp; about</Text>
        <View style={styles.card}>
          <GhostButton label="Help & safety" onPress={() => router.push('/help')} />
          <View style={{ height: 10 }} />
          <Text style={styles.body}>
            {appName} · version {appVersion}
          </Text>
          <Text style={styles.body}>Accounts: {firebaseConfigured ? 'configured' : firebaseStatusMessage()}</Text>
          <Text style={styles.body}>CarCare never stores bank details.</Text>
        </View>

        {user || guest ? (
          <View style={styles.signOutRow}>
            <GhostButton label="Sign out" onPress={() => void signOut()} />
          </View>
        ) : null}
      </ScrollView>
      <TabBar current="/settings" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  kicker: { ...type.label, color: palette.steel, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 24, marginBottom: 10 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.line,
  },
  avatar: { width: 72, height: 72, borderRadius: 36, marginBottom: 10 },
  avatarFallback: { backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { color: palette.yellow, fontSize: 28, fontWeight: '800' },
  profileName: { ...type.subtitle, color: palette.ink },
  profileMeta: { ...type.body, color: palette.steel, marginTop: 2 },
  profileActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 12 },
  body: { ...type.body, color: palette.body },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  rowLabel: { ...type.subtitle, color: palette.ink },
  messageText: { color: palette.success, ...type.body, marginTop: 10 },
  errorText: { color: palette.error, ...type.body, marginTop: 10 },
  signOutRow: { marginTop: 22, alignSelf: 'flex-start' },
});
