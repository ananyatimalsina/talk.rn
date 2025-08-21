import SimplePeer from "simple-peer";
import type { Instance as PeerInstance, SignalData } from "simple-peer";

export interface WebRTCEvents {
	signal: (data: SignalData) => void;
	connect: () => void;
	data: (data: string) => void;
	close: () => void;
}

export interface WebRTCService {
	create(config: { initiator: boolean }): void;
	destroy(): void;
	send(data: string): void;
	signal(data: SignalData): void;
	on<K extends keyof WebRTCEvents>(event: K, handler: WebRTCEvents[K]): void;
	get connected(): boolean;
}

export class SimplePeerWebRTCService implements WebRTCService {
	private peer: PeerInstance | null = null;

	create(config: { initiator: boolean }): void {
		this.destroy(); // Clean up existing peer

		this.peer = new SimplePeer({
			initiator: config.initiator,
			trickle: false,
			config: {
				iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
			},
		});
	}

	destroy(): void {
		if (this.peer) {
			this.peer.destroy();
			this.peer = null;
		}
	}

	send(data: string): void {
		if (this.peer?.connected) {
			this.peer.send(data);
		}
	}

	signal(data: SignalData): void {
		if (this.peer && !this.peer.destroyed) {
			this.peer.signal(data);
		}
	}

	on<K extends keyof WebRTCEvents>(event: K, handler: WebRTCEvents[K]): void {
		if (!this.peer) return;

		if (event === "data") {
			this.peer.on("data", (data: Uint8Array) => {
				const text = new TextDecoder().decode(data);
				(handler as WebRTCEvents["data"])(text);
			});
		} else {
			this.peer.on(event as string, handler);
		}
	}

	get connected(): boolean {
		return this.peer?.connected ?? false;
	}
}
