import { db } from '../lib/firebase';
import { collection, getDocs, setDoc, doc } from 'firebase/firestore';

const INITIAL_VEHICLES = [
  { name: 'BUSTLE-P1', type: 'premium', status: 'active' },
  { name: 'BUSTLE-P2', type: 'premium', status: 'active' },
  { name: 'BUSTLE-01', type: 'free', status: 'active' },
  { name: 'BUSTLE-02', type: 'free', status: 'active' },
  { name: 'BUSTLE-03', type: 'free', status: 'active' },
];

export async function seedInitialData() {
  const vehiclesSnap = await getDocs(collection(db, 'vehicles'));
  if (vehiclesSnap.empty) {
    console.log('Seeding initial vehicles...');
    for (const v of INITIAL_VEHICLES) {
      const id = v.name.toLowerCase().replace('-', '_');
      await setDoc(doc(db, 'vehicles', id), v);
    }
    return true;
  }
  return false;
}
