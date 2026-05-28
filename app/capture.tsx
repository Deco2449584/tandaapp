import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  FaceDetectorClassifications,
  FaceDetectorLandmarks,
  FaceDetectorMode,
  detectFacesAsync,
  type FaceFeature,
} from 'expo-face-detector';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

type CameraPicture = {
  uri: string;
  width: number;
  height: number;
};

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

function scoreFace(face: FaceFeature, width: number, height: number): number {
  const faceWidth = face.bounds.size.width;
  const faceHeight = face.bounds.size.height;
  const areaRatio = (faceWidth * faceHeight) / (width * height);

  const centerX = face.bounds.origin.x + faceWidth / 2;
  const centerY = face.bounds.origin.y + faceHeight / 2;
  const dx = Math.abs(centerX - width / 2) / (width / 2);
  const dy = Math.abs(centerY - height / 2) / (height / 2);
  const centered = clamp(1 - (dx * 0.9 + dy * 1.1));

  const sizeIdeal = 0.2;
  const sizeTolerance = 0.15;
  const sizeFit = clamp(1 - Math.abs(areaRatio - sizeIdeal) / sizeTolerance);

  const rollPenalty = face.rollAngle == null ? 1 : clamp(1 - Math.abs(face.rollAngle) / 20);
  const yawPenalty = face.yawAngle == null ? 1 : clamp(1 - Math.abs(face.yawAngle) / 25);

  return clamp(centered * 0.5 + sizeFit * 0.35 + rollPenalty * 0.075 + yawPenalty * 0.075);
}

export default function CaptureScreen() {
  const router = useRouter();
  const { employeeId } = useLocalSearchParams<{ employeeId?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);

  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('Buscando rostro...');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [detectorUnavailable, setDetectorUnavailable] = useState(false);
  const stableDetectionsRef = useRef(0);

  const progressPercent = useMemo(() => Math.round(progress * 100), [progress]);
  const circleBorderColor = progress >= 0.9 ? '#21cf79' : '#7eecc1';

  const analyzeFrame = useCallback(async () => {
    if (!cameraRef.current || isCapturing || capturedUri) return;

    try {
      setIsCapturing(true);
      const photo = (await cameraRef.current.takePictureAsync({
        quality: 0.5,
        skipProcessing: true,
      })) as CameraPicture;

      const detection = await detectFacesAsync(photo.uri, {
        mode: FaceDetectorMode.fast,
        detectLandmarks: FaceDetectorLandmarks.none,
        runClassifications: FaceDetectorClassifications.none,
        minDetectionInterval: 0,
      });

      if (detection.faces.length !== 1) {
        stableDetectionsRef.current = 0;
        setProgress((prev) => prev * 0.7);
        setStatus(detection.faces.length === 0 ? 'No detecto rostro. Acercate.' : 'Solo una cara en pantalla.');
        return;
      }

      const score = scoreFace(detection.faces[0], photo.width, photo.height);
      setProgress((prev) => prev * 0.55 + score * 0.45);

      if (score >= 0.9) {
        stableDetectionsRef.current += 1;
        setStatus('Excelente enfoque. Preparando captura...');
      } else if (score >= 0.7) {
        stableDetectionsRef.current = 0;
        setStatus('Casi listo. Centra un poco mas el rostro.');
      } else {
        stableDetectionsRef.current = 0;
        setStatus('Ajusta distancia y encuadre del rostro.');
      }

      if (stableDetectionsRef.current >= 2) {
        setCapturedUri(photo.uri);
        setProgress(1);
        setStatus('Foto capturada correctamente.');
      }
    } catch (error) {
      if (!detectorUnavailable) {
        setDetectorUnavailable(true);
        setStatus('Detector no disponible en Expo Go. Usa build de desarrollo.');
      }
    } finally {
      setIsCapturing(false);
    }
  }, [capturedUri, detectorUnavailable, isCapturing]);

  useFocusEffect(
    useCallback(() => {
      const interval = setInterval(() => {
        void analyzeFrame();
      }, 1200);
      return () => clearInterval(interval);
    }, [analyzeFrame])
  );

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

      <Text style={styles.header}>REGISTRANDO ENTRADA</Text>
      <Text style={styles.subHeader}>Empleado ID: {employeeId ?? '-'}</Text>

      <View style={styles.card}>
        <View style={[styles.faceRing, { borderColor: circleBorderColor }]}>
          <CameraView ref={cameraRef} style={styles.camera} facing="front" />
        </View>
      </View>

      <Text style={styles.statusText}>{status}</Text>
      <Text style={styles.progressText}>Calidad de captura: {progressPercent}%</Text>

      {capturedUri ? (
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Usar foto y continuar</Text>
        </Pressable>
      ) : detectorUnavailable ? (
        <Pressable style={styles.primaryButton} onPress={analyzeFrame}>
          <Text style={styles.primaryButtonText}>Intentar captura manual</Text>
        </Pressable>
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
    width: 320,
    height: 320,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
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
  primaryButtonText: {
    color: '#ecfff5',
    fontWeight: '700',
    fontSize: 16,
  },
});
