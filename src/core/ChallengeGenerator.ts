import * as vscode from 'vscode';
import { Challenge, CodeContext, AIResponse } from '../types';
import { IAIProvider } from '../providers/IAIProvider';

export class ChallengeGenerator {
    private cache: Map<string, Challenge[]> = new Map();

    constructor(private provider: IAIProvider) { }

    /**
     * Generate challenges based on context
     */
    async generate(
        context: CodeContext,
        scope: 'file' | 'project' = 'file',
        difficulty: 'beginner' | 'intermediate' | 'advanced' = 'intermediate'
    ): Promise<Challenge[]> {
        // Check cache first
        const cacheKey = this.getCacheKey(context, scope, difficulty);
        if (this.cache.has(cacheKey)) {
            console.log('[GuiltGuard] Using cached challenges');
            return this.cache.get(cacheKey)!;
        }

        try {
            // Build prompt with full context
            const prompt = this.buildPrompt(context, scope, difficulty);

            // Generate with AI
            const response = await this.provider.generate(prompt);

            // Parse response
            const challenges = this.parseResponse(response, context, difficulty);

            // Cache for 5 minutes
            this.cache.set(cacheKey, challenges);
            setTimeout(() => this.cache.delete(cacheKey), 5 * 60 * 1000);

            return challenges;
        } catch (error) {
            console.error('[GuiltGuard] Challenge generation failed:', error);
            throw error;
        }
    }

    /**
     * Build a rich prompt combining file + project + user prompts
     */
    private buildPrompt(
        context: CodeContext,
        scope: 'file' | 'project',
        difficulty: 'beginner' | 'intermediate' | 'advanced'
    ): string {
        const config = vscode.workspace.getConfiguration('guiltguard');
        const types = config.get<string[]>('challengeTypes', ['quiz', 'code']);

        let prompt = `You are generating coding challenges for a developer.\n\n`;

        if (scope === 'project') {
            // Project-level questions
            prompt += `SCOPE: Entire Project Architecture\n\n`;
            prompt += context.projectContext || '';
            prompt += `\n\nGenerate 3 ${difficulty} questions about:\n`;
            prompt += `- Overall project architecture and design patterns\n`;
            prompt += `- How different components/modules interact\n`;
            prompt += `- Framework-specific best practices\n`;
            prompt += `- Project structure and organization\n`;
        } else {
            // File-level questions
            prompt += `SCOPE: Current File\n\n`;

            // Add user's recent prompts (if available)
            if (context.recentPrompts && context.recentPrompts.length > 0) {
                prompt += `User's recent work:\n`;
                context.recentPrompts.forEach((p, i) => {
                    prompt += `${i + 1}. ${p}\n`;
                });
                prompt += `\n`;
            }

            // Add project context
            prompt += `Project context:\n`;
            prompt += `- Type: ${context.projectType || 'unknown'}\n`;
            if (context.framework) {
                prompt += `- Framework: ${context.framework}\n`;
            }
            if (context.dependencies && context.dependencies.length > 0) {
                prompt += `- Key dependencies: ${context.dependencies.slice(0, 5).join(', ')}\n`;
            }
            prompt += `\n`;

            // Add file context
            prompt += `Current file: ${context.fileName}\n`;
            prompt += `Language: ${context.language}\n`;
            if (context.symbols.length > 0) {
                prompt += `Symbols: ${context.symbols.slice(0, 5).join(', ')}\n`;
            }
            if (context.imports.length > 0) {
                prompt += `Imports: ${context.imports.slice(0, 3).join('; ')}\n`;
            }
            prompt += `\n`;

            prompt += `Generate 3 ${difficulty} coding challenges about THIS specific code.\n`;
        }

        prompt += `Types to include: ${types.join(', ')}\n`;
        prompt += `Difficulty: ${difficulty}\n\n`;

        prompt += `DIFFICULTY GUIDELINES:\n`;
        prompt += `BEGINNER:\n`;
        prompt += `- Quiz: Basic concepts, simple syntax questions\n`;
        prompt += `- Code: Fill in 1 line (e.g., return statement, simple assignment)\n`;
        prompt += `INTERMEDIATE:\n`;
        prompt += `- Quiz: Moderate concepts, best practices, common patterns\n`;
        prompt += `- Code: Fill in 2-4 lines (e.g., validation logic, condition blocks)\n`;
        prompt += `ADVANCED:\n`;
        prompt += `- Quiz: Complex concepts, architecture, performance, edge cases\n`;
        prompt += `- Code: Fill in 5+ lines or whole function/class implementation\n\n`;

        prompt += `Requirements:\n`;
        prompt += `- Mix of quiz and code challenges\n`;
        prompt += `- Questions about the ACTUAL code/project context above\n`;
        prompt += `- Reference specific symbols, frameworks, or patterns\n`;
        prompt += `- Keep questions SHORT (max 20 words)\n`;
        prompt += `- Keep explanations SHORT (max 25 words)\n\n`;

        prompt += `CODE CHALLENGE RULES:\n`;
        prompt += `- Use // TODO: comments to mark where user fills in code\n`;
        prompt += `- Match difficulty level (beginner=1 line, intermediate=2-4 lines, advanced=5+ lines)\n`;
        prompt += `- Provide starter code with clear structure\n\n`;

        prompt += `Return ONLY valid JSON (no markdown, no code blocks):\n`;
        prompt += `{\n`;
        prompt += `  "challenges": [\n`;
        prompt += `    {\n`;
        prompt += `      "type": "quiz",\n`;
        prompt += `      "question": "...",\n`;
        prompt += `      "options": ["...", "...", "...", "..."],\n`;
        prompt += `      "correctAnswer": 0,\n`;
        prompt += `      "explanation": "..."\n`;
        prompt += `    },\n`;
        prompt += `    {\n`;
        prompt += `      "type": "code",\n`;
        prompt += `      "question": "Complete the function",\n`;
        prompt += `      "codePrompt": "Fill in the missing line",\n`;
        prompt += `      "starterCode": "function add(a, b) {\\n  // TODO: return sum\\n}",\n`;
        prompt += `      "explanation": "..."\n`;
        prompt += `    }\n`;
        prompt += `  ]\n`;
        prompt += `}\n\n`;
        prompt += `IMPORTANT:\n`;
        prompt += `- For quiz: include "type": "quiz", "options", "correctAnswer"\n`;
        prompt += `- For code: include "type": "code", "codePrompt", "starterCode"\n`;
        prompt += `- Generate at least 1 code challenge and 1-2 quiz questions`;

        return prompt;
    }

