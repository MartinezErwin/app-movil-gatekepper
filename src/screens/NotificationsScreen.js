import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { notificationService } from "../services/api";

const NotificationsScreen = ({ navigation }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading notifications:", error);
      Alert.alert("Error", "No se pudieron cargar las notificaciones");
      setNotifications([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      const day = date.getDate();
      const month = date.getMonth() + 1;
      const hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, "0");
      return `${day}/${month}, ${hours}:${minutes}`;
    } catch (e) {
      return dateString;
    }
  };

  const isExpired = (notification) => {
    if (notification.expired) return true;
    if (notification.expires_at) {
      return new Date(notification.expires_at) < new Date();
    }
    // Si es una solicitud de aprobación y tiene más de 7 minutos, considerar expirada
    if (notification.status === "pending" && notification.created_at) {
      const created = new Date(notification.created_at);
      const now = new Date();
      const diffMinutes = (now - created) / (1000 * 60);
      return diffMinutes > 7;
    }
    return false;
  };

  const renderNotificationCard = (notification, index) => {
    const expired = isExpired(notification);
    const isVisitNotification =
      notification.type?.includes("NewVisitor") ||
      notification.message?.includes("va a tu domicilio");

    // Si es una notificación de visita simple (tipo "Mis visitas")
    if (isVisitNotification && !notification.visitor_name) {
      return (
        <View
          key={notification.id || index}
          style={styles.visitNotificationItem}
        >
          <Ionicons
            name="notifications-outline"
            size={24}
            color="#9CA3AF"
            style={styles.visitIcon}
          />
          <View style={styles.visitContent}>
            <Text style={styles.visitMessage}>
              {notification.message || "Nueva visita"}
            </Text>
            <Text style={styles.visitDate}>
              {formatDate(notification.created_at)}
            </Text>
          </View>
        </View>
      );
    }

    // Card principal de solicitud de visita
    return (
      <View key={notification.id || index} style={styles.notificationCard}>
        {/* Header del card */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Ionicons name="person-outline" size={20} color="#6B7280" />
            <Text style={styles.cardTitle}>
              {notification.title || "Nueva solicitud de visita"}
            </Text>
          </View>
          {expired && (
            <View style={styles.expiredBadge}>
              <Text style={styles.expiredBadgeText}>Expirado</Text>
            </View>
          )}
        </View>

        {/* Detalles del visitante */}
        <View style={styles.detailsContainer}>
          {notification.visitor_name && (
            <View style={styles.detailRow}>
              <Ionicons
                name="person-outline"
                size={18}
                color="#6B7280"
                style={styles.detailIcon}
              />
              <Text style={styles.detailLabel}>Visitante:</Text>
              <Text style={styles.detailValue}>
                {notification.visitor_name}
              </Text>
            </View>
          )}

          {notification.document_type && (
            <View style={styles.detailRow}>
              <Ionicons
                name="card-outline"
                size={18}
                color="#6B7280"
                style={styles.detailIcon}
              />
              <Text style={styles.detailLabel}>Documento:</Text>
              <Text style={styles.detailValue}>
                {notification.document_type}
              </Text>
            </View>
          )}

          {notification.vehicle && (
            <View style={styles.detailRow}>
              <Ionicons
                name="car-outline"
                size={18}
                color="#6B7280"
                style={styles.detailIcon}
              />
              <Text style={styles.detailLabel}>Vehículo:</Text>
              <Text style={styles.detailValue}>{notification.vehicle}</Text>
            </View>
          )}

          {notification.status === "pending" && (
            <View style={styles.detailRow}>
              <Ionicons
                name="time-outline"
                size={18}
                color="#6B7280"
                style={styles.detailIcon}
              />
              <Text style={styles.detailLabel}>Solicitud:</Text>
              <Text style={styles.detailValue}>-</Text>
            </View>
          )}
        </View>

        {/* Box de advertencia si está expirada */}
        {expired && (
          <View style={styles.expiredWarningBox}>
            <Ionicons
              name="time-outline"
              size={18}
              color="#F97316"
              style={styles.warningIcon}
            />
            <View style={styles.warningContent}>
              <Text style={styles.warningTitle}>Solicitud Expirada</Text>
              <Text style={styles.warningMessage}>
                Esta solicitud expiró automáticamente después de 7 minutos.
              </Text>
            </View>
          </View>
        )}

        {/* Fecha de recepción */}
        <Text style={styles.receivedDate}>
          Recibida: {formatDate(notification.created_at)}
        </Text>
      </View>
    );
  };

  // Separar notificaciones en dos grupos
  const mainNotifications = notifications.filter(
    (n) =>
      n.visitor_name &&
      (n.type?.includes("Visitor") || n.type?.includes("Approval"))
  );
  const visitNotifications = notifications.filter(
    (n) =>
      n.message?.includes("va a tu domicilio") ||
      (n.type?.includes("NewVisitor") && !n.visitor_name)
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Cargando notificaciones...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="notifications-outline" size={24} color="#1F2937" />
          <Text style={styles.headerTitle}>Notificaciones</Text>
        </View>
        {navigation?.canGoBack() && (
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color="#1F2937" />
          </TouchableOpacity>
        )}
      </View>

      {/* Contenido */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Notificaciones principales */}
        {mainNotifications.map((notification, index) =>
          renderNotificationCard(notification, index)
        )}

        {/* Separador y sección "Mis visitas" */}
        {visitNotifications.length > 0 && (
          <>
            <View style={styles.separator} />
            <Text style={styles.sectionTitle}>Mis visitas</Text>
            {visitNotifications.map((notification, index) =>
              renderNotificationCard(notification, index)
            )}
          </>
        )}

        {/* Mensaje si no hay notificaciones */}
        {notifications.length === 0 && !loading && (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="notifications-off-outline"
              size={64}
              color="#9CA3AF"
            />
            <Text style={styles.emptyText}>No tienes notificaciones</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6B7280",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    backgroundColor: "#fff",
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
    marginLeft: 12,
  },
  closeButton: {
    padding: 8,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 30,
  },
  notificationCard: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginLeft: 8,
    flex: 1,
  },
  expiredBadge: {
    backgroundColor: "#F97316",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    justifyContent: "center",
  },
  expiredBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  detailsContainer: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    flexWrap: "wrap",
  },
  detailIcon: {
    marginRight: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginRight: 8,
    minWidth: 80,
  },
  detailValue: {
    fontSize: 14,
    color: "#1F2937",
    fontWeight: "500",
    flex: 1,
    flexShrink: 1,
  },
  expiredWarningBox: {
    backgroundColor: "#FEF3C7",
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  warningIcon: {
    marginRight: 8,
    marginTop: 2,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#F97316",
    marginBottom: 4,
  },
  warningMessage: {
    fontSize: 12,
    color: "#F97316",
    lineHeight: 18,
  },
  receivedDate: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 8,
  },
  separator: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2563EB",
    textAlign: "center",
    marginBottom: 16,
  },
  visitNotificationItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  visitIcon: {
    marginRight: 12,
  },
  visitContent: {
    flex: 1,
  },
  visitMessage: {
    fontSize: 14,
    color: "#1F2937",
    marginBottom: 4,
    lineHeight: 20,
  },
  visitDate: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
    minHeight: 300,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 16,
    textAlign: "center",
  },
});

export default NotificationsScreen;
