import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/contexts/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import notificationManager from './src/services/notifications';

export default function App() {
  useEffect(() => {
    // Registrar para notificaciones push al iniciar la app
    const setupNotifications = async () => {
      try {
        const token = await notificationManager.registerForPushNotifications();
        if (token) {
          console.log('Token de notificaciones push:', token);
        }
      } catch (error) {
        console.error('Error configurando notificaciones:', error);
      }
    };

    setupNotifications();

    // Configurar listeners de notificaciones
    notificationManager.setupNotificationListeners(
      (notification) => {
        console.log('Notificación recibida:', notification);
        // Aquí puedes manejar la notificación recibida
      },
      (response) => {
        console.log('Notificación tocada:', response);
        // Aquí puedes navegar a una pantalla específica cuando el usuario toca la notificación
      }
    );

    // Limpiar listeners al desmontar
    return () => {
      notificationManager.cleanup();
    };
  }, []);

  return (
    <AuthProvider>
      <StatusBar style="auto" />
      <AppNavigator />
    </AuthProvider>
  );
}
