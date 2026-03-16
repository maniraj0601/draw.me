import { useEffect, useCallback, useRef } from 'react';
import socket from '../lib/socket';

// Ref-count connections to handle React StrictMode double-mount safely
let connectionCount = 0;

/**
 * Manages a socket.io connection and exposes emitters.
 * Connects on first mount, disconnects when last consumer unmounts.
 * Handlers are read from a ref on each event, preventing stale closures.
 *
 * @param {Object} handlers - map of event name → callback
 */
export default function useSocket(handlers = {}) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    connectionCount += 1;
    if (connectionCount === 1) socket.connect();

    // Stable wrapper per event — reads latest handler from ref
    const wrappers = {};
    Object.keys(handlersRef.current).forEach((event) => {
      wrappers[event] = (...args) => handlersRef.current[event]?.(...args);
      socket.on(event, wrappers[event]);
    });

    return () => {
      Object.entries(wrappers).forEach(([event, fn]) => socket.off(event, fn));
      connectionCount -= 1;
      if (connectionCount === 0) socket.disconnect();
    };
  }, []);

  const emit = useCallback((event, data) => {
    socket.emit(event, data);
  }, []);

  return { emit, socket };
}
