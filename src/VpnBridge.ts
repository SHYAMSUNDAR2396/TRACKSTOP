import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { TrackerHit } from './types';

const { VpnModule } = NativeModules;
const emitter = new NativeEventEmitter(VpnModule);

export const VpnBridge = {
  async start(): Promise<'started' | 'permission_requested'> {
    if (Platform.OS !== 'android') {
      throw new Error('Android only');
    }

    const result = (await VpnModule.startVpn()) as 'started' | 'permission_requested';
    return result;
  },

  async stop(): Promise<void> {
    await VpnModule.stopVpn();
  },

  async getLog(): Promise<TrackerHit[]> {
    const log = (await VpnModule.getTrackerLog()) as TrackerHit[];
    return log;
  },

  async clearLog(): Promise<void> {
    await VpnModule.clearLog();
  },

  async exportBlocklist(): Promise<string> {
    const path = (await VpnModule.exportBlocklist()) as string;
    return path;
  },

  onTrackerDetected(callback: (hit: TrackerHit) => void): () => void {
    const subscription = emitter.addListener(
      'onTrackerDetected',
      (hit: TrackerHit) => {
        callback(hit);
      },
    );

    return () => {
      subscription.remove();
    };
  },
};

export default VpnBridge;
