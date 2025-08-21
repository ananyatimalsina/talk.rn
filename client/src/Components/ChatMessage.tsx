import { memo } from "react";

interface ChatMessageProps {
	message: string;
	isUser: boolean;
}

const ChatMessage = memo(({ message, isUser }: ChatMessageProps) => {
	const containerClasses = `flex ${isUser ? "justify-end" : "justify-start"} mb-4 px-4 animate-[fadeInUp_0.4s_ease-out]`;
	
	const messageClasses = isUser ? "message-bubble-user" : "message-bubble-partner";

	return (
		<div className={containerClasses} role="log" aria-live="polite">
			<div 
				className={messageClasses}
				role={isUser ? "status" : "text"}
				aria-label={isUser ? "Your message" : "Partner's message"}
			>
				{message}
			</div>
		</div>
	);
});

ChatMessage.displayName = "ChatMessage";

export default ChatMessage;
