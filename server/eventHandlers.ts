// Event Handlers - Single Responsibility
import type {
	EventHandler,
	ChatSocket,
	PairManager,
	SocketManager,
} from "./interfaces";

export class JoinEventHandler implements EventHandler {
	constructor(private pairManager: PairManager) { }

	handle(socket: ChatSocket): void {
		console.log(`Socket ${socket.id} joining`);

		if (!this.pairManager.tryCreatePair(socket)) {
			this.pairManager.addToWaiting(socket);
		}
	}
}

export class SkipEventHandler implements EventHandler {
	constructor(private pairManager: PairManager) { }

	handle(socket: ChatSocket): void {
		console.log(`Socket ${socket.id} skipped`);

		const partner = this.pairManager.getPartner(socket.id);
		this.pairManager.removePair(socket.id);

		if (partner) {
			partner.emit("partnerDisconnected");
			this.pairManager.addToWaiting(partner);
		}

		if (!this.pairManager.tryCreatePair(socket)) {
			this.pairManager.addToWaiting(socket);
		}
	}
}

export class SignalEventHandler
	implements EventHandler<{ to: string; data: any }> {
	constructor(private socketManager: SocketManager) { }

	handle(socket: ChatSocket, { to, data }: { to: string; data: any }): void {
		const target = this.socketManager.getSocket(to);
		if (target) {
			target.emit("signal", { from: socket.id, data });
		}
	}
}

export class TypingEventHandler implements EventHandler<boolean> {
	constructor(private pairManager: PairManager) { }

	handle(socket: ChatSocket, isTyping: boolean): void {
		const partner = this.pairManager.getPartner(socket.id);
		if (partner) {
			partner.emit("partnerTyping", isTyping);
		}
	}
}

export class DisconnectEventHandler implements EventHandler {
	constructor(private pairManager: PairManager) { }

	handle(socket: ChatSocket): void {
		console.log(`Socket ${socket.id} disconnected`);

		const partner = this.pairManager.getPartner(socket.id);
		this.pairManager.removePair(socket.id);

		if (partner) {
			partner.emit("partnerDisconnected");
			this.pairManager.addToWaiting(partner);
		}
	}
}
