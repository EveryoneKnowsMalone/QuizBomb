import Layout from '@/components/Layout';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { listenToRoom } from '@/services/game';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';

export default function Leaderboard() {
	const { roomId = '' } = useParams();
	const navigate = useNavigate();
	const [state, setState] = useState<any>(null);

	useEffect(() => {
		if (!roomId) return;
		const unsub = listenToRoom(roomId, setState);
		return () => unsub();
	}, [roomId]);

	const sorted = useMemo(() => {
		const players = Object.entries(state?.players || {}).map(([id, p]: any) => ({ id, ...p }));
		return players.sort((a, b) => b.score - a.score);
	}, [state]);

	useEffect(() => {
		if (!sorted.length) return;
		confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
	}, [sorted.length]);

	return (
		<Layout>
			<div className="max-w-2xl mx-auto card p-6">
				<h2 className="text-3xl font-extrabold mb-4">Leaderboard</h2>
				<div className="space-y-3">
					{sorted.map((p: any, i: number) => (
						<motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center justify-between bg-slate-900/70 rounded-lg px-4 py-3">
							<div className="flex items-center gap-3">
								<span className="text-slate-400 w-6">#{i + 1}</span>
								<span className="font-semibold">{p.displayName || 'Player'}</span>
							</div>
							<div className="text-brand font-bold">{p.score}</div>
						</motion.div>
					))}
				</div>
				<div className="mt-6 flex justify-between">
					<button className="btn-outline" onClick={() => navigate('/lobby')}>Back to Lobby</button>
					<button className="btn-primary" onClick={() => navigate(`/game/${roomId}`)}>Replay</button>
				</div>
			</div>
		</Layout>
	);
	}


