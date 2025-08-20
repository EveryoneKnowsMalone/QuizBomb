import { PropsWithChildren } from 'react';
import { Link } from 'react-router-dom';

export default function Layout({ children }: PropsWithChildren) {
	return (
		<div className="min-h-screen w-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
			<header className="sticky top-0 z-10 backdrop-blur bg-black/30 border-b border-slate-800">
				<div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
					<Link to="/" className="text-2xl font-extrabold tracking-tight">
						<span className="text-white">Quiz</span>
						<span className="text-brand">Bomb!</span>
					</Link>
				</div>
			</header>
			<main className="mx-auto max-w-6xl px-4 py-8">
				{children}
			</main>
		</div>
	);
	}


