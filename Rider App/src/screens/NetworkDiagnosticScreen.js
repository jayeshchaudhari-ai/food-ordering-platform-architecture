import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_URL } from '../services/api';
import api from '../services/api';

const NetworkDiagnosticScreen = ({ navigation }) => {
    const [diagnostics, setDiagnostics] = useState(null);
    const [loading, setLoading] = useState(false);

    const runDiagnostics = async () => {
        setLoading(true);
        const results = {
            apiUrl: API_URL,
            socketUrl: API_URL.replace('/api', ''),
            timestamp: new Date().toISOString(),
            tests: []
        };

        // Test 1: Basic HTTP connectivity
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const response = await fetch(API_URL, {
                signal: controller.signal,
                method: 'GET'
            });

            clearTimeout(timeoutId);

            results.tests.push({
                name: 'API Server Reachability',
                status: 'PASS',
                icon: 'checkmark-circle',
                color: '#28a745',
                details: `HTTP Status: ${response.status}\nResponse time: < 5s`
            });
        } catch (error) {
            results.tests.push({
                name: 'API Server Reachability',
                status: 'FAIL',
                icon: 'close-circle',
                color: '#dc3545',
                details: `Error: ${error.message}\n${error.name === 'AbortError' ? 'Timeout - Server not responding' : 'Connection failed'}`
            });
        }

        // Test 2: API endpoint test
        try {
            const response = await api.get('/rider/profile');
            results.tests.push({
                name: 'API Authentication',
                status: response.status === 200 ? 'PASS' : 'WARN',
                icon: response.status === 200 ? 'checkmark-circle' : 'warning',
                color: response.status === 200 ? '#28a745' : '#ffc107',
                details: `Status: ${response.status}\n${response.status === 401 ? 'Not logged in (expected)' : 'API responding'}`
            });
        } catch (error) {
            if (error.response?.status === 401) {
                results.tests.push({
                    name: 'API Authentication',
                    status: 'WARN',
                    icon: 'warning',
                    color: '#ffc107',
                    details: 'Not logged in (expected)\nAPI is responding correctly'
                });
            } else {
                results.tests.push({
                    name: 'API Authentication',
                    status: 'FAIL',
                    icon: 'close-circle',
                    color: '#dc3545',
                    details: `Error: ${error.message}`
                });
            }
        }

        // Test 3: Socket server
        try {
            const socketUrl = API_URL.replace('/api', '');
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const response = await fetch(socketUrl, {
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            results.tests.push({
                name: 'Socket.IO Server',
                status: 'PASS',
                icon: 'checkmark-circle',
                color: '#28a745',
                details: `Socket server accessible\nURL: ${socketUrl}`
            });
        } catch (error) {
            results.tests.push({
                name: 'Socket.IO Server',
                status: 'FAIL',
                icon: 'close-circle',
                color: '#dc3545',
                details: `Error: ${error.message}`
            });
        }

        // Test 4: Network info
        results.tests.push({
            name: 'Configuration',
            status: 'INFO',
            icon: 'information-circle',
            color: '#007AFF',
            details: `API URL: ${API_URL}\nSocket URL: ${API_URL.replace('/api', '')}\nTimestamp: ${new Date().toLocaleString()}`
        });

        setDiagnostics(results);
        setLoading(false);
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'PASS': return 'checkmark-circle';
            case 'FAIL': return 'close-circle';
            case 'WARN': return 'warning';
            case 'INFO': return 'information-circle';
            default: return 'help-circle';
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'PASS': return '#28a745';
            case 'FAIL': return '#dc3545';
            case 'WARN': return '#ffc107';
            case 'INFO': return '#007AFF';
            default: return '#666';
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Ionicons name="pulse" size={48} color="#007AFF" />
                <Text style={styles.title}>Network Diagnostics</Text>
                <Text style={styles.subtitle}>Test backend connectivity</Text>
            </View>

            <TouchableOpacity
                style={[styles.runButton, loading && styles.runButtonDisabled]}
                onPress={runDiagnostics}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <>
                        <Ionicons name="play-circle" size={24} color="white" />
                        <Text style={styles.runButtonText}>Run Diagnostics</Text>
                    </>
                )}
            </TouchableOpacity>

            {diagnostics && (
                <View style={styles.resultsContainer}>
                    <View style={styles.configCard}>
                        <Text style={styles.configLabel}>API URL:</Text>
                        <Text style={styles.configValue}>{diagnostics.apiUrl}</Text>
                        <Text style={styles.configLabel}>Socket URL:</Text>
                        <Text style={styles.configValue}>{diagnostics.socketUrl}</Text>
                        <Text style={styles.configLabel}>Test Time:</Text>
                        <Text style={styles.configValue}>{new Date(diagnostics.timestamp).toLocaleString()}</Text>
                    </View>

                    {diagnostics.tests.map((test, index) => (
                        <View key={index} style={styles.testCard}>
                            <View style={styles.testHeader}>
                                <Ionicons
                                    name={test.icon}
                                    size={32}
                                    color={test.color}
                                />
                                <View style={styles.testInfo}>
                                    <Text style={styles.testName}>{test.name}</Text>
                                    <Text style={[styles.testStatus, { color: test.color }]}>
                                        {test.status}
                                    </Text>
                                </View>
                            </View>
                            <Text style={styles.testDetails}>{test.details}</Text>
                        </View>
                    ))}

                    <View style={styles.helpCard}>
                        <Ionicons name="help-circle" size={24} color="#007AFF" />
                        <Text style={styles.helpTitle}>Troubleshooting Tips</Text>
                        <Text style={styles.helpText}>
                            • Ensure backend is running (npm run dev){'\n'}
                            • Check if phone and computer are on same Wi-Fi{'\n'}
                            • Verify IP address in api.js matches your computer{'\n'}
                            • Check Windows Firewall allows port 5001{'\n'}
                            • Try accessing http://192.168.1.4:5001/api in phone browser
                        </Text>
                    </View>
                </View>
            )}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    header: {
        alignItems: 'center',
        padding: 30,
        backgroundColor: 'white',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 10,
    },
    subtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 5,
    },
    runButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#007AFF',
        margin: 20,
        padding: 16,
        borderRadius: 12,
        gap: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    runButtonDisabled: {
        backgroundColor: '#999',
    },
    runButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    resultsContainer: {
        padding: 15,
    },
    configCard: {
        backgroundColor: '#e3f2fd',
        padding: 15,
        borderRadius: 12,
        marginBottom: 15,
        borderLeftWidth: 4,
        borderLeftColor: '#007AFF',
    },
    configLabel: {
        fontSize: 12,
        color: '#666',
        fontWeight: '600',
        marginTop: 8,
    },
    configValue: {
        fontSize: 14,
        color: '#333',
        fontFamily: 'monospace',
        marginTop: 2,
    },
    testCard: {
        backgroundColor: 'white',
        padding: 15,
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    testHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        gap: 12,
    },
    testInfo: {
        flex: 1,
    },
    testName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    testStatus: {
        fontSize: 14,
        fontWeight: '600',
        marginTop: 2,
    },
    testDetails: {
        fontSize: 13,
        color: '#666',
        lineHeight: 20,
        fontFamily: 'monospace',
    },
    helpCard: {
        backgroundColor: '#fff3cd',
        padding: 15,
        borderRadius: 12,
        marginTop: 10,
        borderLeftWidth: 4,
        borderLeftColor: '#ffc107',
    },
    helpTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#856404',
        marginTop: 8,
        marginBottom: 8,
    },
    helpText: {
        fontSize: 13,
        color: '#856404',
        lineHeight: 20,
    },
});

export default NetworkDiagnosticScreen;
