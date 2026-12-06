import { disconnect } from '../realtime/disconnect';
import { realtimeDependencies } from '../realtime/realtime-dependencies';

export const handler = disconnect(realtimeDependencies());
