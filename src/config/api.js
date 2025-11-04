// Configuración de la API
// Nota: En producción (APK instalado), __DEV__ será false
// Para desarrollo con Expo Go, usar 'http://localhost:8000' o tu IP local
const API_CONFIG = {
  // URL base de la API en Railway
  BASE_URL: __DEV__ 
    ? 'http://localhost:8000' // Para desarrollo local con Expo Go
    : 'https://gatekepper.com', // Producción en Railway (APK instalado)
  
  // Endpoints de la API
  ENDPOINTS: {
    // Autenticación móvil
    LOGIN: '/api/mobile/login',
    REGISTER: '/api/mobile/register',
    LOGOUT: '/api/mobile/logout',
    USER: '/api/user',
    
    // Notificaciones
    NOTIFICATIONS: '/api/notifications',
    
    // Visitantes
    VISITORS: '/api/user/visitors',
    SCAN_QR: '/api/scan-qr',
    RECENT_SCANS: '/api/recent-visitor-scans',
    
    // QR Codes
    QR_CODES: '/api/user/qr-codes',
    QR_CREATE: '/api/qr-codes',
    QR_UPLOAD: '/api/qr/upload',
    QR_DEACTIVATE: '/api/qr-codes',
    QR_REACTIVATE: '/api/qr-codes',
    
    // Aprobaciones
    APPROVAL_PENDING: '/api/approval/pending',
    APPROVAL_APPROVE: '/api/approval/approve',
    APPROVAL_REJECT: '/api/approval/reject',
    
    // Quejas
    COMPLAINTS: '/api/complaints',
    
    // Push Notifications
    PUSH_SUBSCRIBE: '/api/push/subscribe',
  },
  
  // Timeout para requests
  TIMEOUT: 30000, // 30 segundos
  
  // Headers por defecto
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
};

export default API_CONFIG;

