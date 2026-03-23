'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useAssessmentStore } from '../store/assessmentStore';
type WSEvent = any;
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4001';

interface UseWebSocketOptions {
  assignmentId?: string;
  onConnected?: () => void;
  onDisconnected?: () => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<NodeJS.Timeout>();
  const mountedRef = useRef(true);
  const { handleWSEvent } = useAssessmentStore();

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    const url = options.assignmentId
      ? `${WS_URL}?assignmentId=${options.assignmentId}`
      : WS_URL;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('🔌 WebSocket connected');
        options.onConnected?.();
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as WSEvent;
          if (data.type && data.assignmentId) {
            handleWSEvent(data);
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = (e) => {
        console.log('WebSocket closed:', e.code);
        options.onDisconnected?.();

        // Reconnect after 3s if not intentional
        if (mountedRef.current && e.code !== 1000) {
          reconnectTimer.current = setTimeout(connect, 3000);
        }
      };

      ws.onerror = (err) => {
        console.warn('WebSocket error:', err);
      };
    } catch (err) {
      console.warn('WebSocket connection failed:', err);
      if (mountedRef.current) {
        reconnectTimer.current = setTimeout(connect, 5000);
      }
    }
  }, [options.assignmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      clearTimeout(reconnectTimer.current);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.close(1000, 'Component unmounted');
      }
    };
  }, [connect]);

  const subscribe = useCallback((assignmentId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'subscribe', assignmentId }));
    }
  }, []);

  const unsubscribe = useCallback((assignmentId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'unsubscribe', assignmentId }));
    }
  }, []);

  const isConnected = wsRef.current?.readyState === WebSocket.OPEN;

  return { subscribe, unsubscribe, isConnected };
}
