import {createParkingVehiclePool} from './parking-vehicle-pool.js';
import {trafficModelSpec} from './vehicle-catalog.js';
import {loadTrafficModelY} from './traffic-model-y.js';

// Parking and road traffic share the same cached Model Y exterior.
export function createClayParkingVehiclePool({load=loadTrafficModelY}={}){
 return createParkingVehiclePool({ids:[trafficModelSpec.id],count:1,
  load:async()=> (await load()).root,retain:()=>()=>{}
 });
}
