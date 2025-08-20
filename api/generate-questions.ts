import OpenAI from 'openai';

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
		// Some runtimes need manual parsing
		if (!Object.keys(body).length && typeof req.rawBody === 'string') {
			try {
				Object.assign(body, JSON.parse(req.rawBody));
			} catch {}
		}

		const category = (body.category || 'General Knowledge').toString();
		const count = Math.max(1, Math.min(Number(body.numQuestions) || 5, 10));

		const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
		if (!openai.apiKey) {
			return res.status(500).json({ error: 'OPENAI_API_KEY not configured' });
		}

		const prompt = `Generate ${count} multiple-choice quiz questions for category "${category}".
Return ONLY a JSON array matching:
[
  { "id": "string", "question": "string", "choices": ["A","B","C","D"], "answerIndex": 0-3 }
]
Constraints:
- Questions concise
- Choices plausible, one correct answer
- Do NOT include any text before/after the JSON`;

		const completion = await openai.chat.completions.create({
			model: 'gpt-4o-mini',
			messages: [
				{ role: 'system', content: 'You are a quiz generator that outputs strict JSON arrays.' },
				{ role: 'user', content: prompt }
			],
			temperature: 0.7
		});

		const raw = completion.choices?.[0]?.message?.content || '[]';
		let questions: any[] = [];
		try {
			questions = JSON.parse(raw);
		} catch (e) {
			// Try to extract first JSON array substring as a fallback
			const match = raw.match(/\[[\s\S]*\]/);
			if (match) {
				try { questions = JSON.parse(match[0]); } catch {}
			}
		}

		if (!Array.isArray(questions) || questions.length === 0) {
			return res.status(502).json({ error: 'Bad AI response' });
		}

		return res.status(200).json(questions);
	} catch (e: any) {
		return res.status(500).json({ error: e?.message || 'Server error' });
	}
}


