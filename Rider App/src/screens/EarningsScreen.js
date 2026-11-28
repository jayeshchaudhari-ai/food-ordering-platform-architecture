import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';

const EarningsScreen = () => {
    const [earnings, setEarnings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchEarnings = async () => {
        try {
            const response = await api.get('/rider/earnings');
            if (response.data.success) {
                setEarnings(response.data.earnings);
            }
        } catch (error) {
            console.log('Error fetching earnings:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchEarnings();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchEarnings();
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#007AFF" />
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            <View style={styles.headerCard}>
                <Text style={styles.headerTitle}>Total Earnings</Text>
                <Text style={styles.totalAmount}>₹{earnings?.totalEarnings || 0}</Text>
                <Text style={styles.subtext}>Lifetime Earnings</Text>
            </View>

            <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                    <View style={[styles.iconContainer, { backgroundColor: '#e3f2fd' }]}>
                        <Ionicons name="bicycle" size={24} color="#007AFF" />
                    </View>
                    <Text style={styles.statValue}>{earnings?.totalDeliveries || 0}</Text>
                    <Text style={styles.statLabel}>Deliveries</Text>
                </View>

                <View style={styles.statCard}>
                    <View style={[styles.iconContainer, { backgroundColor: '#e8f5e9' }]}>
                        <Ionicons name="cash" size={24} color="#28a745" />
                    </View>
                    <Text style={styles.statValue}>₹{earnings?.todayEarnings || 0}</Text>
                    <Text style={styles.statLabel}>Today</Text>
                </View>

                <View style={styles.statCard}>
                    <View style={[styles.iconContainer, { backgroundColor: '#fff3e0' }]}>
                        <Ionicons name="star" size={24} color="#ff9800" />
                    </View>
                    <Text style={styles.statValue}>{earnings?.rating || 'N/A'}</Text>
                    <Text style={styles.statLabel}>Rating</Text>
                </View>

                <View style={styles.statCard}>
                    <View style={[styles.iconContainer, { backgroundColor: '#f3e5f5' }]}>
                        <Ionicons name="checkmark-done" size={24} color="#9c27b0" />
                    </View>
                    <Text style={styles.statValue}>{earnings?.acceptanceRate || '100'}%</Text>
                    <Text style={styles.statLabel}>Acceptance</Text>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Payouts</Text>
                <View style={styles.comingSoonCard}>
                    <Ionicons name="receipt-outline" size={40} color="#999" />
                    <Text style={styles.comingSoonText}>Payout History Coming Soon</Text>
                    <Text style={styles.comingSoonSubtext}>Detailed payout breakdowns will be available here.</Text>
                </View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fa' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    headerCard: {
        backgroundColor: '#007AFF',
        padding: 30,
        alignItems: 'center',
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        marginBottom: 20,
    },
    headerTitle: { color: 'rgba(255,255,255,0.8)', fontSize: 16, marginBottom: 5, marginTop: 15 },
    totalAmount: { color: 'white', fontSize: 40, fontWeight: 'bold' },
    subtext: { color: 'rgba(255,255,255,0.6)', fontSize: 14, marginTop: 5 },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 10,
        justifyContent: 'space-between',
    },
    statCard: {
        width: '48%',
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 15,
        marginBottom: 15,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    statValue: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    statLabel: { fontSize: 14, color: '#666', marginTop: 2 },
    section: { padding: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
    comingSoonCard: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 30,
        alignItems: 'center',
        borderStyle: 'dashed',
        borderWidth: 2,
        borderColor: '#e0e0e0',
    },
    comingSoonText: { fontSize: 16, fontWeight: '600', color: '#666', marginTop: 10 },
    comingSoonSubtext: { fontSize: 13, color: '#999', textAlign: 'center', marginTop: 5 },
});

export default EarningsScreen;
