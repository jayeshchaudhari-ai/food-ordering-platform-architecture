import React, { useState, useContext, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Image } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';

const ProfileScreen = ({ navigation }) => {
    const { rider, logout } = useContext(AuthContext);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState({
        totalDeliveries: 0,
        totalEarnings: 0,
        rating: 5.0,
        acceptanceRate: 100
    });

    const [formData, setFormData] = useState({
        name: rider?.name || '',
        phone: rider?.phone || '',
        email: rider?.email || '',
        vehicleNumber: rider?.vehicleNumber || '',
        licenseNumber: rider?.licenseNumber || ''
    });

    useEffect(() => {
        fetchRiderStats();
    }, []);

    const fetchRiderStats = async () => {
        try {
            const response = await api.get('/rider/earnings');
            if (response.data.success) {
                setStats({
                    totalDeliveries: response.data.earnings?.completedOrders || rider?.totalDeliveries || 0,
                    totalEarnings: response.data.earnings?.totalEarnings || rider?.totalEarnings || 0,
                    rating: response.data.earnings?.rating || rider?.rating || 5.0,
                    acceptanceRate: response.data.earnings?.acceptanceRate || rider?.acceptanceRate || 100
                });
            }
        } catch (error) {
            console.log('Error fetching stats:', error);
        }
    };

    const handleUpdate = async () => {
        try {
            setLoading(true);
            const response = await api.put('/rider/profile', formData);

            if (response.data.success) {
                Alert.alert('Success', 'Profile updated successfully!');
                setIsEditing(false);
            }
        } catch (error) {
            Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Logout', style: 'destructive', onPress: logout }
            ]
        );
    };

    return (
        <ScrollView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={{ width: 24 }} />
                <Text style={styles.headerTitle}>My Profile</Text>
                <TouchableOpacity onPress={() => setIsEditing(!isEditing)} style={styles.editButton}>
                    <Ionicons name={isEditing ? "close" : "create-outline"} size={24} color="#007AFF" />
                </TouchableOpacity>
            </View>

            {/* Profile Picture */}
            <View style={styles.profileSection}>
                <View style={styles.avatarContainer}>
                    <View style={styles.avatar}>
                        <Ionicons name="person" size={60} color="#007AFF" />
                    </View>
                    <TouchableOpacity style={styles.cameraButton}>
                        <Ionicons name="camera" size={20} color="white" />
                    </TouchableOpacity>
                </View>
                <Text style={styles.profileName}>{rider?.name || 'Rider'}</Text>
                <Text style={styles.profileEmail}>{rider?.email || 'rider@example.com'}</Text>
            </View>

            {/* Stats Cards */}
            <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                    <Ionicons name="bicycle-outline" size={32} color="#007AFF" />
                    <Text style={styles.statValue}>{stats.totalDeliveries}</Text>
                    <Text style={styles.statLabel}>Deliveries</Text>
                </View>

                <View style={styles.statCard}>
                    <Ionicons name="star" size={32} color="#ffc107" />
                    <Text style={styles.statValue}>{stats.rating}</Text>
                    <Text style={styles.statLabel}>Rating</Text>
                </View>

                <View style={styles.statCard}>
                    <Ionicons name="cash-outline" size={32} color="#28a745" />
                    <Text style={styles.statValue}>₹{stats.totalEarnings}</Text>
                    <Text style={styles.statLabel}>Earnings</Text>
                </View>
            </View>

            {/* Quick Menu */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Ionicons name="grid-outline" size={24} color="#673ab7" />
                    <Text style={styles.sectionTitle}>Menu</Text>
                </View>

                <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Support')}>
                    <View style={[styles.menuIcon, { backgroundColor: '#fff3e0' }]}>
                        <Ionicons name="headset-outline" size={20} color="#ff9800" />
                    </View>
                    <Text style={styles.menuText}>Help & Support</Text>
                    <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>
            </View>

            {/* Personal Information */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Ionicons name="person-outline" size={24} color="#007AFF" />
                    <Text style={styles.sectionTitle}>Personal Information</Text>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Full Name</Text>
                    <View style={styles.inputContainer}>
                        <Ionicons name="person-outline" size={20} color="#666" />
                        <TextInput
                            style={styles.input}
                            value={formData.name}
                            onChangeText={(text) => setFormData({ ...formData, name: text })}
                            editable={isEditing}
                            placeholder="Enter your name"
                        />
                    </View>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Phone Number</Text>
                    <View style={styles.inputContainer}>
                        <Ionicons name="call-outline" size={20} color="#666" />
                        <TextInput
                            style={styles.input}
                            value={formData.phone}
                            onChangeText={(text) => setFormData({ ...formData, phone: text })}
                            editable={isEditing}
                            placeholder="Enter phone number"
                            keyboardType="phone-pad"
                        />
                    </View>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Email Address</Text>
                    <View style={styles.inputContainer}>
                        <Ionicons name="mail-outline" size={20} color="#666" />
                        <TextInput
                            style={styles.input}
                            value={formData.email}
                            onChangeText={(text) => setFormData({ ...formData, email: text })}
                            editable={isEditing}
                            placeholder="Enter email address"
                            keyboardType="email-address"
                        />
                    </View>
                </View>
            </View>

            {/* Vehicle Information */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Ionicons name="bicycle" size={24} color="#ff9800" />
                    <Text style={styles.sectionTitle}>Vehicle Information</Text>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Vehicle Number</Text>
                    <View style={styles.inputContainer}>
                        <Ionicons name="car-outline" size={20} color="#666" />
                        <TextInput
                            style={styles.input}
                            value={formData.vehicleNumber}
                            onChangeText={(text) => setFormData({ ...formData, vehicleNumber: text })}
                            editable={isEditing}
                            placeholder="Enter vehicle number"
                            autoCapitalize="characters"
                        />
                    </View>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>License Number</Text>
                    <View style={styles.inputContainer}>
                        <Ionicons name="card-outline" size={20} color="#666" />
                        <TextInput
                            style={styles.input}
                            value={formData.licenseNumber}
                            onChangeText={(text) => setFormData({ ...formData, licenseNumber: text })}
                            editable={isEditing}
                            placeholder="Enter license number"
                            autoCapitalize="characters"
                        />
                    </View>
                </View>
            </View>

            {/* Performance Stats */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Ionicons name="stats-chart-outline" size={24} color="#28a745" />
                    <Text style={styles.sectionTitle}>Performance</Text>
                </View>

                <View style={styles.performanceCard}>
                    <View style={styles.performanceRow}>
                        <Text style={styles.performanceLabel}>Acceptance Rate</Text>
                        <Text style={styles.performanceValue}>{stats.acceptanceRate}%</Text>
                    </View>
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${stats.acceptanceRate}%` }]} />
                    </View>
                </View>

                <View style={styles.performanceCard}>
                    <View style={styles.performanceRow}>
                        <Text style={styles.performanceLabel}>Customer Rating</Text>
                        <View style={styles.ratingContainer}>
                            <Ionicons name="star" size={16} color="#ffc107" />
                            <Text style={styles.performanceValue}>{stats.rating}/5.0</Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Action Buttons */}
            {isEditing && (
                <TouchableOpacity
                    style={styles.updateButton}
                    onPress={handleUpdate}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <>
                            <Ionicons name="checkmark-circle-outline" size={24} color="white" />
                            <Text style={styles.updateButtonText}>Update Profile</Text>
                        </>
                    )}
                </TouchableOpacity>
            )}

            {/* Logout Button */}
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={24} color="#dc3545" />
                <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
                <Text style={styles.footerText}>Version 1.0.0</Text>
                <Text style={styles.footerText}>© 2025 New Regal Palace</Text>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 50,
        backgroundColor: 'white',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    editButton: {
        padding: 8,
    },
    profileSection: {
        alignItems: 'center',
        paddingVertical: 30,
        backgroundColor: 'white',
        marginBottom: 15,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 15,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#e3f2fd',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: '#007AFF',
    },
    cameraButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: 'white',
    },
    profileName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 5,
    },
    profileEmail: {
        fontSize: 14,
        color: '#666',
    },
    statsContainer: {
        flexDirection: 'row',
        padding: 15,
        gap: 10,
    },
    statCard: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 10,
        marginBottom: 5,
    },
    statLabel: {
        fontSize: 12,
        color: '#666',
    },
    section: {
        backgroundColor: 'white',
        marginHorizontal: 15,
        marginBottom: 15,
        borderRadius: 15,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        gap: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
        marginBottom: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        paddingHorizontal: 15,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    input: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 10,
        fontSize: 16,
        color: '#333',
    },
    performanceCard: {
        marginBottom: 15,
    },
    performanceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    performanceLabel: {
        fontSize: 15,
        color: '#666',
        fontWeight: '500',
    },
    performanceValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    progressBar: {
        height: 8,
        backgroundColor: '#e0e0e0',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#28a745',
        borderRadius: 4,
    },
    updateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#007AFF',
        marginHorizontal: 15,
        marginBottom: 15,
        padding: 16,
        borderRadius: 12,
        gap: 10,
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 6,
    },
    updateButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'white',
        marginHorizontal: 15,
        marginBottom: 15,
        padding: 16,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#dc3545',
        gap: 10,
    },
    logoutButtonText: {
        color: '#dc3545',
        fontSize: 16,
        fontWeight: 'bold',
    },
    footer: {
        alignItems: 'center',
        paddingVertical: 20,
        paddingBottom: 40,
    },
    footerText: {
        fontSize: 12,
        color: '#999',
        marginBottom: 5,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    menuIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    menuText: {
        flex: 1,
        fontSize: 16,
        color: '#333',
        fontWeight: '500',
    },
});

export default ProfileScreen;
