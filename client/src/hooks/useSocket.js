import { useEffect, useCallback, useRef } from 'react';
import socket from '../lib/socket';

/**
 * Manages a socket.io connection and exposes emitters.
 * Connects on mount, disconnects on unmount.
 * Handlers are read from a ref on each event, preventing stale closures.
 *
 * @param {Object} handlers - map of event name → callback
 */
export default function useSocket(handlers = {}) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    socket.connect();

    // Stable wrapper per event — reads latest handler from ref
    const wrappers = {};
    Object.keys(handlersRef.current).forEach((event) => {
      wrappers[event] = (...args) => handlersRef.current[event]?.(...args);
      socket.on(event, wrappers[event]);
    });

    return () => {
      Object.entries(wrappers).forEach(([event, fn]) => socket.off(event, fn));
      socket.disconnect();
    };
  }, []);

  const emit = useCallback((event, data) => {
    socket.emit(event, data);
  }, []);

  return { emit, socket };
}
