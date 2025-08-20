import { createBrowserRouter } from 'react-router-dom';
import Login from './screens/Login';
import Lobby from './screens/Lobby';
import Game from './screens/Game';
import Leaderboard from './screens/Leaderboard';

export const router = createBrowserRouter([
	{ path: '/', element: <Login /> },
	{ path: '/lobby', element: <Lobby /> },
	{ path: '/game/:roomId', element: <Game /> },
	{ path: '/leaderboard/:roomId', element: <Leaderboard /> }
]);


