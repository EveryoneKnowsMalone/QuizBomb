import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { auth, createRoom, onAuth } from '../firebase';
import { useNavigate } from 'react-router-dom';

export default function Lobby() {
	const navigate = useNavigate();
	const [name, setName] = useState('');
	const [category, setCategory] = useState('General Knowledge');
	const [maxPlayers, setMaxPlayers] = useState(4);
	const [joinRoomId, setJoinRoomId] = useState('');
	const [creating, setCreating] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		return onAuth((u) => {
			if (!u) navigate('/');
			setName(u?.displayName ?? '');
		});
	}, [navigate]);

	return (
		<Layout>
			<div className="grid md:grid-cols-2 gap-8">
				<div className="card p-6 space-y-4">
					<h2 className="text-2xl font-bold">Create Room</h2>
					<input className="input" placeholder="Room name" defaultValue={`${name}'s Room`} id="roomName" />
					<input className="input" placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
					<div className="flex items-center gap-3">
						<label className="text-sm text-slate-300">Max players</label>
						<input type="number" className="input w-28" min={2} max={10} value={maxPlayers} onChange={(e) => setMaxPlayers(parseInt(e.target.value || '2'))} />
					</div>
					{error && (
						<div className="rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 px-4 py-2 text-sm">
							{error}
						</div>
					)}
					<button
						className="btn-primary disabled:opacity-60"
						disabled={creating}
						onClick={async () => {
							setError(null);
							setCreating(true);
							try {
								const roomName = (document.getElementById('roomName') as HTMLInputElement)?.value || `${name}'s Room`;
								const roomId = await createRoom({ name: roomName, category, maxPlayers });
								navigate(`/game/${roomId}`);
							} catch (e: any) {
								const code = e?.code || '';
								if (code === 'permission-denied') {
									setError('Permission denied creating room. In Firestore rules, allow authenticated writes for dev: `allow read, write: if request.auth != null;`');
								} else {
									setError(e?.message || 'Failed to create room. Check console/network tab for details.');
								}
							} finally {
								setCreating(false);
							}
						}}
					>
						{creating ? 'Creating…' : 'Create & Start'}
					</button>
				</div>
				<div className="card p-6 space-y-4">
					<h2 className="text-2xl font-bold">Join Room</h2>
					<input className="input" placeholder="Enter Room ID" value={joinRoomId} onChange={(e) => setJoinRoomId(e.target.value)} />
					<button className="btn-outline" onClick={() => joinRoomId ? navigate(`/game/${joinRoomId}`) : setError('Please enter a Room ID.')}>Join</button>
					<p className="text-sm text-slate-400">Ask the host for the Room ID.</p>
				</div>
			</div>
		</Layout>
	);
	}


