import { realtimeDependencies } from '../realtime/realtime-dependencies';
import { typing } from '../realtime/typing';

export const handler = typing(realtimeDependencies());
