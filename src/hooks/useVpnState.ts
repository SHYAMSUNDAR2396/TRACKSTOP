import { useCallback, useEffect, useState } from 'react';
import VpnBridge from '../VpnBridge';

export default function useVpnState() {
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, []);

  const start = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await VpnBridge.start();
      setIsRunning(true);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to start VPN');
      }
      setIsRunning(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const stop = useCallback(async () => {
    setError(null);

    try {
      await VpnBridge.stop();
      setIsRunning(false);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to stop VPN');
      }
    }
  }, []);

  return { isRunning, isLoading, error, start, stop };
}
