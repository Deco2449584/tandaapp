import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { getLatestCapturedPhotoUri, getLatestUploadData } from '@/src/state/capturePhoto';

export default function SuccessScreen() {
  const router = useRouter();
  const { employeeId, employeeName, actionType, photoUri } = useLocalSearchParams<{
    employeeId?: string;
    employeeName?: string;
    actionType?: string;
    photoUri?: string;
  }>();
  const [imageLoadError, setImageLoadError] = useState(false);
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const actionLabel = actionType === 'check_out' ? 'REGISTRO DE SALIDA' : 'REGISTRO DE ENTRADA';

  const now = new Date();
  const hour = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString();
  const uploadData = useMemo(() => getLatestUploadData(), []);
  const cleanPhotoUri = photoUri && photoUri !== 'undefined' ? photoUri : '';
  const photoSource = uploadData.photoUrl || cleanPhotoUri || getLatestCapturedPhotoUri();
  const attendanceRecordId = uploadData.attendanceRecordId;
  const savedAt = uploadData.savedAt;
  const cleanPhotoUrl = uploadData.photoUrl;
  const compactPhotoUrl = cleanPhotoUrl ? `${cleanPhotoUrl.slice(0, 55)}...` : 'No disponible';
  const savedAtLabel = savedAt ? new Date(savedAt).toLocaleString() : `${date} ${hour}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/');
    }, 5000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>TIMETRACKER PRO</Text>

      <View style={styles.checkCircle}>
        <Text style={styles.checkIcon}>✓</Text>
      </View>

      <Text style={[styles.title, { fontSize: isTablet ? 52 : 34 }]}>REGISTRO EXITOSO</Text>

      <View style={[styles.summaryCard, { width: isTablet ? 560 : 330 }]}>
        <Text style={styles.row}>Empleado: {employeeName || employeeId || '-'}</Text>
        <Text style={styles.row}>Accion: {actionLabel}</Text>
        <Text style={styles.row}>Hora: {hour}</Text>
        <Text style={styles.row}>Fecha: {date}</Text>
        <Text style={styles.rowSmall}>Registro ID: {attendanceRecordId || '-'}</Text>
        <Text style={styles.rowSmall}>Guardado: {savedAtLabel}</Text>
        <Text style={styles.rowSmall}>URL imagen: {compactPhotoUrl}</Text>
      </View>

      {photoSource ? (
        <Image
          source={{ uri: photoSource }}
          style={[styles.photoPreview, { width: isTablet ? 170 : 130, height: isTablet ? 170 : 130, borderRadius: isTablet ? 85 : 65 }]}
          onError={() => setImageLoadError(true)}
        />
      ) : null}
      {imageLoadError ? <Text style={styles.imageError}>No se pudo cargar la imagen desde la URL guardada.</Text> : null}

      <Text style={styles.autoBackText}>Volviendo al inicio en 5 segundos...</Text>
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
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  summaryCard: {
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
    fontSize: 22,
  },
  rowSmall: {
    color: '#cae8db',
    fontSize: 13,
  },
  imageError: {
    marginTop: 8,
    color: '#fca5a5',
    fontSize: 12,
    textAlign: 'center',
  },
  autoBackText: {
    marginTop: 14,
    color: '#b6d8c9',
    fontSize: 14,
  },
  photoPreview: {
    marginTop: 14,
    borderWidth: 3,
    borderColor: '#2ce28c',
  },
});
