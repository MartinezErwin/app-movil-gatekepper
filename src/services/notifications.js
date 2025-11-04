import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { notificationService } from './api';

// Configurar cómo se manejan las notificaciones cuando la app está en primer plano
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationManager {
  constructor() {
    this.expoPushToken = null;
    this.notificationListener = null;
    this.responseListener = null;
  }

  /**
   * Solicitar permisos para notificaciones
   */
  async requestPermissions() {
    if (!Device.isDevice) {
      console.warn('Debe usar un dispositivo físico para notificaciones push');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Permisos de notificaciones no concedidos');
      return false;
    }

    return true;
  }

  /**
   * Registrar el dispositivo para recibir notificaciones push
   */
  async registerForPushNotifications() {
    try {
      // Solicitar permisos primero
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return null;
      }

      // Configurar canal de notificaciones para Android
      if (Platform.OS === 'android') {
        try {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });
        } catch (error) {
          console.warn('Error configurando canal de notificaciones:', error);
        }
      }

      // Intentar obtener token de Expo Push Notifications
      // Nota: En Expo Go SDK 53+, esto fallará y es normal
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: 'a26a12b3-e4b4-4046-af2e-bbe8b84b070d', // Project ID de Expo
        });

        this.expoPushToken = tokenData.data;
        
        // Registrar token en el backend solo si se obtuvo exitosamente
        try {
          await notificationService.subscribeToPushNotifications(this.expoPushToken);
          console.log('Token registrado en el backend:', this.expoPushToken);
        } catch (error) {
          console.error('Error registrando token en backend:', error);
        }

        return this.expoPushToken;
      } catch (error) {
        // Si no se puede obtener el token (normal en Expo Go SDK 53+), no es un error crítico
        // Las notificaciones push remotas requieren un development build
        console.warn('Notificaciones push remotas no disponibles en Expo Go. Usa un development build para notificaciones push completas.');
        console.warn('Error obteniendo token:', error.message);
        return null;
      }
    } catch (error) {
      console.error('Error registrando notificaciones push:', error);
      return null;
    }
  }

  /**
   * Configurar listeners para notificaciones
   */
  setupNotificationListeners(onNotificationReceived, onNotificationTapped) {
    try {
      // Listener para cuando se recibe una notificación
      // addNotificationReceivedListener retorna una función de unsubscribe
      const unsubscribeReceived = Notifications.addNotificationReceivedListener(
        (notification) => {
          console.log('Notificación recibida:', notification);
          if (onNotificationReceived) {
            onNotificationReceived(notification);
          }
        }
      );
      this.notificationListener = unsubscribeReceived;

      // Listener para cuando el usuario toca una notificación
      // addNotificationResponseReceivedListener retorna una función de unsubscribe
      const unsubscribeResponse = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          console.log('Notificación tocada:', response);
          if (onNotificationTapped) {
            onNotificationTapped(response);
          }
        }
      );
      this.responseListener = unsubscribeResponse;
    } catch (error) {
      console.warn('Error configurando listeners de notificaciones:', error);
    }
  }

  /**
   * Enviar notificación local
   */
  async sendLocalNotification(title, body, data = {}) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: null, // Enviar inmediatamente
    });
  }

  /**
   * Limpiar listeners
   */
  cleanup() {
    try {
      // Los listeners son funciones de unsubscribe que se retornan al agregarlos
      if (this.notificationListener && typeof this.notificationListener === 'function') {
        this.notificationListener();
      }
      if (this.responseListener && typeof this.responseListener === 'function') {
        this.responseListener();
      }
    } catch (error) {
      console.warn('Error limpiando listeners de notificaciones:', error);
    }
  }

  /**
   * Obtener el token actual
   */
  getToken() {
    return this.expoPushToken;
  }
}

// Instancia singleton
const notificationManager = new NotificationManager();

export default notificationManager;

