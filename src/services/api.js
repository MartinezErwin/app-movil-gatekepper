import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_CONFIG from '../config/api';

// Crear instancia de axios para API con autenticación
const api = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: API_CONFIG.DEFAULT_HEADERS,
});

// Axios para requests sin autenticación (login, register)
const publicApi = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: API_CONFIG.DEFAULT_HEADERS,
});

// Interceptor para agregar token a las requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error obteniendo token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar respuestas y errores
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    // Log detallado del error para debugging
    console.error('API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    });
    
    // Si el token expiró o es inválido (401)
    if (error.response?.status === 401) {
      // Limpiar token y redirigir al login
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('user_data');
      
      // Emitir evento de logout (se puede usar con EventEmitter o Context)
      // Por ahora solo retornamos el error
    }
    
    return Promise.reject(error);
  }
);

// Servicios de autenticación
export const authService = {
  async login(email, password) {
    try {
      // Usar el endpoint móvil que devuelve token Sanctum directamente
      const response = await publicApi.post(API_CONFIG.ENDPOINTS.LOGIN, {
        email,
        password,
      });
      
      if (response.data.success && response.data.token) {
        await AsyncStorage.setItem('auth_token', response.data.token);
        await AsyncStorage.setItem('user_data', JSON.stringify(response.data.user));
        return response.data;
      }
      
      throw new Error(response.data.message || 'Error en el login');
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error al iniciar sesión';
      throw new Error(errorMessage);
    }
  },
  
  async register(userData) {
    try {
      const response = await publicApi.post(API_CONFIG.ENDPOINTS.REGISTER, userData);
      
      if (response.data.success && response.data.token) {
        await AsyncStorage.setItem('auth_token', response.data.token);
        await AsyncStorage.setItem('user_data', JSON.stringify(response.data.user));
        return response.data;
      }
      
      throw new Error(response.data.message || 'Error en el registro');
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error al registrarse';
      if (error.response?.data?.errors) {
        // Si hay errores de validación, devolverlos
        throw new Error(JSON.stringify(error.response.data.errors));
      }
      throw new Error(errorMessage);
    }
  },
  
  async logout() {
    try {
      await api.post(API_CONFIG.ENDPOINTS.LOGOUT);
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('user_data');
    }
  },
  
  async getCurrentUser() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.USER);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  async getStoredToken() {
    return await AsyncStorage.getItem('auth_token');
  },
  
  async getStoredUser() {
    const userData = await AsyncStorage.getItem('user_data');
    if (!userData) return null;
    
    const user = JSON.parse(userData);
    
    // Normalizar valores booleanos que podrían venir como strings
    if (user) {
      const normalizeBoolean = (value) => {
        if (value === true || value === 1 || value === '1' || value === 'true') return true;
        if (value === false || value === 0 || value === '0' || value === 'false') return false;
        return Boolean(value);
      };
      
      return {
        ...user,
        whatsapp_notifications: normalizeBoolean(user.whatsapp_notifications),
        email_notifications: normalizeBoolean(user.email_notifications),
      };
    }
    
    return user;
  },
  
  async updateStoredUser(user) {
    await AsyncStorage.setItem('user_data', JSON.stringify(user));
  },
};

// Servicios de visitantes
export const visitorService = {
  async getUserVisitors(params = {}) {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.VISITORS, { params });
      console.log('Visitors response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching visitors:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw error.response?.data || error.message;
    }
  },
  
  async registerFromQR(qrData) {
    try {
      const response = await api.post(API_CONFIG.ENDPOINTS.SCAN_QR, qrData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  async getRecentScans() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.RECENT_SCANS);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

// Servicios de QR Codes
export const qrCodeService = {
  async getUserQRCodes() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.QR_CODES);
      console.log('QR Codes response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching QR codes:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw error.response?.data || error.message;
    }
  },
  
  async createQRCode(qrData) {
    try {
      const response = await api.post(API_CONFIG.ENDPOINTS.QR_CREATE, qrData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  async deactivateQRCode(qrId) {
    try {
      const response = await api.patch(`${API_CONFIG.ENDPOINTS.QR_DEACTIVATE}/${qrId}/deactivate`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  async reactivateQRCode(qrId) {
    try {
      const response = await api.patch(`${API_CONFIG.ENDPOINTS.QR_REACTIVATE}/${qrId}/reactivate`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

// Servicios de aprobaciones
export const approvalService = {
  async getPendingVisitors() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.APPROVAL_PENDING);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  async approveVisitor(visitorId, notes = null) {
    try {
      const response = await api.post(API_CONFIG.ENDPOINTS.APPROVAL_APPROVE, {
        visitor_id: visitorId,
        notes,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  async rejectVisitor(visitorId, reason = null) {
    try {
      const response = await api.post(API_CONFIG.ENDPOINTS.APPROVAL_REJECT, {
        visitor_id: visitorId,
        reason,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

// Servicios de notificaciones
export const notificationService = {
  async getNotifications() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.NOTIFICATIONS);
      console.log('Notifications response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching notifications:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw error.response?.data || error.message;
    }
  },
  
  async subscribeToPushNotifications(pushToken) {
    try {
      const response = await api.post(API_CONFIG.ENDPOINTS.PUSH_SUBSCRIBE, {
        endpoint: pushToken,
        keys: {
          p256dh: '', // Se generará en el backend si es necesario
          auth: '', // Se generará en el backend si es necesario
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

// Servicios de quejas
export const complaintService = {
  async createComplaint(message) {
    try {
      const response = await api.post(API_CONFIG.ENDPOINTS.COMPLAINTS, {
        message,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  async getComplaints() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.COMPLAINTS);
      console.log('Complaints response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching complaints:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw error.response?.data || error.message;
    }
  },
};

export default api;
