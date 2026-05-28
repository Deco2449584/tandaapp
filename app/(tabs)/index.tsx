import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { db } from '@/src/services/firebase';

type AttendanceType = 'check_in' | 'check_out';

export default function TandaScreen() {
  const [employeeId, setEmployeeId] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastAction, setLastAction] = useState<AttendanceType | null>(null);

  const registerAttendance = async (type: AttendanceType) => {
    const cleanId = employeeId.trim();
    if (!cleanId) {
      Alert.alert('Falta ID', 'Ingresa el ID de empleado.');
      return;
    }

    try {
      setLoading(true);
      await addDoc(collection(db, 'attendance_records'), {
        employeeId: cleanId,
        type,
        timestampServer: serverTimestamp(),
        source: 'expo-app',
      });
      setLastAction(type);
      setEmployeeId('');
      Alert.alert('Registro exitoso', type === 'check_in' ? 'Entrada registrada.' : 'Salida registrada.');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'No se pudo guardar en Firebase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>TIMETRACKER PRO</Text>
      <Text style={styles.title}>Registro de asistencia</Text>
      <Text style={styles.subtitle}>Ingresa ID y selecciona acción</Text>

      <TextInput
        value={employeeId}
        onChangeText={setEmployeeId}
        placeholder="ID de empleado"
        style={styles.input}
        keyboardType="number-pad"
        editable={!loading}
      />

      <View style={styles.actions}>
        <Pressable
          style={[styles.button, styles.buttonIn, loading && styles.buttonDisabled]}
          disabled={loading}
          onPress={() => registerAttendance('check_in')}>
          <Text style={styles.buttonText}>Registrar entrada</Text>
        </Pressable>

        <Pressable
          style={[styles.button, styles.buttonOut, loading && styles.buttonDisabled]}
          disabled={loading}
          onPress={() => registerAttendance('check_out')}>
          <Text style={styles.buttonText}>Registrar salida</Text>
        </Pressable>
      </View>

      {loading ? <ActivityIndicator size="large" color="#0ea05a" /> : null}

      {lastAction ? (
        <Text style={styles.lastAction}>
          Ultimo registro: {lastAction === 'check_in' ? 'Entrada' : 'Salida'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    backgroundColor: '#0a1e19',
  },
  brand: {
    color: '#78f6bf',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: 1,
  },
  title: {
    color: '#ffffff',
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '700',
  },
  subtitle: {
    color: '#b7c8c1',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 16,
    fontSize: 18,
  },
  actions: {
    gap: 12,
    marginBottom: 20,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonIn: {
    backgroundColor: '#0ea05a',
  },
  buttonOut: {
    backgroundColor: '#374151',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600',
  },
  lastAction: {
    color: '#cce9dd',
    textAlign: 'center',
    marginTop: 8,
  },
});
