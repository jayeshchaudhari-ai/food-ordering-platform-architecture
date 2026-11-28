import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import OrderHistoryScreen from '../screens/OrderHistoryScreen';
import EarningsScreen from '../screens/EarningsScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

const MainTabNavigator = () => {
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: styles.tabBar,
                tabBarShowLabel: false,
                tabBarActiveTintColor: '#007AFF',
                tabBarInactiveTintColor: '#999',
            }}
        >
            <Tab.Screen
                name="HomeTab"
                component={HomeScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <View style={[styles.tabItem, focused && styles.activeTabItem]}>
                            <Ionicons
                                name={focused ? "bicycle" : "bicycle-outline"}
                                size={24}
                                color={focused ? "#007AFF" : "#8e8e93"}
                            />
                            <Text style={[styles.tabLabel, focused && styles.activeTabLabel]}>
                                Home
                            </Text>
                        </View>
                    ),
                }}
            />
            <Tab.Screen
                name="HistoryTab"
                component={OrderHistoryScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <View style={[styles.tabItem, focused && styles.activeTabItem]}>
                            <Ionicons
                                name={focused ? "time" : "time-outline"}
                                size={24}
                                color={focused ? "#007AFF" : "#8e8e93"}
                            />
                            <Text style={[styles.tabLabel, focused && styles.activeTabLabel]}>
                                History
                            </Text>
                        </View>
                    ),
                }}
            />
            <Tab.Screen
                name="EarningsTab"
                component={EarningsScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <View style={[styles.tabItem, focused && styles.activeTabItem]}>
                            <Ionicons
                                name={focused ? "wallet" : "wallet-outline"}
                                size={24}
                                color={focused ? "#007AFF" : "#8e8e93"}
                            />
                            <Text style={[styles.tabLabel, focused && styles.activeTabLabel]}>
                                Earnings
                            </Text>
                        </View>
                    ),
                }}
            />
            <Tab.Screen
                name="ProfileTab"
                component={ProfileScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <View style={[styles.tabItem, focused && styles.activeTabItem]}>
                            <Ionicons
                                name={focused ? "person" : "person-outline"}
                                size={24}
                                color={focused ? "#007AFF" : "#8e8e93"}
                            />
                            <Text style={[styles.tabLabel, focused && styles.activeTabLabel]}>
                                Profile
                            </Text>
                        </View>
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

const styles = StyleSheet.create({
    tabBar: {
        position: 'absolute',
        bottom: 25,
        left: 20,
        right: 20,
        elevation: 8,
        backgroundColor: '#ffffff',
        borderRadius: 20,
        height: 70,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        borderTopWidth: 0,
        paddingBottom: 0, // Fix for some devices cutting off bottom
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 16,
            },
        }),
    },
    tabItem: {
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        width: 60, // Fixed width to prevent jumping
        paddingTop: 10,
    },
    activeTabItem: {
        // Optional: Add background for active state if desired, 
        // but a clean look with color change is often more premium.
        // transform: [{ scale: 1.1 }], // Subtle zoom
    },
    tabLabel: {
        fontSize: 10,
        color: '#8e8e93',
        marginTop: 4,
        fontWeight: '500',
    },
    activeTabLabel: {
        color: '#007AFF',
        fontWeight: '700',
    },
});

export default MainTabNavigator;
