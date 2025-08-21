import { memo } from "react";

const Header = memo(() => (
	<header className="header-glass" role="banner">
		<div className="flex justify-center items-center">
			<h1 className="header-title">
				talk.rn
				<span className="sr-only"> - Anonymous Text Chat Platform</span>
			</h1>
		</div>
	</header>
));

Header.displayName = "Header";

export default Header;
