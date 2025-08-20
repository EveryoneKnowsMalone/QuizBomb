import { initializeApp } from 'firebase/app';
import {
	getAuth,
	GoogleAuthProvider,
	signInWithPopup,
	signInWithRedirect,
	signOut,
	updateProfile,
	onAuthStateChanged
} from 'firebase/auth';
import {
	getFirestore,
	collection,
	doc,
	setDoc,
	updateDoc,
	getDoc,
	addDoc,
	serverTimestamp
} from 'firebase/firestore';

const firebaseConfig = {
	apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
	authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
	projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
	storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
	messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
	appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle(): Promise<void> {
	try {
		await signInWithPopup(auth, googleProvider);
	} catch (err: any) {
		// Fallback to redirect when popups are blocked or denied
		if (
			err?.code === 'auth/popup-blocked' ||
			err?.code === 'auth/popup-closed-by-user' ||
			err?.code === 'auth/cancelled-popup-request'
		) {
			await signInWithRedirect(auth, googleProvider);
			return;
		}
		throw err;
	}
}

export async function signOutUser(): Promise<void> {
	await signOut(auth);
}

export async function saveDisplayName(displayName: string): Promise<void> {
	if (!auth.currentUser) throw new Error('No user');
	await updateProfile(auth.currentUser, { displayName });
	const userRef = doc(db, 'users', auth.currentUser.uid);
	await setDoc(userRef, {
		displayName,
		photoURL: auth.currentUser.photoURL ?? null,
		updatedAt: serverTimestamp()
	}, { merge: true });
}

export function onAuth(cb: (user: import('firebase/auth').User | null) => void) {
	return onAuthStateChanged(auth, cb);
}

export const roomsCollection = () => collection(db, 'rooms');

export async function createRoom(payload: {
	name: string;
	category: string;
	maxPlayers: number;
}) {
	if (!auth.currentUser) throw new Error('No user');
	const ref = await addDoc(roomsCollection(), {
		name: payload.name,
		category: payload.category,
		maxPlayers: payload.maxPlayers,
		ownerId: auth.currentUser.uid,
		createdAt: serverTimestamp(),
		status: 'waiting',
		players: {
			[auth.currentUser.uid]: {
				displayName: auth.currentUser.displayName ?? 'Player',
				score: 0,
				joinedAt: serverTimestamp()
			}
		}
	});
	return ref.id;
}

export async function getRoom(roomId: string) {
	const snapshot = await getDoc(doc(db, 'rooms', roomId));
	return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

export async function joinRoom(roomId: string) {
	if (!auth.currentUser) throw new Error('No user');
	const roomRef = doc(db, 'rooms', roomId);
	await updateDoc(roomRef, {
		[`players.${auth.currentUser.uid}`]: {
			displayName: auth.currentUser.displayName ?? 'Player',
			score: 0,
			joinedAt: serverTimestamp()
		}
	});
}


