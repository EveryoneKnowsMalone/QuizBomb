import { doc, onSnapshot, setDoc, updateDoc, serverTimestamp, increment, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { QuizQuestion } from './ai';

export type RoomState = {
	status: 'waiting' | 'in_progress' | 'finished';
	category: string;
	ownerId: string;
	currentRound: number;
	totalRounds: number;
	questions?: QuizQuestion[];
	currentIndex?: number;
	currentQuestion?: QuizQuestion;
	roundEndsAt?: number;
	lastScoredQuestionId?: string;
	players: Record<string, { displayName: string; score: number }>;
};

export function listenToRoom(roomId: string, cb: (state: RoomState | null) => void) {
	const roomRef = doc(db, 'rooms', roomId);
	return onSnapshot(roomRef, (snap) => {
		if (!snap.exists()) return cb(null);
		cb(snap.data() as RoomState);
	});
}

export async function startGame(roomId: string, questions: QuizQuestion[], totalRounds: number, roundDurationMs: number) {
	const roomRef = doc(db, 'rooms', roomId);
	await updateDoc(roomRef, {
		status: 'in_progress',
		currentRound: 1,
		totalRounds,
		questions,
		currentIndex: 0,
		currentQuestion: questions[0],
		roundEndsAt: Date.now() + roundDurationMs,
		updatedAt: serverTimestamp()
	});
}

export async function submitAnswer(roomId: string, questionId: string, choiceIndex: number) {
	if (!auth.currentUser) throw new Error('No user');
	const answersRef = doc(db, 'rooms', roomId, 'answers', `${questionId}_${auth.currentUser.uid}`);
	await setDoc(answersRef, {
		userId: auth.currentUser.uid,
		choiceIndex,
		questionId,
		createdAt: serverTimestamp()
	});
}

export async function nextRound(roomId: string, question: QuizQuestion, roundDurationMs: number) {
	const roomRef = doc(db, 'rooms', roomId);
	await updateDoc(roomRef, {
		currentRound: increment(1),
		currentQuestion: question,
		roundEndsAt: Date.now() + roundDurationMs,
		updatedAt: serverTimestamp()
	});
}

export async function finishGame(roomId: string) {
	const roomRef = doc(db, 'rooms', roomId);
	await updateDoc(roomRef, {
		status: 'finished',
		updatedAt: serverTimestamp()
	});
}

export async function scoreCurrentQuestion(roomId: string, question: QuizQuestion) {
	// Read all answers for the question
	const answersCol = collection(db, 'rooms', roomId, 'answers');
	const q = query(answersCol, where('questionId', '==', question.id));
	const snap = await getDocs(q);
	const increments: Record<string, any> = {};
	snap.forEach((docSnap) => {
		const data = docSnap.data() as { userId: string; choiceIndex: number };
		if (data.choiceIndex === question.answerIndex) {
			increments[`players.${data.userId}.score`] = increment(1);
		}
	});
	const roomRef = doc(db, 'rooms', roomId);
	await updateDoc(roomRef, {
		...increments,
		lastScoredQuestionId: question.id,
		updatedAt: serverTimestamp()
	});
}

export async function advanceOrFinish(roomId: string, questions: QuizQuestion[], nextIndex: number, roundDurationMs: number) {
	if (nextIndex >= questions.length) {
		await finishGame(roomId);
		return;
	}
	await updateDoc(doc(db, 'rooms', roomId), {
		currentIndex: nextIndex,
		currentQuestion: questions[nextIndex],
		roundEndsAt: Date.now() + roundDurationMs,
		currentRound: nextIndex + 1,
		updatedAt: serverTimestamp()
	});
}


