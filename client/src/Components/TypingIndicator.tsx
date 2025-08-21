import { memo, useState, useEffect } from "react";

interface TypingIndicatorProps {
	isVisible: boolean;
}

const TypingIndicator = memo(({ isVisible }: TypingIndicatorProps) => {
	const [shouldRender, setShouldRender] = useState(false);
	const [isAnimatingOut, setIsAnimatingOut] = useState(false);

	useEffect(() => {
		if (isVisible) {
			setShouldRender(true);
			setIsAnimatingOut(false);
		} else if (shouldRender) {
			setIsAnimatingOut(true);
			const timer = setTimeout(() => {
				setShouldRender(false);
				setIsAnimatingOut(false);
			}, 400);
			return () => clearTimeout(timer);
		}
	}, [isVisible, shouldRender]);

	if (!shouldRender) return null;

	const containerClasses = `flex justify-start mb-4 px-4 ${
		isAnimatingOut 
			? 'animate-[fadeOutDown_0.4s_ease-in_forwards]' 
			: 'animate-[fadeInUp_0.4s_ease-out]'
	}`;

	return (
		<div 
			className={containerClasses}
			role="status"
			aria-label="Partner is typing"
			aria-live="polite"
		>
			<div className="message-bubble-partner">
				<div className="flex items-center space-x-1" aria-hidden="true">
					<div className="flex space-x-1">
						<div className="w-2 h-2 bg-[var(--text)]/60 rounded-full animate-typing-dot-1"></div>
						<div className="w-2 h-2 bg-[var(--text)]/60 rounded-full animate-typing-dot-2"></div>
						<div className="w-2 h-2 bg-[var(--text)]/60 rounded-full animate-typing-dot-3"></div>
					</div>
				</div>
				<span className="sr-only">Partner is typing...</span>
			</div>
		</div>
	);
});

TypingIndicator.displayName = "TypingIndicator";

export default TypingIndicator;
