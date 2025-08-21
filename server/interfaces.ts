import type { Server, Socket } from "socket.io";

// Type definitions
export type ClientEvents = {
	join: () => void;
	signal: (data: { to: string; data: any }) => void;
	skip: () => void;
	typing: (isTyping: boolean) => void;
};

export type ServerEvents = {
	paired: (data: { initiator: boolean; otherId: string }) => void;
	signal: (data: { from: string; data: any }) => void;
	partnerDisconnected: () => void;
	waiting: () => void;
	partnerTyping: (isTyping: boolean) => void;
};

export type ChatSocket = Socket<ClientEvents, ServerEvents>;

// Abstractions for extensibility
export interface PairManager {
	addToWaiting(socket: ChatSocket): void;
	tryCreatePair(socket: ChatSocket): boolean;
	removePair(socketId: string): string | undefined;
	getPartner(socketId: string): ChatSocket | undefined;
}

export interface EventHandler<T = any> {
	handle(socket: ChatSocket, data?: T): void;
}

export interface SocketManager {
	setupSocket(socket: ChatSocket): void;
	getSocket(id: string): ChatSocket | undefined;
}

// Concrete implementations
export class SimplePairManager implements PairManager {
	private waiting: ChatSocket | null = null;
	private activePairs = new Map<string, string>();

	constructor(private io: Server) { }

	addToWaiting(socket: ChatSocket): void {
		if (!this.waiting) {
			this.waiting = socket;
			socket.emit("waiting");
		}
	}

	tryCreatePair(socket: ChatSocket): boolean {
		if (this.waiting && this.waiting.id !== socket.id) {
			this.createPair(this.waiting, socket);
			return true;
		}
		return false;
	}

	private createPair(socket1: ChatSocket, socket2: ChatSocket): void {
		this.activePairs.set(socket1.id, socket2.id);
		this.activePairs.set(socket2.id, socket1.id);

		socket1.emit("paired", { initiator: true, otherId: socket2.id });
		socket2.emit("paired", { initiator: false, otherId: socket1.id });

		this.waiting = null;
	}

	removePair(socketId: string): string | undefined {
		const partnerId = this.activePairs.get(socketId);
		if (partnerId) {
			this.activePairs.delete(socketId);
			this.activePairs.delete(partnerId);
		}

		// Remove from waiting if present
		if (this.waiting?.id === socketId) {
			this.waiting = null;
		}

		return partnerId;
	}

	getPartner(socketId: string): ChatSocket | undefined {
		const partnerId = this.activePairs.get(socketId);
		if (!partnerId) return undefined;
		return this.io.sockets.sockets.get(partnerId) as ChatSocket | undefined;
	}
}