    /**
     * Parse AI response into structured challenges
     */
    private parseResponse(response: string, _context: CodeContext, difficulty: 'beginner' | 'intermediate' | 'advanced'): Challenge[] {
        try {
            // Clean response (remove markdown code blocks if present)
            const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();

            // Parse JSON
            const parsed: AIResponse = JSON.parse(cleaned);

            if (!parsed.challenges || !Array.isArray(parsed.challenges)) {
                throw new Error('Invalid response format');
            }

            // Convert to Challenge format
            return parsed.challenges.map((c, i) => {
                // Detect challenge type from response
                const challengeType = c.type || (c.codePrompt ? 'code' : 'quiz');

                const challenge: Challenge = {
                    id: `${this.provider.getName()}-${Date.now()}-${i}`,
                    type: challengeType as Challenge['type'],
                    question: c.question,
                    correctAnswer: c.correctAnswer ?? 0,
                    explanation: c.explanation,
                    difficulty
                };

                // Add quiz-specific fields
                if (challengeType === 'quiz' && c.options) {
                    challenge.options = c.options;
                }

                // Add code-specific fields
                if (challengeType === 'code') {
                    challenge.codePrompt = c.codePrompt || c.question;
                    challenge.starterCode = c.starterCode || '// Write your code here\n';
                }

                return challenge;
            });
        } catch (error) {
            console.error('[GuiltGuard] Failed to parse AI response:', error);
            throw new Error('Failed to parse AI response');
        }
    }

    /**
     * Generate cache key from context
     */
    private getCacheKey(_context: CodeContext, scope: 'file' | 'project', difficulty: string): string {
        if (scope === 'project') {
            return `project-${_context.fileName}-${_context.symbols.join(',')}-${difficulty}`;
        }
        return `file-${_context.fileName}-${_context.symbols.join(',')}-${_context.recentPrompts?.join(',')}-${difficulty}`;
    }

    /**
     * Clear the cache
     */
    clearCache(): void {
        this.cache.clear();
    }
}
