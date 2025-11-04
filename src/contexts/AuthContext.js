import React, { createContext, useState, useEffect, useContext } from 'react';
import { authService } from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Función helper para normalizar valores booleanos del usuario
  const normalizeUser = (user) => {
    if (!user) return null;
    
    // Convertir valores a booleanos, manejando strings, números y booleanos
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
  };

  // Verificar si hay un usuario guardado al iniciar la app
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const storedUser = await authService.getStoredUser();
      const token = await authService.getStoredToken();

      if (storedUser && token) {
        // Verificar si el token aún es válido
        try {
          const currentUser = await authService.getCurrentUser();
          // Normalizar el usuario recibido del backend
          const normalizedUser = normalizeUser(currentUser);
          setUser(normalizedUser);
          setIsAuthenticated(true);
          // Actualizar AsyncStorage con el usuario normalizado
          await authService.updateStoredUser(normalizedUser);
        } catch (error) {
          // Token inválido, limpiar datos
          await authService.logout();
          setUser(null);
          setIsAuthenticated(false);
        }
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error verificando autenticación:', error);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      const response = await authService.login(email, password);
      const normalizedUser = normalizeUser(response.user);
      setUser(normalizedUser);
      setIsAuthenticated(true);
      // Actualizar AsyncStorage con el usuario normalizado
      await authService.updateStoredUser(normalizedUser);
      return response;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      const response = await authService.register(userData);
      const normalizedUser = normalizeUser(response.user);
      setUser(normalizedUser);
      setIsAuthenticated(true);
      // Actualizar AsyncStorage con el usuario normalizado
      await authService.updateStoredUser(normalizedUser);
      return response;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await authService.logout();
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

