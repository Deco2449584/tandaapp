import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { db } from '@/src/services/firebase';

const TEST_EMPLOYEE = {
  id: '12345',
  name: 'Empleado Test',
  email: 'test@tanda.local',
  active: true,
  lastAction: 'check_out' as const,
};

export default function TandaScreen() {
  const [employeeId, setEmployeeId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const keypadWidth = isTablet ? 470 : 320;
  const keyWidth = isTablet ? 145 : 98;
  const keyHeight = isTablet ? 82 : 62;
  const titleSize = isTablet ? 56 : 40;

  useEffect(() => {
    const seedTestEmployee = async () => {
      if (!__DEV__) return;
      try {
        const employeeRef = doc(db, 'employees', TEST_EMPLOYEE.id);
        const employeeSnap = await getDoc(employeeRef);
        if (employeeSnap.exists()) return;

        await setDoc(
          employeeRef,
          {
            name: TEST_EMPLOYEE.name,
            email: TEST_EMPLOYEE.email,
            active: TEST_EMPLOYEE.active,
            lastAction: TEST_EMPLOYEE.lastAction,
          },
          { merge: true }
        );
      } catch (error) {
        console.error('No se pudo crear empleado de prueba', error);
      }
    };

    void seedTestEmployee();
  }, []);

  const handleNumberPress = (digit: string) => {
    if (employeeId.length >= 8) return;
    setEmployeeId((prev) => prev + digit);
  };

  const handleBackspace = () => {
    setEmployeeId((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setEmployeeId('');
  };

  const handleSubmit = async () => {
    if (!employeeId) {
      Alert.alert('ID requerido', 'Por favor ingresa tu ID de empleado.');
      return;
    }

    try {
      setIsLoading(true);
      const cleanId = employeeId.trim();
      const employeeRef = doc(db, 'employees', cleanId);
      const employeeSnap = await getDoc(employeeRef);

      if (!employeeSnap.exists()) {
        Alert.alert('Usuario no registrado', 'El codigo ingresado no existe en la base de empleados.');
        return;
      }

      const employeeData = employeeSnap.data() as {
        name?: string;
        email?: string;
        active?: boolean;
        lastAction?: 'check_in' | 'check_out';
      };
      if (employeeData.active === false) {
        Alert.alert('Usuario inactivo', 'Este empleado esta inactivo. Contacta al administrador.');
        return;
      }

      const actionType = employeeData.lastAction === 'check_in' ? 'check_out' : 'check_in';

      router.push({
        pathname: '/capture' as never,
        params: {
          employeeId: cleanId,
          actionType,
          employeeName: employeeData.name ?? '',
          employeeEmail: employeeData.email ?? '',
        },
      });
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'No se pudo validar el empleado. Intenta nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>TIMETRACKER PRO</Text>
      <Text style={[styles.title, { fontSize: titleSize }]}>BIENVENIDO</Text>
      <Text style={styles.subtitle}>Por favor ingresa tu ID de Empleado</Text>

      <View style={[styles.pinBox, { width: isTablet ? 380 : 280, height: isTablet ? 60 : 50 }]}>
        <Text style={[styles.pinText, { fontSize: isTablet ? 34 : 26 }]}>
          {employeeId}
        </Text>
      </View>
      <Text style={styles.pinLabel}>ID Empleado</Text>

      <View style={[styles.keypad, { width: keypadWidth }]}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((key) => (
          <Pressable key={key} style={[styles.key, { width: keyWidth, height: keyHeight }]} onPress={() => handleNumberPress(key)}>
            <Text style={[styles.keyText, { fontSize: isTablet ? 46 : 32 }]}>{key}</Text>
          </Pressable>
        ))}

        <View style={[styles.emptyCell, { width: keyWidth, height: keyHeight }]} />
        <Pressable style={[styles.key, { width: keyWidth, height: keyHeight }]} onPress={() => handleNumberPress('0')}>
          <Text style={[styles.keyText, { fontSize: isTablet ? 46 : 32 }]}>0</Text>
        </Pressable>
        <Pressable style={[styles.key, { width: keyWidth, height: keyHeight }]} onPress={handleBackspace}>
          <Text style={[styles.keyText, { fontSize: isTablet ? 42 : 30 }]}>⌫</Text>
        </Pressable>
      </View>

      <View style={[styles.secondaryActions, { width: keypadWidth }]}>
        <Pressable style={[styles.sideButton, { width: keyWidth, height: isTablet ? 92 : 78 }]} onPress={handleClear}>
          <Text style={styles.sideButtonText}>C</Text>
        </Pressable>
      </View>

      <Pressable
        style={[
          styles.submitButton,
          { width: keypadWidth, height: isTablet ? 74 : 58 },
          isLoading && styles.submitButtonDisabled,
        ]}
        onPress={() => void handleSubmit()}>
        {isLoading ? <ActivityIndicator color="#e7fff2" /> : <Text style={styles.submitText}>INGRESAR ✓</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: 'flex-start',
    paddingTop: 36,
    backgroundColor: '#08221c',
  },
  brand: {
    color: '#9bd7c1',
    textAlign: 'center',
    marginBottom: 14,
    letterSpacing: 1,
    fontSize: 14,
  },
  title: {
    color: '#ffffff',
    textAlign: 'center',
    fontWeight: '700',
  },
  subtitle: {
    color: '#d1ddd8',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 14,
    fontSize: 14,
  },
  pinBox: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 22,
    width: 250,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  pinText: {
    color: '#f1fffa',
    letterSpacing: 1,
    fontWeight: '700',
  },
  pinLabel: {
    color: '#a9c6bc',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 14,
    fontSize: 12,
  },
  keypad: {
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  key: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyText: {
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowRadius: 2,
    fontWeight: '500',
  },
  emptyCell: {
    width: 92,
    height: 54,
  },
  secondaryActions: {
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  sideButton: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sideButtonText: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '600',
  },
  submitButton: {
    alignSelf: 'center',
    marginTop: 18,
    borderRadius: 26,
    backgroundColor: '#0fa25b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitText: {
    color: '#e7fff2',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
});
