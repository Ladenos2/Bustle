import { db } from '../lib/firebase';
import { collection, doc, setDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { KNUST_CENTER } from '../constants';

const WAYPOINTS = [
  { lat: 6.6795, lng: -1.5735, name: 'Main Gate' },
  { lat: 6.6755, lng: -1.5720, name: 'Engineering' },
  { lat: 6.6732, lng: -1.5670, name: 'Unity Hall' },
  { lat: 6.6765, lng: -1.5695, name: 'Business School' },
  { lat: 6.6805, lng: -1.5680, name: 'College of Science' },
];

export async function startSimulation() {
  const vehiclesSnap = await getDocs(collection(db, 'vehicles'));
  const vehicles = vehiclesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  if (vehicles.length === 0) {
    console.warn('No vehicles found to simulate.');
    return;
  }

  const busStates = vehicles.map((v, i) => ({
    id: v.id,
    currentWaypointIndex: i % WAYPOINTS.length,
    nextWaypointIndex: (i + 1) % WAYPOINTS.length,
    progress: Math.random(),
    speed: 0.005 + Math.random() * 0.01,
  }));

  return setInterval(async () => {
    for (const bus of busStates) {
      const start = WAYPOINTS[bus.currentWaypointIndex];
      const end = WAYPOINTS[bus.nextWaypointIndex];

      bus.progress += bus.speed;
      if (bus.progress >= 1) {
        bus.progress = 0;
        bus.currentWaypointIndex = bus.nextWaypointIndex;
        bus.nextWaypointIndex = (bus.nextWaypointIndex + 1) % WAYPOINTS.length;
      }

      const lat = start.lat + (end.lat - start.lat) * bus.progress;
      const lng = start.lng + (end.lng - start.lng) * bus.progress;
      
      // Calculate bearing
      const y = Math.sin(end.lng - start.lng) * Math.cos(end.lat);
      const x = Math.cos(start.lat) * Math.sin(end.lat) -
                Math.sin(start.lat) * Math.cos(end.lat) * Math.cos(end.lng - start.lng);
      const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;

      const locId = `loc_${bus.id}`;
      try {
        await setDoc(doc(db, 'live_locations', locId), {
          vehicleId: bus.id,
          lat,
          lng,
          bearing,
          updatedAt: serverTimestamp()
        });
      } catch (e) {
        console.error('Simulation error:', e);
      }
    }
  }, 3000);
}
