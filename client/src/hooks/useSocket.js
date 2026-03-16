import { useEffect, useCallback } from 'react';
import socket from '../lib/socket';

/**
 * Manages a socket.io connection and exposes emitters.
 * Connects on mount, disconnects on unmount.
 *
 * @param {Object} handlers - map of event name → callback
 */
export default function useSocket(handlers = {}) {
  useEffect(() => {
    socket.connect();

    const registered = Object.entries(handlers);
    registered.forEach(([event, fn]) => socket.on(event, fn));

    return () => {
      registered.forEach(([event, fn]) => socket.off(event, fn));
      socket.disconnect();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = useCallback((event, data) => {
    socket.emit(event, data);
  }, []);

  return { emit, socket };
}
