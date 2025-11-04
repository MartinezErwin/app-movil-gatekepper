import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { approvalService } from '../services/api';

const PendingApprovalsScreen = () => {
  const [pendingVisitors, setPendingVisitors] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPendingVisitors();
  }, []);

  const loadPendingVisitors = async () => {
    try {
      setLoading(true);
      const response = await approvalService.getPendingVisitors();
      if (response.success) {
        setPendingVisitors(response.visitors || []);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudieron cargar las aprobaciones pendientes');
      console.error('Error cargando aprobaciones:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPendingVisitors();
  };

  const handleApprove = async (visitorId) => {
    Alert.alert(
      'Aprobar Visitante',
      '¿Deseas aprobar el acceso de este visitante?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aprobar',
          style: 'default',
          onPress: async () => {
            try {
              await approvalService.approveVisitor(visitorId);
              Alert.alert('Éxito', 'Visitante aprobado correctamente');
              loadPendingVisitors();
            } catch (error) {
              Alert.alert('Error', 'No se pudo aprobar el visitante');
            }
          },
        },
      ]
    );
  };

  const handleReject = async (visitorId) => {
    Alert.alert(
      'Rechazar Visitante',
      '¿Deseas rechazar el acceso de este visitante?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Rechazar',
          style: 'destructive',
          onPress: async () => {
            try {
              await approvalService.rejectVisitor(visitorId, 'Rechazado desde la app móvil');
              Alert.alert('Éxito', 'Visitante rechazado correctamente');
              loadPendingVisitors();
            } catch (error) {
              Alert.alert('Error', 'No se pudo rechazar el visitante');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderVisitor = ({ item }) => (
    <View style={styles.visitorCard}>
      <View style={styles.visitorHeader}>
        <Text style={styles.visitorName}>{item.name}</Text>
        <View style={styles.timeBadge}>
          <Text style={styles.timeText}>
            ⏱️ {item.minutes_remaining || 0} min
          </Text>
        </View>
      </View>

      <View style={styles.visitorInfo}>
        <Text style={styles.infoText}>🆔 {item.id_document || 'N/A'}</Text>
        {item.vehicle_plate && (
          <Text style={styles.infoText}>🚗 {item.vehicle_plate}</Text>
        )}
        <Text style={styles.infoText}>
          🕐 Solicitado: {formatDate(item.requested_at)}
        </Text>
        <Text style={styles.infoText}>
          📍 Residente: {item.resident || 'N/A'}
        </Text>
        {item.is_expired && (
          <Text style={styles.expiredText}>⚠️ Expiró</Text>
        )}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.approveButton]}
          onPress={() => handleApprove(item.id)}
        >
          <Text style={styles.buttonText}>✅ Aprobar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.rejectButton]}
          onPress={() => handleReject(item.id)}
        >
          <Text style={styles.buttonText}>❌ Rechazar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Cargando aprobaciones...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={pendingVisitors}
        renderItem={renderVisitor}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No hay aprobaciones pendientes</Text>
          </View>
        }
        contentContainerStyle={
          pendingVisitors.length === 0 ? styles.emptyList : styles.list
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  list: {
    padding: 15,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  visitorCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  visitorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  visitorName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  timeBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  timeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  visitorInfo: {
    gap: 5,
    marginBottom: 15,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginTop: 3,
  },
  expiredText: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: 'bold',
    marginTop: 5,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#10B981',
  },
  rejectButton: {
    backgroundColor: '#EF4444',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default PendingApprovalsScreen;

