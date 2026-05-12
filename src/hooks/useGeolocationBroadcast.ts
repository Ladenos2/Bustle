import { useState, useEffect, useRef } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export function useGeolocationBroadcast(vehicleId: string | null, isActive: boolean) {
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const watchId = useRef<number | null>(null);

  useEffect(() => {
    if (!isActive || !vehicleId) {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
      return;
    }

    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by your browser');
      return;
    }

    watchId.current = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude, heading } = position.coords;
        
        try {
          // Use vehicleId as the document ID for live updates
          await setDoc(doc(db, 'live_locations', vehicleId), {
            vehicleId,
            lat: latitude,
            lng: longitude,
            bearing: heading || 0,
            updatedAt: serverTimestamp(),
            status: 'online'
          }, { merge: true });
          
          setLastUpdate(new Date());
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `live_locations/${vehicleId}`);
        }
      },
      (error) => {
        console.error('Error watching location:', error);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 5000
      }
    );

    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, [vehicleId, isActive]);

  return { lastUpdate };
}
