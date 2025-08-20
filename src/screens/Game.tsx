import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '@/components/Layout';
import { auth, joinRoom, onAuth } from '../firebase';
import { generateQuestions } from '@/services/ai';
import { advanceOrFinish, finishGame, listenToRoom, scoreCurrentQuestion, startGame, submitAnswer } from '@/services/game';
import { motion } from 'framer-motion';

export default function Game() {
	const { roomId = '' } = useParams();
	const navigate = useNavigate();
	const [state, setState] = useState<any>(null);
	const [msLeft, setMsLeft] = useState(0);
	const [selected, setSelected] = useState<number | null>(null);
	const processedQuestionIdRef = useRef<string | null>(null);

	useEffect(() => {
		return onAuth((u) => {
			if (!u) navigate('/');
		});
	}, [navigate]);

	useEffect(() => {
		if (!roomId) return;
		const unsub = listenToRoom(roomId, setState);
		joinRoom(roomId).catch(() => {});
		return () => unsub();
	}, [roomId]);

	useEffect(() => {
		if (!state?.roundEndsAt) return;
		const id = setInterval(() => {
			setMsLeft(Math.max(0, state.roundEndsAt - Date.now()));
		}, 100);
		return () => clearInterval(id);
	}, [state?.roundEndsAt]);

	const progress = useMemo(() => {
		const total = 15000; // 15s default visual baseline
		return Math.max(0, Math.min(1, msLeft / total));
	}, [msLeft]);

	async function handleStart() {
		const qs = await generateQuestions({ category: state?.category || 'General Knowledge', numQuestions: 5 });
		await startGame(roomId, qs, qs.length, 15000);
		processedQuestionIdRef.current = null;
		setSelected(null);
	}

	async function handleSubmit(choice: number) {
		if (!state?.currentQuestion) return;
		setSelected(choice);
		await submitAnswer(roomId, state.currentQuestion.id, choice);
	}

	// Auto-score and advance when timer elapses
	useEffect(() => {
		if (!state?.currentQuestion || !state?.questions) return;
		if (msLeft > 0) return;
		const questionId = state.currentQuestion.id;
		if (processedQuestionIdRef.current === questionId) return;
		processedQuestionIdRef.current = questionId;
		(async () => {
			try {
				await scoreCurrentQuestion(roomId, state.currentQuestion);
				const nextIndex = (state.currentIndex ?? 0) + 1;
				await advanceOrFinish(roomId, state.questions, nextIndex, 15000);
				setSelected(null);
			} catch (e) {
				// eslint-disable-next-line no-console
				console.error('Advance error', e);
			}
		})();
	}, [msLeft, roomId, state?.currentQuestion, state?.questions, state?.currentIndex]);

	return (
		<Layout>
			<div className="grid gap-6 max-w-3xl mx-auto">
				{state?.status !== 'in_progress' && (
					<div className="card p-6 flex items-center justify-between">
						<div>
							<h2 className="text-xl font-bold">Room: {roomId}</h2>
							<p className="text-slate-400">Category: {state?.category}</p>
						</div>
						{auth.currentUser?.uid === state?.ownerId ? (
							<button className="btn-primary" onClick={handleStart}>Start Game</button>
						) : (
							<div className="text-slate-400 text-sm">Waiting for host to start…</div>
						)}
					</div>
				)}

				{state?.status === 'in_progress' && state?.currentQuestion && (
					<div className="card p-6 space-y-4">
						<div className="h-2 bg-slate-800 rounded overflow-hidden">
							<motion.div
								className="h-full bg-brand"
								initial={{ width: '100%' }}
								animate={{ width: `${progress * 100}%` }}
								transition={{ type: 'tween', ease: 'linear', duration: 0.1 }}
							/>
						</div>
						<h2 className="text-2xl font-bold">{state.currentQuestion.question}</h2>
						<div className="grid gap-3">
							{state.currentQuestion.choices.map((c: string, idx: number) => (
								<button
									key={idx}
									className={`btn-outline ${selected === idx ? 'ring-2 ring-brand/60' : ''}`}
									onClick={() => handleSubmit(idx)}
									disabled={msLeft <= 0}
								>
									{c}
								</button>
							))}
						</div>
					</div>
				)}

				{state?.status === 'finished' && (
					<div className="card p-6 flex items-center justify-between">
						<div className="text-slate-300">Game finished.</div>
						<button className="btn-primary" onClick={() => navigate(`/leaderboard/${roomId}`)}>View Leaderboard</button>
					</div>
				)}

				<div className="flex justify-between">
					<button className="btn-outline" onClick={() => navigate('/lobby')}>Back to Lobby</button>
					{state?.status === 'in_progress' && (
						<button className="btn-outline" onClick={() => finishGame(roomId)}>End Game</button>
					)}
				</div>
			</div>
		</Layout>
	);
	}


