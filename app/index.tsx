import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

export default function TandaScreen() {
  const [employeeId, setEmployeeId] = useState('');
  const router = useRouter();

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

  const handleSubmit = () => {
    if (!employeeId) {
      Alert.alert('ID requerido', 'Por favor ingresa tu ID de empleado.');
      return;
    }

    router.push({
      pathname: '/capture',
      params: { employeeId },
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>TIMETRACKER PRO</Text>
      <Text style={styles.title}>BIENVENIDO</Text>
      <Text style={styles.subtitle}>Por favor ingresa tu ID de Empleado</Text>

      <View style={styles.pinBox}>
        <Text style={styles.pinText}>{employeeId ? '•'.repeat(employeeId.length) : '••••••••'}</Text>
      </View>
      <Text style={styles.pinLabel}>ID Empleado</Text>

      <View style={styles.keypad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((key) => (
          <Pressable key={key} style={styles.key} onPress={() => handleNumberPress(key)}>
            <Text style={styles.keyText}>{key}</Text>
          </Pressable>
        ))}

        <View style={styles.emptyCell} />
        <Pressable style={styles.key} onPress={() => handleNumberPress('0')}>
          <Text style={styles.keyText}>0</Text>
        </Pressable>
        <Pressable style={styles.key} onPress={handleBackspace}>
          <Text style={styles.keyText}>⌫</Text>
        </Pressable>
      </View>

      <View style={styles.secondaryActions}>
        <Pressable style={styles.sideButton} onPress={handleClear}>
          <Text style={styles.sideButtonText}>C</Text>
        </Pressable>
      </View>

      <Pressable style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitText}>INGRESAR ✓</Text>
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
    fontSize: 40,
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
    fontSize: 22,
    letterSpacing: 4,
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
    width: 300,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  key: {
    width: 92,
    height: 54,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyText: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '500',
  },
  emptyCell: {
    width: 92,
    height: 54,
  },
  secondaryActions: {
    alignSelf: 'center',
    width: 300,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  sideButton: {
    width: 92,
    height: 72,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sideButtonText: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '600',
  },
  submitButton: {
    alignSelf: 'center',
    marginTop: 18,
    width: 300,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0fa25b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitText: {
    color: '#e7fff2',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
});
