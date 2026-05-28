import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { db, storage } from '@/src/services/firebase';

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
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const timerAnimation = useRef(new Animated.Value(0)).current;
  const [status, setStatus] = useState('Presiona el boton para iniciar la captura.');
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCounting, setIsCounting] = useState(false);
  const [countdown, setCountdown] = useState(3);

  const ringScale = timerAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.15],
  });
  const ringOpacity = timerAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 0.15],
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

        await addDoc(collection(db, 'attendance_records'), {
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

        router.replace({
          pathname: '/success' as never,
          params: {
            employeeId,
            employeeName: employeeName ?? '',
            actionType: resolvedAction,
            photoUri: photo.uri,
          },
        });
      } finally {
        setIsSaving(false);
      }
    },
    [employeeEmail, employeeId, employeeName, isSaving, resolvedAction, router, uriToBlob]
  );

  const startCountdownAndCapture = useCallback(() => {
    if (isCounting || isCapturing || isSaving) return;
    setIsCounting(true);
    setCountdown(3);
    setStatus('Mantente quieto. Captura en 3...');
    timerAnimation.setValue(0);

    Animated.timing(timerAnimation, {
      toValue: 1,
      duration: 3000,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          if (countdownRef.current) {
            clearInterval(countdownRef.current);
            countdownRef.current = null;
          }
          setStatus('Capturando foto...');
          void captureNow().then((photo) => {
            if (photo) {
              void finishAndSave(photo);
            }
            setIsCounting(false);
            setCountdown(3);
            timerAnimation.setValue(0);
          });
          return 0;
        }
        setStatus(`Mantente quieto. Captura en ${next}...`);
        return next;
      });
    }, 1000);
  }, [captureNow, finishAndSave, isCapturing, isCounting, isSaving, timerAnimation]);

  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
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

      <Text style={styles.header}>
        {resolvedAction === 'check_in' ? 'REGISTRANDO ENTRADA' : 'REGISTRANDO SALIDA'}
      </Text>
      <Text style={styles.subHeader}>Empleado ID: {employeeId ?? '-'}</Text>

      <View style={styles.card}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.timerRing,
            {
              transform: [{ scale: ringScale }],
              opacity: ringOpacity,
            },
          ]}
        />
        <View style={styles.faceRing}>
          <CameraView ref={cameraRef} style={styles.camera} facing="front" />
        </View>
      </View>

      <Text style={styles.statusText}>{status}</Text>
      <Text style={styles.progressText}>
        {isCounting ? `Temporizador: ${countdown}s` : 'Listo para capturar'}
      </Text>

      <Pressable
        style={[styles.primaryButton, (isCounting || isCapturing || isSaving) && styles.primaryButtonDisabled]}
        onPress={startCountdownAndCapture}
        disabled={isCounting || isCapturing || isSaving}>
        <Text style={styles.primaryButtonText}>
          {isSaving ? 'Guardando...' : isCounting ? 'Preparando captura...' : 'Tomar foto'}
        </Text>
      </Pressable>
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
    width: 320,
    height: 320,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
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
    borderColor: '#21cf79',
  },
  faceRing: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#041712',
  },
  camera: {
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  statusText: {
    color: '#e9fff5',
    marginTop: 18,
    textAlign: 'center',
    fontSize: 16,
  },
  progressText: {
    color: '#9ad7be',
    marginTop: 6,
    marginBottom: 14,
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: '#14a460',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 999,
    marginTop: 8,
  },
  primaryButtonDisabled: {
    opacity: 0.75,
  },
  primaryButtonText: {
    color: '#ecfff5',
    fontWeight: '700',
    fontSize: 16,
  },
});
