import type { Socket } from "socket.io-client";
import io from "socket.io-client";

export interface WebSocketEvents {
	connect: () => void;
	waiting: () => void;
	partnerDisconnected: () => void;
	paired: (data: { initiator: boolean; otherId: string }) => void;
	signal: (data: { from: string; data: any }) => void;
	partnerTyping: (isTyping: boolean) => void;
}

export interface WebSocketService {
	connect(): void;
	disconnect(): void;
	emit(event: string, data?: any): void;
	on<K extends keyof WebSocketEvents>(
		event: K,
		handler: WebSocketEvents[K],
	): void;
	off<K extends keyof WebSocketEvents>(
		event: K,
		handler: WebSocketEvents[K],
	): void;
}

export class SocketIOWebSocketService implements WebSocketService {
	private socket: typeof Socket | null = null;

	connect(): void {
		if (this.socket?.connected) return;
		this.socket = io();
	}

	disconnect(): void {
		this.socket?.disconnect();
		this.socket = null;
	}

	emit(event: string, data?: any): void {
		this.socket?.emit(event, data);
	}

	on<K extends keyof WebSocketEvents>(
		event: K,
		handler: WebSocketEvents[K],
	): void {
		this.socket?.on(event as string, handler);
	}

	off<K extends keyof WebSocketEvents>(
		event: K,
		handler: WebSocketEvents[K],
	): void {
		this.socket?.off(event as string, handler);
	}
}
