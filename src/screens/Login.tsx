import { motion } from 'framer-motion';
import Layout from '@/components/Layout';
import { onAuth, saveDisplayName, signInWithGoogle, signOutUser } from '../firebase';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
	const navigate = useNavigate();
	const [user, setUser] = useState<null | { uid: string; displayName: string | null }>(null);
	const [displayName, setDisplayName] = useState('');
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		return onAuth((u) => {
			setUser(u ? { uid: u.uid, displayName: u.displayName } : null);
			if (u?.displayName) {
				navigate('/lobby');
			}
		});
	}, [navigate]);

	return (
		<Layout>
			<div className="grid md:grid-cols-2 gap-8 items-center">
				<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">
					<h1 className="text-5xl font-extrabold">
						<span className="text-white">Quiz</span>
						<span className="text-brand">Bomb!</span>
					</h1>
					<p className="text-slate-300">Real-time AI-powered quiz battles with friends.</p>
					{!user ? (
						<div className="space-y-3">
							{error && (
								<div className="rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 px-4 py-2 text-sm">
									{error}
								</div>
							)}
							<button
								className="btn-primary"
								onClick={async () => {
									setError(null);
									try {
										await signInWithGoogle();
									} catch (e: any) {
										const code = e?.code || '';
										if (code === 'auth/unauthorized-domain') {
											setError('Unauthorized domain. Add localhost (and your deployed domain) to Firebase Auth > Settings > Authorized domains.');
										} else if (code?.startsWith('auth/')) {
											setError(`Sign-in error: ${code}`);
										} else {
											setError('Sign-in failed. Check console for details.');
										}
									}
								}}
							>
								Sign in with Google
							</button>
						</div>
					) : (
						<div className="card p-6 space-y-4">
							<label className="block text-sm text-slate-300">Choose a display name</label>
							<input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. TriviaMaster" className="input" />
							<div className="flex gap-3">
								<button
									className="btn-primary"
									onClick={async () => {
										if (!displayName.trim()) return;
										await saveDisplayName(displayName.trim());
										navigate('/lobby');
									}}
								>
									Continue
								</button>
								<button className="btn-outline" onClick={() => signOutUser()}>Sign out</button>
							</div>
						</div>
					)}
				</motion.div>
				<motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} className="card p-8">
					<div className="text-slate-300">Screenshots/illustration placeholder</div>
				</motion.div>
			</div>
		</Layout>
	);
	}


