import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

const SocketContext = createContext();

export const useSocket = () => {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
};

export const SocketProvider = ({ children }) => {
    const [isConnected, setIsConnected] = useState(false);
    const socketRef = useRef(null);
    const listenersRef = useRef({});

    const connect = useCallback(() => {
        if (socketRef.current) return;

        const wsUrl = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000/ws/support/';
        console.log('Attempting to connect to:', wsUrl);
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('Connected to Support WebSocket');
            setIsConnected(true);
        };

        ws.onerror = (error) => {
            console.error('WebSocket Error:', error);
        };

        ws.onmessage = (event) => {
            const data = jsonSafeParse(event.data);
            const { type } = data;
            
            // Map Django Channels event types to socket.io-style handles
            const mappedEvent = type === 'support_message' ? 'receive_message' : type;
            
            if (listenersRef.current[mappedEvent]) {
                listenersRef.current[mappedEvent].forEach(callback => callback(data));
            }
        };

        ws.onclose = () => {
            console.log('Disconnected from Support WebSocket');
            setIsConnected(false);
            socketRef.current = null;
            // Attempt reconnection
            setTimeout(connect, 3000);
        };

        socketRef.current = ws;
    }, []);

    useEffect(() => {
        connect();
        return () => {
            if (socketRef.current) {
                socketRef.current.close();
            }
        };
    }, [connect]);

    const jsonSafeParse = (str) => {
        try { return JSON.parse(str); }
        catch (e) { return {}; }
    };

    const value = {
        socket: {
            on: (event, callback) => {
                if (!listenersRef.current[event]) listenersRef.current[event] = [];
                listenersRef.current[event].push(callback);
            },
            off: (event, callback) => {
                if (!listenersRef.current[event]) return;
                listenersRef.current[event] = listenersRef.current[event].filter(cb => cb !== callback);
            },
            emit: (event, data) => {
                if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
                    // Map common socket.io emits to our new format
                    const payload = {
                        type: event === 'client_message' || event === 'admin_message' ? event : 'unknown',
                        clientId: socketRef.current.url.split('?')[1] || 'default', 
                        timestamp: new Date().toISOString(),
                        ...data
                    };
                    socketRef.current.send(JSON.stringify(payload));
                }
            },
            id: 'ws-client' // Native WS doesn't have an ID property like socket.io
        },
        isConnected
    };

    return (
        <SocketContext.Provider value={value}>
            {children}
        </SocketContext.Provider>
    );
};
