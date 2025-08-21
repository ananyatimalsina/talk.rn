import { useEffect, useRef, useCallback, memo } from "react";

interface InputState {
	value: string;
	onChange: (value: string) => void;
}

interface ChatActions {
	onSendMessage: () => void;
	onSkipChat: () => void;
}

interface TypingBehavior {
	onTypingStart: () => void;
	onTypingStop: () => void;
}

interface ChatInputProps {
	inputState: InputState;
	actions: ChatActions;
	typing: TypingBehavior;
	disabled: boolean;
}

const ChatInput = memo(
	({ inputState, actions, typing, disabled }: ChatInputProps) => {
		const textareaRef = useRef<HTMLTextAreaElement>(null);
		const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
		const isTypingRef = useRef(false);

		// Constants
		const MIN_HEIGHT = 56;
		const MAX_HEIGHT = 120;

		// Auto-resize textarea
		useEffect(() => {
			const textarea = textareaRef.current;
			if (!textarea) return;

			textarea.style.height = "auto";
			const scrollHeight = textarea.scrollHeight;
			const newHeight = Math.min(
				Math.max(scrollHeight, MIN_HEIGHT),
				MAX_HEIGHT,
			);
			textarea.style.height = `${newHeight}px`;
		}, [inputState.value]);

		// Cleanup typing timeout on unmount
		useEffect(() => {
			return () => {
				if (typingTimeoutRef.current) {
					clearTimeout(typingTimeoutRef.current);
				}
			};
		}, []);

		// Typing detection
		const handleTypingStart = useCallback(() => {
			if (disabled) return;

			if (!isTypingRef.current) {
				isTypingRef.current = true;
				typing.onTypingStart();
			}

			// Clear existing timeout
			if (typingTimeoutRef.current) {
				clearTimeout(typingTimeoutRef.current);
			}

			// Set timeout to stop typing after 2 seconds of inactivity
			typingTimeoutRef.current = setTimeout(() => {
				if (isTypingRef.current) {
					isTypingRef.current = false;
					typing.onTypingStop();
				}
			}, 2000);
		}, [typing, disabled]);

		const handleTypingStop = useCallback(() => {
			if (disabled) return;

			if (typingTimeoutRef.current) {
				clearTimeout(typingTimeoutRef.current);
			}

			if (isTypingRef.current) {
				isTypingRef.current = false;
				typing.onTypingStop();
			}
		}, [typing, disabled]);

		// Event handlers
		const handleKeyDown = useCallback(
			(e: React.KeyboardEvent) => {
				if (e.key === "Enter" && !e.shiftKey) {
					e.preventDefault();
					handleTypingStop();
					actions.onSendMessage();
				}
			},
			[actions.onSendMessage, handleTypingStop],
		);

		const handleInputChange = useCallback(
			(e: React.ChangeEvent<HTMLTextAreaElement>) => {
				inputState.onChange(e.target.value);

				// Trigger typing detection
				if (e.target.value.length > 0) {
					handleTypingStart();
				} else {
					handleTypingStop();
				}
			},
			[inputState.onChange, handleTypingStart, handleTypingStop],
		);

		// Icon components
		const SkipIcon = () => (
			<svg className="w-6 h-6" fill="currentColor" aria-hidden="true">
				<defs>
					<linearGradient id="skip-grad" x1="0%" y1="100%" x2="100%" y2="0%">
						<stop offset="0%" stopColor="var(--text)" />
						<stop offset="100%" stopColor="var(--accent)" />
					</linearGradient>
				</defs>
				<g>
					<path
						fill="url(#skip-grad)"
						d="M16.6598 14.6474C18.4467 13.4935 18.4467 10.5065 16.6598 9.35258L5.87083 2.38548C4.13419 1.26402 2 2.72368 2 5.0329V18.9671C2 21.2763 4.13419 22.736 5.87083 21.6145L16.6598 14.6474Z"
					/>
					<path
						fill="url(#skip-grad)"
						d="M22.75 5C22.75 4.58579 22.4142 4.25 22 4.25C21.5858 4.25 21.25 4.58579 21.25 5V19C21.25 19.4142 21.5858 19.75 22 19.75C22.4142 19.75 22.75 19.4142 22.75 19V5Z"
					/>
				</g>
			</svg>
		);

		const SendIcon = () => (
			<svg className="w-6 h-6" fill="currentColor" aria-hidden="true">
				<defs>
					<linearGradient id="send-grad" x1="0%" y1="100%" x2="100%" y2="0%">
						<stop offset="0%" stopColor="var(--accent)" />
						<stop offset="100%" stopColor="var(--text)" />
					</linearGradient>
				</defs>
				<g>
					<path
						fill="url(#send-grad)"
						d="M21.88,4.73,16.2,20.65A2,2,0,0,1,14.3,22h0a2,2,0,0,1-1.9-1.31l-2.12-5.52,1.54-1.54,2.49-2.49a1,1,0,1,0-1.42-1.42l-2.49,2.49L8.82,13.76,3.31,11.63a2,2,0,0,1,0-3.83L19.27,2.12a2,2,0,0,1,2.61,2.61Z"
					/>
				</g>
			</svg>
		);

		// Style classes using new utility classes
		const containerClasses = "center-fixed bottom-0 container-responsive container-max-width flex items-center space-x-4 p-4";
		const skipButtonClasses = `button-glass ${disabled ? "disabled-state" : ""}`;
		const sendButtonClasses = `button-glass-accent m-2 ${disabled ? "disabled-state" : ""}`;
		const textareaClasses = `input-textarea ${disabled ? "disabled-state" : ""}`;

		return (
			<section
				className={containerClasses}
				role="toolbar"
				aria-label="Chat controls"
			>
				<button
					type="button"
					onClick={actions.onSkipChat}
					disabled={disabled}
					className={skipButtonClasses}
					aria-label="Skip to next chat partner"
					title="Skip to next chat"
				>
					<SkipIcon />
				</button>

				<div className="input-glass-container">
					<label htmlFor="message-input" className="sr-only">
						Type your message
					</label>
					<textarea
						id="message-input"
						ref={textareaRef}
						value={inputState.value}
						disabled={disabled}
						onChange={handleInputChange}
						onKeyDown={handleKeyDown}
						placeholder="Type your message here..."
						className={textareaClasses}
						style={{ height: `${MIN_HEIGHT}px` }}
						rows={1}
						aria-describedby="message-help"
						aria-label="Message input"
					/>
					<div id="message-help" className="sr-only">
						Press Enter to send, Shift+Enter for new line
					</div>

					<button
						type="button"
						onClick={actions.onSendMessage}
						disabled={disabled || !inputState.value.trim()}
						className={sendButtonClasses}
						aria-label="Send message"
						title="Send message"
					>
						<SendIcon />
					</button>
				</div>
			</section>
		);
	},
);

ChatInput.displayName = "ChatInput";

export default ChatInput;
