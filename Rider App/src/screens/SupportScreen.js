import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const SupportScreen = () => {
    const handleCallSupport = () => {
        Linking.openURL('tel:+919876543210');
    };

    const handleEmailSupport = () => {
        Linking.openURL('mailto:support@regalpalace.com');
    };

    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <Ionicons name="headset-outline" size={80} color="#007AFF" />
                <Text style={styles.title}>Rider Support</Text>
                <Text style={styles.subtitle}>
                    Need help with an order or have questions? We're here to assist you.
                </Text>

                <View style={styles.contactOptions}>
                    <TouchableOpacity style={styles.optionCard} onPress={handleCallSupport}>
                        <View style={[styles.iconBox, { backgroundColor: '#e3f2fd' }]}>
                            <Ionicons name="call" size={24} color="#007AFF" />
                        </View>
                        <View style={styles.optionInfo}>
                            <Text style={styles.optionTitle}>Call Support</Text>
                            <Text style={styles.optionDesc}>Speak with an agent</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#ccc" />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.optionCard} onPress={handleEmailSupport}>
                        <View style={[styles.iconBox, { backgroundColor: '#e8f5e9' }]}>
                            <Ionicons name="mail" size={24} color="#28a745" />
                        </View>
                        <View style={styles.optionInfo}>
                            <Text style={styles.optionTitle}>Email Us</Text>
                            <Text style={styles.optionDesc}>Get help via email</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#ccc" />
                    </TouchableOpacity>
                </View>

                <View style={styles.faqSection}>
                    <Text style={styles.faqTitle}>Help Center Coming Soon</Text>
                    <Text style={styles.faqText}>
                        We are building a comprehensive help center with FAQs and guides to help you earn more.
                    </Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fa' },
    content: { padding: 20, alignItems: 'center', paddingTop: 40 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 20 },
    subtitle: { fontSize: 16, color: '#666', textAlign: 'center', marginTop: 10, marginBottom: 40 },
    contactOptions: { width: '100%', gap: 15 },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        padding: 15,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    optionInfo: { flex: 1 },
    optionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    optionDesc: { fontSize: 13, color: '#666' },
    faqSection: {
        marginTop: 40,
        padding: 20,
        backgroundColor: '#fff3e0',
        borderRadius: 12,
        width: '100%',
        alignItems: 'center',
    },
    faqTitle: { fontSize: 16, fontWeight: 'bold', color: '#f57c00', marginBottom: 8 },
    faqText: { fontSize: 14, color: '#e65100', textAlign: 'center', lineHeight: 20 },
});

export default SupportScreen;
