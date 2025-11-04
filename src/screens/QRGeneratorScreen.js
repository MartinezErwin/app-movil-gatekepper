import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { qrCodeService } from '../services/api';
import QRCodeSVG from 'react-native-qrcode-svg';

const QRGeneratorScreen = () => {
  const [qrCodes, setQrCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    visitor_name: '',
    document_id: '',
    vehicle_plate: '',
    qr_type: 'single_use',
    max_uses: '1',
  });

  useEffect(() => {
    loadQRCodes();
  }, []);

  const loadQRCodes = async () => {
    try {
      setLoading(true);
      const data = await qrCodeService.getUserQRCodes();
      setQrCodes(data);
    } catch (error) {
      Alert.alert('Error', 'No se pudieron cargar los códigos QR');
      console.error('Error cargando QR codes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQR = async () => {
    if (!formData.visitor_name || !formData.document_id) {
      Alert.alert('Error', 'Por favor completa los campos obligatorios');
      return;
    }

    try {
      setCreating(true);
      const response = await qrCodeService.createQRCode({
        visitor_name: formData.visitor_name,
        document_id: formData.document_id,
        vehicle_plate: formData.vehicle_plate || null,
        qr_type: formData.qr_type,
        max_uses: parseInt(formData.max_uses),
        valid_until: formData.qr_type === 'time_limited' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null,
      });

      Alert.alert('Éxito', 'Código QR creado correctamente');
      setShowCreateModal(false);
      setFormData({
        visitor_name: '',
        document_id: '',
        vehicle_plate: '',
        qr_type: 'single_use',
        max_uses: '1',
      });
      loadQRCodes();
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear el código QR');
      console.error('Error creando QR:', error);
    } finally {
      setCreating(false);
    }
  };

  const handleToggleQR = async (qrId, isActive) => {
    try {
      if (isActive) {
        await qrCodeService.deactivateQRCode(qrId);
      } else {
        await qrCodeService.reactivateQRCode(qrId);
      }
      Alert.alert('Éxito', `QR ${isActive ? 'desactivado' : 'reactivado'} correctamente`);
      loadQRCodes();
    } catch (error) {
      Alert.alert('Error', `No se pudo ${isActive ? 'desactivar' : 'reactivar'} el QR`);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return '#10B981';
      case 'inactive':
        return '#EF4444';
      case 'expired':
        return '#F59E0B';
      case 'exhausted':
        return '#6B7280';
      default:
        return '#666';
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Cargando códigos QR...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => setShowCreateModal(true)}
        >
          <Text style={styles.createButtonText}>+ Crear Nuevo QR</Text>
        </TouchableOpacity>

        {qrCodes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No hay códigos QR creados</Text>
            <Text style={styles.emptySubtext}>
              Crea tu primer código QR para visitantes
            </Text>
          </View>
        ) : (
          qrCodes.map((qr) => (
            <View key={qr.id} style={styles.qrCard}>
              <View style={styles.qrHeader}>
                <Text style={styles.qrName}>{qr.visitor_name}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(qr.status) },
                  ]}
                >
                  <Text style={styles.statusText}>{qr.status}</Text>
                </View>
              </View>

              <View style={styles.qrInfo}>
                <Text style={styles.infoText}>🆔 {qr.document_id}</Text>
                {qr.vehicle_plate && (
                  <Text style={styles.infoText}>🚗 {qr.vehicle_plate}</Text>
                )}
                <Text style={styles.infoText}>
                  📊 {qr.current_uses}/{qr.max_uses} usos
                </Text>
                <Text style={styles.infoText}>
                  📱 ID: {qr.qr_id}
                </Text>
              </View>

              <View style={styles.qrCodeContainer}>
                <QRCodeSVG
                  value={qr.qr_id}
                  size={200}
                  backgroundColor="#fff"
                  color="#000"
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  qr.is_active
                    ? styles.deactivateButton
                    : styles.activateButton,
                ]}
                onPress={() => handleToggleQR(qr.id, qr.is_active)}
              >
                <Text style={styles.toggleButtonText}>
                  {qr.is_active ? 'Desactivar' : 'Reactivar'}
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal para crear QR */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Crear Nuevo Código QR</Text>

            <ScrollView>
              <TextInput
                style={styles.input}
                placeholder="Nombre del visitante *"
                value={formData.visitor_name}
                onChangeText={(value) =>
                  setFormData({ ...formData, visitor_name: value })
                }
              />

              <TextInput
                style={styles.input}
                placeholder="Documento de identidad *"
                value={formData.document_id}
                onChangeText={(value) =>
                  setFormData({ ...formData, document_id: value })
                }
              />

              <TextInput
                style={styles.input}
                placeholder="Placa del vehículo (opcional)"
                value={formData.vehicle_plate}
                onChangeText={(value) =>
                  setFormData({ ...formData, vehicle_plate: value })
                }
              />

              <TextInput
                style={styles.input}
                placeholder="Máximo de usos (1, 5, 10, etc.)"
                value={formData.max_uses}
                onChangeText={(value) =>
                  setFormData({ ...formData, max_uses: value })
                }
                keyboardType="numeric"
              />

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowCreateModal(false)}
                >
                  <Text style={styles.modalButtonText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, styles.createModalButton]}
                  onPress={handleCreateQR}
                  disabled={creating}
                >
                  {creating ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.modalButtonText}>Crear</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  scrollView: {
    flex: 1,
    padding: 15,
  },
  createButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    marginBottom: 20,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  qrCard: {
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
  qrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  qrName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  qrInfo: {
    marginBottom: 15,
    gap: 5,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginTop: 3,
  },
  qrCodeContainer: {
    alignItems: 'center',
    marginVertical: 15,
    padding: 15,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  toggleButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  activateButton: {
    backgroundColor: '#10B981',
  },
  deactivateButton: {
    backgroundColor: '#EF4444',
  },
  toggleButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#6B7280',
  },
  createModalButton: {
    backgroundColor: '#4F46E5',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default QRGeneratorScreen;

