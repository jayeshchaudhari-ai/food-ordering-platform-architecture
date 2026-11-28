import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [rider, setRider] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadRider();
    }, []);

    const loadRider = async () => {
        try {
            const token = await AsyncStorage.getItem('riderToken');
            const riderData = await AsyncStorage.getItem('riderData');

            if (token && riderData) {
                setRider(JSON.parse(riderData));
            }
        } catch (error) {
            console.log('Error loading rider:', error);
        } finally {
            setLoading(false);
        }
    };

    const login = async (phone, password) => {
        try {
            const response = await api.post('/rider/login', { phone, password });
            const { token, rider } = response.data;

            await AsyncStorage.setItem('riderToken', token);
            await AsyncStorage.setItem('riderData', JSON.stringify(rider));
            setRider(rider);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'Login failed'
            };
        }
    };

    const register = async (riderData) => {
        try {
            await api.post('/rider/register', riderData);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'Registration failed'
            };
        }
    };

    const updateRider = async (newData) => {
        try {
            const updatedRider = { ...rider, ...newData };
            await AsyncStorage.setItem('riderData', JSON.stringify(updatedRider));
            setRider(updatedRider);
        } catch (error) {
            console.log('Error updating rider data:', error);
        }
    };

    const logout = async () => {
        await AsyncStorage.removeItem('riderToken');
        await AsyncStorage.removeItem('riderData');
        setRider(null);
    };

    const refreshProfile = async () => {
        try {
            const response = await api.get('/rider/profile');
            if (response.data.success) {
                const updatedRider = response.data.rider;
                await AsyncStorage.setItem('riderData', JSON.stringify(updatedRider));
                setRider(updatedRider);
                return updatedRider;
            }
        } catch (error) {
            console.log('Error refreshing profile:', error);
        }
        return null;
    };

    return (
        <AuthContext.Provider value={{ rider, loading, login, register, logout, updateRider, refreshProfile }}>
            {children}
        </AuthContext.Provider>
    );
};
