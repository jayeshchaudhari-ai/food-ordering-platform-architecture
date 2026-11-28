import { Audio } from 'expo-av';
import { Vibration } from 'react-native';

let sound = null;

// Initialize audio mode
export const initializeAudio = async () => {
    try {
        await Audio.setAudioModeAsync({
            allowsRecordingIOS: false,
            playsInSilentModeIOS: true,
            staysActiveInBackground: true,
            shouldDuckAndroid: true,
        });
        console.log('✅ Audio mode initialized');
    } catch (error) {
        console.log('⚠️ Audio initialization skipped (this is OK)');
    }
};

// Play notification sound (looping until stopped)
export const playNotificationSound = async () => {
    try {
        // Unload previous sound if exists
        if (sound) {
            await sound.unloadAsync();
            sound = null;
        }

        // Try to load and play sound
        try {
            const { sound: newSound } = await Audio.Sound.createAsync(
                require('../assets/sounds/notification.mp3'),
                {
                    shouldPlay: true,
                    volume: 1.0,
                    isLooping: true, // Loop until manually stopped
                }
            );

            sound = newSound;
            console.log('🔔 Notification sound playing (looping)');
        } catch (soundError) {
            // Sound file not found - this is OK, just skip sound
            console.log('⚠️ Sound file not found. Add notification.mp3 to src/assets/sounds/ to enable sound.');
        }
    } catch (error) {
        console.log('⚠️ Sound playback skipped');
    }
};

// Play alert sound (for urgent orders)
export const playAlertSound = async () => {
    try {
        if (sound) {
            await sound.unloadAsync();
            sound = null;
        }

        try {
            const { sound: newSound } = await Audio.Sound.createAsync(
                require('../assets/sounds/alert.mp3'),
                {
                    shouldPlay: true,
                    volume: 1.0,
                    isLooping: true,
                }
            );

            sound = newSound;
            console.log('🚨 Alert sound playing');
        } catch (soundError) {
            console.log('⚠️ Alert sound file not found');
        }
    } catch (error) {
        console.log('⚠️ Alert sound skipped');
    }
};

// Stop any playing sound
export const stopSound = async () => {
    try {
        if (sound) {
            await sound.stopAsync();
            await sound.unloadAsync();
            sound = null;
            console.log('🔇 Sound stopped');
        }
    } catch (error) {
        console.log('⚠️ Error stopping sound');
    }
};

// Vibrate device
export const vibrate = async () => {
    try {
        // Vibrate pattern: wait 0ms, vibrate 500ms, wait 200ms, vibrate 500ms
        Vibration.vibrate([0, 500, 200, 500]);
        console.log('📳 Device vibrated');
    } catch (error) {
        console.log('⚠️ Vibration not supported');
    }
};

// Play notification with vibration
export const playNotificationWithVibration = async () => {
    await playNotificationSound();
    await vibrate();
};

export default {
    initializeAudio,
    playNotificationSound,
    playAlertSound,
    stopSound,
    vibrate,
    playNotificationWithVibration,
};
