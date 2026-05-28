import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { db, storage } from '@/src/services/firebase';
import { setLatestCapturedPhotoUri, setLatestUploadData } from '@/src/state/capturePhoto';

type CameraPicture = {
  uri: string;
  width: number;
  height: number;
};

export default function CaptureScreen() {
  const router = useRouter();
  const { employeeId, actionType, employeeName, employeeEmail } = useLocalSearchParams<{
    employeeId?: string;
    actionType?: string;
    employeeName?: string;
    employeeEmail?: string;
  }>();
  const resolvedAction = actionType === 'check_out' ? 'check_out' : 'check_in';
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const timerAnimation = useRef(new Animated.Value(0)).current;
  const [status, setStatus] = useState('Centra el rostro y presiona capturar.');
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCounting, setIsCounting] = useState(false);

  const ringScale = timerAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.15],
  });
  const ringColor = timerAnimation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['#ef4444', '#f59e0b', '#22c55e'],
  });

  const uriToBlob = useCallback((uri: string): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = () => resolve(xhr.response as Blob);
      xhr.onerror = () => reject(new Error('No se pudo convertir imagen a blob'));
      xhr.responseType = 'blob';
      xhr.open('GET', uri, true);
      xhr.send(null);
    });
  }, []);

  const captureNow = useCallback(async (): Promise<CameraPicture | null> => {
    if (!cameraRef.current || isCapturing) return null;
    try {
      setIsCapturing(true);
      const photo = (await cameraRef.current.takePictureAsync({
        quality: 0.35,
        skipProcessing: true,
      })) as CameraPicture;
      setLatestCapturedPhotoUri(photo.uri);
      setStatus('Foto capturada correctamente.');
      return photo;
    } catch (error) {
      console.error(error);
      setStatus('No se pudo tomar la foto. Intenta nuevamente.');
      return null;
    } finally {
      setIsCapturing(false);
    }
  }, [isCapturing]);

  const finishAndSave = useCallback(
    async (photo: CameraPicture) => {
      if (!photo || !employeeId || isSaving) return;

      try {
        setIsSaving(true);
        setStatus('Subiendo foto...');

        const now = new Date();
        const year = String(now.getFullYear());
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const fileName = `${Date.now()}-${resolvedAction}.jpg`;
        const photoPath = `attendance/${employeeId}/${year}/${month}/${fileName}`;

        const imageBlob = await uriToBlob(photo.uri);
        const storageRef = ref(storage, photoPath);
        await uploadBytes(storageRef, imageBlob, { contentType: 'image/jpeg' });
        const photoUrl = await getDownloadURL(storageRef);
        (imageBlob as { close?: () => void }).close?.();

        setStatus('Guardando registro...');

        const attendanceRef = await addDoc(collection(db, 'attendance_records'), {
          employeeId,
          employeeNameSnapshot: employeeName ?? '',
          employeeEmailSnapshot: employeeEmail ?? '',
          type: resolvedAction,
          timestampServer: serverTimestamp(),
          source: 'expo-app',
          photoCaptured: true,
          photoPath,
          photoUrl,
        });

        await setDoc(
          doc(db, 'employees', employeeId),
          {
            lastAction: resolvedAction,
            lastTimestampServer: serverTimestamp(),
          },
          { merge: true }
        );

        setLatestUploadData({
          photoUrl,
          attendanceRecordId: attendanceRef.id,
          savedAt: now.toISOString(),
        });

        router.replace({
          pathname: '/success' as never,
          params: {
            employeeId,
            employeeName: employeeName ?? '',
            actionType: resolvedAction,
            photoUri: photo.uri,
          },
        });
      } catch (error) {
        console.error(error);
        setStatus('No se pudo guardar el registro. Intenta nuevamente.');
      } finally {
        setIsSaving(false);
      }
    },
    [employeeEmail, employeeId, employeeName, isSaving, resolvedAction, router, uriToBlob]
  );

  const startCountdownAndCapture = useCallback(() => {
    if (isCounting || isCapturing || isSaving) return;
    setIsCounting(true);
    setStatus('Preparando captura...');
    timerAnimation.setValue(0);

    Animated.timing(timerAnimation, {
      toValue: 1,
      duration: 3000,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();

    timeoutRef.current = setTimeout(() => {
      setStatus('Capturando foto...');
      void captureNow().then((photo) => {
        if (photo) {
          void finishAndSave(photo);
        }
        setIsCounting(false);
        timerAnimation.setValue(0);
      });
    }, 3000);
  }, [captureNow, finishAndSave, isCapturing, isCounting, isSaving, timerAnimation]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#22c87a" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionText}>Necesitamos permiso de camara para capturar rostro.</Text>
        <Pressable style={styles.primaryButton} onPress={() => void requestPermission()}>
          <Text style={styles.primaryButtonText}>Permitir camara</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>←</Text>
      </Pressable>

      <Text style={[styles.header, { fontSize: isTablet ? 44 : 30 }]}>
        {resolvedAction === 'check_in' ? 'REGISTRANDO ENTRADA' : 'REGISTRANDO SALIDA'}
      </Text>
      <Text style={styles.subHeader}>Empleado ID: {employeeId ?? '-'}</Text>

      <View style={[styles.card, { width: isTablet ? 520 : 330, height: isTablet ? 360 : 320 }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.timerRing,
            {
              borderColor: ringColor,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
        <View style={[styles.faceRing, { width: isTablet ? 250 : 220, height: isTablet ? 250 : 220, borderRadius: isTablet ? 125 : 110 }]}>
          <CameraView ref={cameraRef} style={[styles.camera, { width: isTablet ? 238 : 210, height: isTablet ? 238 : 210, borderRadius: isTablet ? 119 : 105 }]} facing="front" />
        </View>
      </View>

      <Text style={styles.statusText}>{status}</Text>

      <Pressable
        style={[
          styles.primaryButton,
          { width: isTablet ? 320 : 260, height: isTablet ? 62 : 54 },
          (isCounting || isCapturing || isSaving) && styles.primaryButtonDisabled,
        ]}
        onPress={startCountdownAndCapture}
        disabled={isCounting || isCapturing || isSaving}>
        <Text style={styles.primaryButtonText}>
          {isSaving ? 'Guardando...' : isCounting ? 'Preparando captura...' : 'Tomar foto'}
        </Text>
      </Pressable>

      {isSaving ? (
        <View style={styles.uploadOverlay}>
          <View style={styles.uploadCard}>
            <ActivityIndicator size="large" color="#22c55e" />
            <Text style={styles.uploadTitle}>Subiendo foto...</Text>
            <Text style={styles.uploadSubtitle}>No cierres la app durante este proceso.</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#08221c',
    alignItems: 'center',
    paddingTop: 24,
    paddingHorizontal: 20,
  },
  centered: {
    flex: 1,
    backgroundColor: '#08221c',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionText: {
    color: '#e6fff4',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 14,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    top: 24,
    zIndex: 2,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: '#fff',
    fontSize: 22,
    lineHeight: 24,
  },
  header: {
    color: '#f3fff9',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 8,
  },
  subHeader: {
    color: '#c5e3d8',
    marginTop: 6,
    marginBottom: 20,
    fontSize: 16,
  },
  card: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.09)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    overflow: 'visible',
  },
  timerRing: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 8,
  },
  faceRing: {
    borderWidth: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#041712',
  },
  camera: {
  },
  statusText: {
    color: '#e9fff5',
    marginTop: 18,
    textAlign: 'center',
    fontSize: 16,
  },
  primaryButton: {
    backgroundColor: '#14a460',
    borderRadius: 999,
    marginTop: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.75,
  },
  primaryButtonText: {
    color: '#ecfff5',
    fontWeight: '700',
    fontSize: 16,
  },
  uploadOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(1, 8, 6, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadCard: {
    width: 280,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: 'rgba(11, 34, 28, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(143, 255, 201, 0.28)',
    alignItems: 'center',
    gap: 8,
  },
  uploadTitle: {
    color: '#eafff2',
    fontSize: 18,
    fontWeight: '700',
  },
  uploadSubtitle: {
    color: '#b6d8c9',
    fontSize: 13,
    textAlign: 'center',
  },
});
