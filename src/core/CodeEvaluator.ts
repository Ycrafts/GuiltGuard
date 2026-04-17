import { IAIProvider } from '../providers/IAIProvider';

export interface EvaluationResult {
    score: number; // 0-100
    feedback: string;
    strengths: string[];
    improvements: string[];
    hints: string[];
    fullSolution: string; // The complete correct solution
}

export class CodeEvaluator {
    constructor(private aiProvider: IAIProvider) { }

    async evaluate(userCode: string, challenge: string, language: string, starterCode?: string): Promise<EvaluationResult> {
        const prompt = `You are a precise code reviewer. Evaluate this code submission with EXACT accuracy.

Challenge: ${challenge}
Language: ${language}

${starterCode ? `Starter Code:\n\`\`\`${language}\n${starterCode}\n\`\`\`\n` : ''}

User's Code:
\`\`\`${language}
${userCode}
\`\`\`

Provide evaluation in this EXACT JSON format (no markdown, no code blocks):
{
  "score": 75,
  "feedback": "Your solution is 75% correct. The logic works but needs refinement.",
  "strengths": ["Correct algorithm", "Clean variable names"],
  "improvements": ["Add error handling", "Consider edge cases"],
  "hints": ["What if input is null?", "Think about performance"],
  "fullSolution": "function example() {\\n  // Complete correct solution here\\n  return result;\\n}"
}

CRITICAL REQUIREMENTS:
1. Score MUST be 0-100 and PRECISE (not just 50, 75, 100 - use exact values like 67, 82, etc.)
2. Score based on:
   - Correctness (40%): Does it solve the problem?
   - Code quality (30%): Clean, readable, maintainable?
   - Edge cases (20%): Handles null, undefined, empty, etc?
   - Best practices (10%): Follows language conventions?
3. fullSolution MUST contain the COMPLETE correct implementation
4. Be ACCURATE - if code is wrong, score should reflect it (don't be generous)
5. Keep all text SHORT (max 15 words per item)

SCORING GUIDE:
- 0-20: Completely wrong or no meaningful code
- 21-40: Wrong approach but shows some understanding
- 41-60: Partially correct, missing key logic
- 61-80: Mostly correct, minor issues or missing edge cases
- 81-95: Correct with minor improvements possible
- 96-100: Perfect or near-perfect solution`;

        try {
            const response = await this.aiProvider.generate(prompt);
            const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
            const result = JSON.parse(cleaned) as EvaluationResult;

            // Validate score is 0-100
            result.score = Math.max(0, Math.min(100, result.score));

            // Ensure fullSolution exists
            if (!result.fullSolution) {
                result.fullSolution = '// Solution not available';
            }

            return result;
        } catch (error) {
            console.error('[CodeEvaluator] Failed to evaluate:', error);

            // Fallback evaluation
            return {
                score: 50,
                feedback: 'Code submitted! Unable to evaluate precisely.',
                strengths: ['You tried!'],
                improvements: ['Review the challenge requirements'],
                hints: ['Break the problem into smaller steps'],
                fullSolution: starterCode || '// Solution not available'
            };
        }
    }
}
