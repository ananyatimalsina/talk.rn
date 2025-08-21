import express from "express";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import type {
	ChatSocket,
	PairManager,
	SocketManager,
	EventHandler,
} from "./interfaces";
import { SimplePairManager } from "./interfaces";
import {
	JoinEventHandler,
	SignalEventHandler,
	TypingEventHandler,
	SkipEventHandler,
	DisconnectEventHandler,
} from "./eventHandlers";

class ChatManager implements SocketManager {
	private eventHandlers: Map<string, EventHandler> = new Map();

	constructor(
		private io: Server,
		private pairManager: PairManager,
	) {
		this.setupEventHandlers();
	}

	private setupEventHandlers(): void {
		this.eventHandlers.set("join", new JoinEventHandler(this.pairManager));
		this.eventHandlers.set("signal", new SignalEventHandler(this));
		this.eventHandlers.set("typing", new TypingEventHandler(this.pairManager));
		this.eventHandlers.set("skip", new SkipEventHandler(this.pairManager));
		this.eventHandlers.set(
			"disconnect",
			new DisconnectEventHandler(this.pairManager),
		);
	}

	// Extension point for new event handlers
	addEventHandler(event: string, handler: EventHandler): void {
		this.eventHandlers.set(event, handler);
	}

	getSocket(id: string): ChatSocket | undefined {
		return this.io.sockets.sockets.get(id) as ChatSocket | undefined;
	}

	setupSocket = (socket: ChatSocket): void => {
		console.log(`Socket ${socket.id} connected`);

		// Register all event handlers dynamically
		this.eventHandlers.forEach((handler, event) => {
			socket.on(event as any, (data?: any) => {
				handler.handle(socket, data);
			});
		});
	};
}

// Application setup
const createApp = () => {
	const app = express();
	const server = http.createServer(app);

	const io = new Server(server, {
		cors: { origin: "localhost:3000", methods: ["GET", "POST"] },
	});

	// Serve static files
	const clientDistPath = path.resolve(__dirname, "../client/dist");
	app.use(express.static(clientDistPath));

	return { server, io };
};

const startServer = () => {
	const { server, io } = createApp();
	const pairManager = new SimplePairManager(io);
	const chatManager = new ChatManager(io, pairManager);

	io.on("connection", chatManager.setupSocket);

	const PORT = process.env.PORT || 443;
	server.listen(PORT, () => {
		console.log(`Signaling server listening on port ${PORT}`);
	});
};

// Start the application
startServer();
