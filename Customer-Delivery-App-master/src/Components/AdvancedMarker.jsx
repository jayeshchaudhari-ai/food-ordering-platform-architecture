import React, { useEffect, useRef } from 'react';
import { useGoogleMap } from '@react-google-maps/api';

/**
 * A wrapper around google.maps.marker.AdvancedMarkerElement
 * compatible with @react-google-maps/api
 */
const AdvancedMarker = ({ position, title, icon, onClick }) => {
    const map = useGoogleMap();
    const markerRef = useRef(null);

    useEffect(() => {
        if (!map) return;

        if (!google.maps.marker || !google.maps.marker.AdvancedMarkerElement) {
            console.error("AdvancedMarkerElement is not available. Make sure to load the 'marker' library and provide a Map ID.");
            return;
        }

        // Prepare content if icon is provided
        let content = null;
        if (icon && icon.url) {
            const img = document.createElement('img');
            img.src = icon.url;
            // Adjust size if needed, though SVGs usually scale. 
            // The previous Marker API handled scale via scaledSize or the SVG size itself.
            // We might need style adjustments.
            content = img;
        } else if (icon && typeof icon === 'object' && icon.content) {
            // Allow passing raw DOM element or string via a custom structure if needed
            content = icon.content;
        }

        const marker = new google.maps.marker.AdvancedMarkerElement({
            map,
            position,
            title,
            content: content,
            gmpClickable: !!onClick,
        });

        if (onClick) {
            marker.addListener('click', onClick);
        }

        markerRef.current = marker;

        return () => {
            marker.map = null;
        };
    }, [map, position, title, icon, onClick]);

    // Update position if it changes
    useEffect(() => {
        if (markerRef.current) {
            markerRef.current.position = position;
        }
    }, [position]);

    // Update content if it changes
    useEffect(() => {
        if (markerRef.current && icon && icon.url) {
            const img = document.createElement('img');
            img.src = icon.url;
            markerRef.current.content = img;
        }
    }, [icon]);


    return null;
};

export default AdvancedMarker;
