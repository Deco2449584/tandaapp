import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export default function SuccessScreen() {
  const router = useRouter();
  const { employeeId, employeeName, actionType, photoUri } = useLocalSearchParams<{
    employeeId?: string;
    employeeName?: string;
    actionType?: string;
    photoUri?: string;
  }>();
  const [seconds, setSeconds] = useState(3);

  const actionLabel = actionType === 'check_out' ? 'REGISTRO DE SALIDA' : 'REGISTRO DE ENTRADA';

  useEffect(() => {
    if (seconds <= 0) {
      router.replace('/');
      return;
    }

    const timer = setTimeout(() => setSeconds((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [router, seconds]);

  const now = new Date();
  const hour = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString();

  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>TIMETRACKER PRO</Text>

      <View style={styles.checkCircle}>
        <Text style={styles.checkIcon}>✓</Text>
      </View>

      <Text style={styles.title}>REGISTRO EXITOSO</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.row}>Empleado: {employeeName || employeeId || '-'}</Text>
        <Text style={styles.row}>Accion: {actionLabel}</Text>
        <Text style={styles.row}>Hora: {hour}</Text>
        <Text style={styles.row}>Fecha: {date}</Text>
      </View>

      {photoUri ? <Image source={{ uri: photoUri }} style={styles.photoPreview} /> : null}

      <Text style={styles.countdown}>
        {seconds > 0 ? `Reiniciando en ${seconds}...` : 'Reiniciando...'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#08221c',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  brand: {
    color: '#9bd7c1',
    marginBottom: 12,
    letterSpacing: 1,
  },
  checkCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(30, 207, 121, 0.25)',
    borderWidth: 3,
    borderColor: '#21cf79',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  checkIcon: {
    color: '#47ed9c',
    fontSize: 44,
    fontWeight: '700',
  },
  title: {
    color: '#f3fff8',
    fontSize: 44,
    fontWeight: '700',
    marginBottom: 16,
  },
  summaryCard: {
    minWidth: 460,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 6,
  },
  row: {
    color: '#e6fff3',
    fontSize: 20,
  },
  countdown: {
    marginTop: 14,
    color: '#a8d8c3',
    fontSize: 18,
  },
  photoPreview: {
    marginTop: 14,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#2ce28c',
  },
});
