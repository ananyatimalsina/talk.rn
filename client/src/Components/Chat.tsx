import { useEffect, useRef, useState, useCallback } from "react";
import io from "socket.io-client";
import type { Socket } from "socket.io-client";
import SimplePeer from "simple-peer";
import type { Instance as PeerInstance, SignalData } from "simple-peer";

import Header from "./Header";
import ChatInput from "./ChatInput";
import ChatMessage from "./ChatMessage";
import TypingIndicator from "./TypingIndicator";

type SignalEvent = {
	from: string;
	data: SignalData;
};

type PairedEvent = {
	initiator: boolean;
	otherId: string;
};

type Message = {
	text: string;
	isUser: boolean;
	isTyping?: boolean;
};

const Chat = () => {
	const [messages, setMessages] = useState<Message[]>([]);
	const [input, setInput] = useState("");
	const [waiting, setWaiting] = useState(true);
	const [showSmiley, setShowSmiley] = useState(true);
	const [smileyExiting, setSmileyExiting] = useState(false);
	const [dots, setDots] = useState(".");
	const [showNewMessageIndicator, setShowNewMessageIndicator] = useState(false);
	const [newMessageCount, setNewMessageCount] = useState(0);

	const socketRef = useRef<typeof Socket | null>(null);
	const peerRef = useRef<PeerInstance | null>(null);
	const otherIdRef = useRef<string>("");
	const signalListenerRef = useRef<((event: SignalEvent) => void) | null>(null);
	const containerRef = useRef<HTMLDivElement>(null);

	// Helper function to format message count with abbreviations
	const formatMessageCount = useCallback((count: number): string => {
		if (count < 1000) return count.toString();
		if (count < 1000000) return `${Math.floor(count / 1000)}k`;
		if (count < 1000000000) return `${Math.floor(count / 1000000)}M`;
		return "999M+";
	}, []);

	// Utility functions
	const scrollToBottom = useCallback(() => {
		const container = containerRef.current;
		if (!container) return;
		container.scrollTo({
			top: container.scrollHeight,
			behavior: "smooth",
		});
	}, []);

	const checkIfAtBottom = useCallback(() => {
		if (containerRef.current) {
			const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
			const threshold = 120;
			const atBottom = scrollHeight - scrollTop - clientHeight < threshold;
			return atBottom;
		}
		return true;
	}, []);

	const addMessage = useCallback(
		(text: string, isUser: boolean) => {
			setMessages((prev) => {
				// Remove any existing typing indicators from partner
				const withoutTyping = prev.filter(
					(msg) => !(msg.isTyping && !msg.isUser),
				);

				// Check if user is at bottom BEFORE adding the message
				const wasAtBottom = checkIfAtBottom();

				const newMessages = [...withoutTyping, { text, isUser }];

				// If it's a peer message and user was not at bottom, show indicator and increment count
				if (!isUser && !wasAtBottom) {
					setShowNewMessageIndicator(true);
					setNewMessageCount((count) => count + 1);
				}

				// Auto-scroll only for user messages or when user was at bottom
				if (isUser || wasAtBottom) {
					scrollToBottom();
				}

				return newMessages;
			});
		},
		[checkIfAtBottom, scrollToBottom],
	);

	const addTypingIndicator = useCallback(() => {
		setMessages((prev) => {
			// Don't add if already exists
			const hasTypingIndicator = prev.some(
				(msg) => msg.isTyping && !msg.isUser,
			);
			if (hasTypingIndicator) return prev;

			const wasAtBottom = checkIfAtBottom();

			const newMessages = [
				...prev,
				{ text: "", isUser: false, isTyping: true },
			];

			// Auto-scroll if user was at bottom
			if (wasAtBottom) {
				setTimeout(scrollToBottom, 50);
			}

			return newMessages;
		});
	}, [checkIfAtBottom, scrollToBottom]);

	const removeTypingIndicator = useCallback(() => {
		setMessages((prev) => prev.filter((msg) => !(msg.isTyping && !msg.isUser)));
	}, []);

	const handleNewMessageClick = useCallback(() => {
		setShowNewMessageIndicator(false);
		setNewMessageCount(0);
		scrollToBottom();
	}, [scrollToBottom]);

	const resetToWaitingState = useCallback(() => {
		setWaiting(true);
		setMessages([]);
		setShowSmiley(true);
		setSmileyExiting(false);
		setShowNewMessageIndicator(false);
		setNewMessageCount(0);
	}, []);

	const enterConnectedState = useCallback(() => {
		setWaiting(false);
		setMessages([]);
		setShowNewMessageIndicator(false);
	}, []);

	const cleanupPeerAndSignal = useCallback(() => {
		if (peerRef.current) {
			peerRef.current.destroy();
			peerRef.current = null;
		}
		if (signalListenerRef.current && socketRef.current) {
			socketRef.current.off("signal", signalListenerRef.current);
			signalListenerRef.current = null;
		}
	}, []);

	// Scroll position tracking
	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		const handleScroll = () => {
			const atBottom = checkIfAtBottom();
			if (atBottom && showNewMessageIndicator) {
				setShowNewMessageIndicator(false);
			}
		};

		container.addEventListener("scroll", handleScroll);
		return () => container.removeEventListener("scroll", handleScroll);
	}, [checkIfAtBottom, showNewMessageIndicator]);

	// Typing dots animation
	useEffect(() => {
		if (!waiting) return;

		const interval = setInterval(() => {
			setDots((prev) => (prev === "." ? ".." : prev === ".." ? "..." : "."));
		}, 500);

		return () => clearInterval(interval);
	}, [waiting]);

	// Smiley face transition logic
	useEffect(() => {
		if (messages.length > 0 && showSmiley && !smileyExiting && !waiting) {
			setSmileyExiting(true);
			setTimeout(() => {
				setShowSmiley(false);
				setSmileyExiting(false);
			}, 500);
		} else if (messages.length === 0 && !waiting && !showSmiley) {
			setShowSmiley(true);
			setSmileyExiting(false);
		}
	}, [messages.length, showSmiley, smileyExiting, waiting]);

	// Socket and peer connection management
	useEffect(() => {
		const socket = io();
		socketRef.current = socket;

		const handleConnect = () => {
			console.log("Connected as", socket.id);
			socket.emit("join");
		};

		const handleWaiting = () => {
			resetToWaitingState();
			cleanupPeerAndSignal();
		};

		const handlePartnerDisconnected = () => {
			addMessage("[Partner disconnected]", false);
			cleanupPeerAndSignal();
		};

		const handlePaired = ({ initiator, otherId }: PairedEvent) => {
			enterConnectedState();
			otherIdRef.current = otherId;
			cleanupPeerAndSignal();

			const peer = new SimplePeer({
				initiator,
				trickle: false,
				config: {
					iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
				},
			});

			peer.on("signal", (data: SignalData) => {
				socket.emit("signal", { to: otherId, data });
			});

			const signalListener = ({ data }: SignalEvent) => {
				if (peer && !peer.destroyed) {
					peer.signal(data);
				}
			};
			signalListenerRef.current = signalListener;
			socket.on("signal", signalListener);

			peer.on("connect", () => console.log("WebRTC peer connected"));
			peer.on("data", (data: Uint8Array) => {
				const text = new TextDecoder().decode(data);
				addMessage(text, false);
			});
			peer.on("close", () => addMessage("[Disconnected]", false));

			peerRef.current = peer;
		};

		socket.on("connect", handleConnect);
		socket.on("waiting", handleWaiting);
		socket.on("partnerDisconnected", handlePartnerDisconnected);
		socket.on("paired", handlePaired);
		socket.on("partnerTyping", (isTyping: boolean) => {
			if (isTyping) {
				addTypingIndicator();
			} else {
				removeTypingIndicator();
			}
		});

		return () => {
			cleanupPeerAndSignal();
			socket.disconnect();
		};
	}, [
		resetToWaitingState,
		enterConnectedState,
		cleanupPeerAndSignal,
		addMessage,
		addTypingIndicator,
		removeTypingIndicator,
	]);

	// Auto-scroll to bottom when new messages arrive, but only if user is near bottom
	useEffect(() => {
		const container = containerRef.current;
		if (!container || messages.length === 0) return;

		const isNearBottom =
			container.scrollHeight - container.scrollTop - container.clientHeight <
			100;

		if (isNearBottom) scrollToBottom();
	}, [messages, scrollToBottom]);

	const handleTyping = useCallback((isTyping: boolean) => {
		if (socketRef.current) {
			socketRef.current.emit("typing", isTyping);
		}
	}, []);

	const skipChat = useCallback(() => {
		resetToWaitingState();
		socketRef.current?.emit("skip");
	}, [resetToWaitingState]);

	const sendMessage = useCallback(() => {
		const msg = input.trim();
		if (msg && peerRef.current?.connected) {
			peerRef.current.send(msg);
			addMessage(msg, true);
			setInput("");
		}
	}, [input, addMessage]);

	// Render functions
	const renderWaitingState = () => (
		<div
			className="flex flex-col items-center justify-center h-full space-y-6"
			role="status"
			aria-live="polite"
			aria-label="Waiting for chat partner"
		>
			<div className="relative w-20 h-20" aria-hidden="true">
				<div className="loading-circle-base"></div>
				<div className="loading-circle-spinner"></div>
				<div className="loading-circle-overlay"></div>
				<div className="loading-circle-inner-shadow"></div>
				<div className="loading-circle-glow"></div>
			</div>
			<p className="text-[var(--text)] text-xl font-medium tracking-wide">
				Waiting for someone to join{dots}
			</p>
		</div>
	);

	const renderConnectedState = () => (
		<div
			className="flex flex-col items-center justify-center h-full space-y-6"
			role="status"
			aria-live="polite"
			aria-label="Connected to chat partner"
		>
			<div
				className={`smiley-container ${smileyExiting ? "animate-fade-out-scale" : ""}`}
				aria-hidden="true"
			>
				<div className="loading-circle-base"></div>
				<div className="loading-circle-overlay"></div>
				<div className="loading-circle-inner-shadow"></div>
				<div className="loading-circle-glow"></div>
				<div className="absolute inset-0 flex items-center justify-center animate-fade-in-scale">
					<div className="smiley-face">
						<div className="smiley-eye smiley-eye-left animate-pop-in-early"></div>
						<div className="smiley-eye smiley-eye-right animate-pop-in-late"></div>
						<div className="smiley-mouth animate-smile-in"></div>
					</div>
				</div>
			</div>
			<p
				className={`text-[var(--text)] text-xl font-medium tracking-wide animate-fade-in-up ${smileyExiting ? "animate-fade-out-scale" : ""}`}
			>
				Connected! Start typing to chat... 🎉
			</p>
		</div>
	);

	const renderMessages = () => (
		<>
			{messages.map((message, index) => {
				if (message.isTyping) {
					return <TypingIndicator key={`typing-${index}`} isVisible={true} />;
				}
				return (
					<ChatMessage
						key={index}
						message={message.text}
						isUser={message.isUser}
					/>
				);
			})}
		</>
	);

	const renderContent = () => {
		if (waiting) return renderWaitingState();
		if (showSmiley) return renderConnectedState();
		return renderMessages();
	};

	const renderNewMessageIndicator = () => {
		if (!showNewMessageIndicator) return null;

		return (
			<div
				className="fixed bottom-30 left-0 right-0 z-50 flex justify-center pointer-events-none"
				role="alert"
				aria-live="polite"
			>
				<button
					onClick={handleNewMessageClick}
					className="new-message-indicator pointer-events-auto"
					aria-label={`Scroll to ${newMessageCount} new messages`}
				>
					<span>
						{newMessageCount === 1
							? "New message"
							: `${formatMessageCount(newMessageCount)} new messages`}
					</span>
					<svg
						className="w-4 h-4"
						fill="currentColor"
						viewBox="0 0 20 20"
						aria-hidden="true"
					>
						<path
							fillRule="evenodd"
							d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
							clipRule="evenodd"
						/>
					</svg>
				</button>
			</div>
		);
	};

	return (
		<div className="flex flex-col h-screen">
			<Header />
			<main
				ref={containerRef}
				className="flex-1 overflow-y-auto min-h-0 p-3 space-y-3 container-chat pt-6 pb-6 chat-container mt-25 mb-28"
				role="main"
				aria-label="Chat conversation"
			>
				<div
					className="h-full"
					role="log"
					aria-live="polite"
					aria-label="Chat messages"
					tabIndex={0}
				>
					{renderContent()}
				</div>
			</main>
			{renderNewMessageIndicator()}
			<ChatInput
				inputState={{
					value: input,
					onChange: setInput,
				}}
				actions={{
					onSendMessage: sendMessage,
					onSkipChat: skipChat,
				}}
				typing={{
					onTypingStart: () => handleTyping(true),
					onTypingStop: () => handleTyping(false),
				}}
				disabled={waiting}
			/>
		</div>
	);
};

export default Chat;
