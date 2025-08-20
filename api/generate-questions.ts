type IncomingBody = {
	category?: string;
	numQuestions?: number;
};

export default async function handler(req: any, res: any) {
	if (req.method !== 'POST') {
		return res.status(405).json({ error: 'Method not allowed' });
	}

	try {
		const body: IncomingBody = req.body || {};
		const category = (body.category || 'General Knowledge').toString();
		const count = Math.max(1, Math.min(Number(body.numQuestions) || 5, 10));

		const hfToken = process.env.HUGGINGFACE_API_KEY;
		if (!hfToken) {
			return res.status(500).json({ error: 'HUGGINGFACE_API_KEY not configured' });
		}

		// Use Hugging Face's text generation model
		const response = await fetch(
			'https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium',
			{
				headers: {
					Authorization: `Bearer ${hfToken}`,
					'Content-Type': 'application/json',
				},
				method: 'POST',
				body: JSON.stringify({
					inputs: `Generate ${count} multiple choice quiz questions about ${category}. Format as JSON array with id, question, choices array, and answerIndex (0-3).`,
					parameters: {
						max_length: 1000,
						temperature: 0.7,
						do_sample: true,
					},
				}),
			}
		);

		if (!response.ok) {
			throw new Error(`HF API error: ${response.status}`);
		}

		const data = await response.json();
		const generatedText = data[0]?.generated_text || '';

		// Try to extract JSON from the generated text
		let questions: any[] = [];
		try {
			// Look for JSON array in the response
			const jsonMatch = generatedText.match(/\[[\s\S]*\]/);
			if (jsonMatch) {
				questions = JSON.parse(jsonMatch[0]);
			} else {
				// Fallback: generate mock questions based on category
				questions = generateMockQuestions(category, count);
			}
		} catch (e) {
			// Fallback to mock questions if JSON parsing fails
			questions = generateMockQuestions(category, count);
		}

		if (!Array.isArray(questions) || questions.length === 0) {
			questions = generateMockQuestions(category, count);
		}

		return res.status(200).json(questions);
	} catch (e: any) {
		// Fallback to mock questions on any error
		const body: IncomingBody = req.body || {};
		const category = (body.category || 'General Knowledge').toString();
		const count = Math.max(1, Math.min(Number(body.numQuestions) || 5, 10));
		const questions = generateMockQuestions(category, count);
		return res.status(200).json(questions);
	}
}

function generateMockQuestions(category: string, count: number) {
	const questions: Array<{id: string; question: string; choices: string[]; answerIndex: number}> = [];
	const categoryKeywords = category.toLowerCase().split(' ');
	
	for (let i = 0; i < count; i++) {
		const questionId = `mock_${Date.now()}_${i}`;
		const correctAnswer = Math.floor(Math.random() * 4);
		
		// Generate category-specific mock questions
		let question = '';
		let choices = ['Option A', 'Option B', 'Option C', 'Option D'];
		
		if (categoryKeywords.includes('science') || categoryKeywords.includes('biology')) {
			question = `What is the primary function of mitochondria in a cell?`;
			choices = [
				'Energy production',
				'Protein synthesis', 
				'Waste removal',
				'Cell division'
			];
		} else if (categoryKeywords.includes('history') || categoryKeywords.includes('ancient')) {
			question = `Which ancient civilization built the Great Pyramids?`;
			choices = [
				'Ancient Egypt',
				'Ancient Greece',
				'Ancient Rome',
				'Ancient China'
			];
		} else if (categoryKeywords.includes('math') || categoryKeywords.includes('mathematics')) {
			question = `What is the square root of 144?`;
			choices = ['10', '11', '12', '13'];
		} else if (categoryKeywords.includes('geography') || categoryKeywords.includes('world')) {
			question = `What is the capital of Australia?`;
			choices = ['Sydney', 'Melbourne', 'Canberra', 'Brisbane'];
		} else {
			question = `[${category}] Question ${i + 1}: What is the correct answer?`;
			choices = [
				`${category} Option A`,
				`${category} Option B`, 
				`${category} Option C`,
				`${category} Option D`
			];
		}
		
		questions.push({
			id: questionId,
			question,
			choices,
			answerIndex: correctAnswer
		});
	}
	
	return questions;
}


