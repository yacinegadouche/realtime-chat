import { connect } from '../realtime/connect';
import { realtimeDependencies } from '../realtime/realtime-dependencies';

export const handler = connect(realtimeDependencies());
