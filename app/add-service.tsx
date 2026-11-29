import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field, GhostButton, PrimaryButton } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function AddServiceScreen() {
  const router = useRouter();
  const { addService, car } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(todayIso());
  const [dueMileage, setDueMileage] = useState(String(car.mileage + 2000));
  const [cost, setCost] = useState('');
  const [shop, setShop] = useState('');
  const [notes, setNotes] = useState('');
  const [alreadyDone, setAlreadyDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!title.trim()) {
      setError('Give the service a name, e.g. "Oil change".');
      return;
    }
    const mileage = Number(dueMileage);
    if (!Number.isFinite(mileage) || mileage <= 0) {
      setError('Enter a mileage as a number, e.g. 50000.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) {
      setError('Enter the date as YYYY-MM-DD, e.g. 2026-12-20.');
      return;
    }
    const costNum = cost.trim() === '' ? null : Number(cost);
    if (costNum != null && (!Number.isFinite(costNum) || costNum < 0)) {
      setError('Enter the cost as a number, e.g. 68.');
      return;
    }
    addService({
      title: title.trim(),
      status: alreadyDone ? 'done' : 'upcoming',
      dueDate: dueDate.trim(),
      dueMileage: mileage,
      mileage: alreadyDone ? mileage : null,
      cost: costNum,
      shop: shop.trim() || 'Not set',
      notes: notes.trim(),
    });
    router.replace('/log');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back to log" onPress={() => router.back()} />
        <Text style={styles.display}>Add a service</Text>
        <Text style={styles.intro}>CarCare counts down to it from your Garage home.</Text>

        <View style={styles.form}>
          <Field label="Service" placeholder="e.g. Oil + filter change" value={title} onChangeText={setTitle} />
          <Field
            label="Due date (YYYY-MM-DD)"
            placeholder="2026-12-20"
            value={dueDate}
            onChangeText={setDueDate}
          />
          <Field
            label="Due mileage"
            placeholder="50000"
            value={dueMileage}
            onChangeText={setDueMileage}
            keyboardType="numeric"
          />
          <Field
            label="Estimated / actual cost ($)"
            placeholder="68"
            value={cost}
            onChangeText={setCost}
            keyboardType="numeric"
          />
          <Field label="Shop" placeholder="e.g. Glassboro Auto Care" value={shop} onChangeText={setShop} />
          <Field
            label="Notes"
            placeholder="Anything to remember"
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Already completed</Text>
            <Switch value={alreadyDone} onValueChange={setAlreadyDone} trackColor={{ true: palette.yellow, false: palette.steelSoft }} thumbColor={palette.ink} />
          </View>
        </View>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <PrimaryButton label="Save service" onPress={save} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  display: { ...type.display, color: palette.ink, marginTop: 18 },
  intro: { ...type.body, color: palette.steel, marginTop: 6 },
  form: { marginTop: 18 },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: palette.line,
    marginBottom: 14,
  },
  switchLabel: { ...type.subtitle, color: palette.ink },
  errorText: { color: palette.error, ...type.body, marginBottom: 10 },
});
