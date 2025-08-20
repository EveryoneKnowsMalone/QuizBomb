// Placeholder OpenAI API integration for generating quiz questions.
// Implement server-side for security in production. This client stub calls a mock endpoint.

export type QuizQuestion = {
	id: string;
	question: string;
	choices: string[];
	answerIndex: number;
};

export async function generateQuestions(params: {
	category: string;
	numQuestions: number;
}): Promise<QuizQuestion[]> {
	// Replace with your serverless function endpoint that talks to OpenAI securely
	const endpoint = import.meta.env.VITE_AI_ENDPOINT;
	if (endpoint) {
		const res = await fetch(endpoint, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(params)
		});
		if (!res.ok) throw new Error('Failed to generate questions');
		return res.json();
	}

	// Local fallback: generate simple mock questions
	return Array.from({ length: params.numQuestions }).map((_, i) => {
		const correct = Math.floor(Math.random() * 4);
		return {
			id: `${Date.now()}_${i}`,
			question: `[Mock ${params.category}] Question ${i + 1}?`,
			choices: ['A', 'B', 'C', 'D'].map((c, j) => `${c} option ${j + 1}`),
			answerIndex: correct
		};
	});
}


