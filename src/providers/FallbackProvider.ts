import { IAIProvider } from './IAIProvider';
import { CodeContext } from '../types';

export class FallbackProvider implements IAIProvider {
    async isAvailable(): Promise<boolean> {
        return true; // Always available
    }

    async generate(prompt: string): Promise<string> {
        // Parse context from prompt (basic extraction)
        const context = this.extractContext(prompt);
        const difficulty = this.extractDifficulty(prompt);

        // Generate template-based response
        const challenges = this.generateTemplateQuiz(context, difficulty);

        return JSON.stringify({ challenges });
    }

    getName(): string {
        return 'Template Fallback';
    }

    private extractContext(prompt: string): Partial<CodeContext> {
        const languageMatch = prompt.match(/Language: (\w+)/);
        const projectMatch = prompt.match(/Project: ([\w\s]+)/);
        const symbolsMatch = prompt.match(/Symbols: ([^\n]+)/);

        return {
            language: languageMatch?.[1] || 'unknown',
            projectType: projectMatch?.[1]?.trim() || 'unknown',
            symbols: symbolsMatch?.[1]?.split(',').map(s => s.trim()) || []
        };
    }

    private extractDifficulty(prompt: string): 'beginner' | 'intermediate' | 'advanced' {
        if (prompt.includes('beginner')) return 'beginner';
        if (prompt.includes('advanced')) return 'advanced';
        return 'intermediate';
    }

    private generateTemplateQuiz(context: Partial<CodeContext>, difficulty: 'beginner' | 'intermediate' | 'advanced') {
        const symbol = context.symbols?.[0] || 'function';
        const language = context.language || 'JavaScript';

        // Generate code challenge based on difficulty
        let codeChallenge;
        if (difficulty === 'beginner') {
            codeChallenge = {
                type: 'code',
                question: 'Complete the return statement',
                codePrompt: 'Fill in the missing return value',
                starterCode: `function isValid(value) {\n  // TODO: return true if value exists\n}`,
                explanation: 'Check if a value is truthy.'
            };
        } else if (difficulty === 'intermediate') {
            codeChallenge = {
                type: 'code',
                question: 'Add input validation',
                codePrompt: 'Add 2-3 lines to validate the input',
                starterCode: `function processData(data) {\n  // TODO: validate data is not null/undefined\n  // TODO: validate data has required properties\n  return data.value;\n}`,
                explanation: 'Always validate inputs before processing.'
            };
        } else {
            codeChallenge = {
                type: 'code',
                question: 'Implement error handling',
                codePrompt: 'Complete the function with try-catch and validation',
                starterCode: `async function fetchData(url) {\n  // TODO: Add try-catch block\n  // TODO: Validate URL\n  // TODO: Fetch and return data\n  // TODO: Handle errors appropriately\n}`,
                explanation: 'Proper error handling prevents crashes.'
            };
        }

        return [
            {
                type: 'quiz',
                question: `What is the primary responsibility of '${symbol}' in this code?`,
                options: [
                    'Data transformation',
                    'State management',
                    'API communication',
                    'UI rendering'
                ],
                correctAnswer: 0,
                explanation: 'Based on the context, this handles data transformation.'
            },
            codeChallenge,
            {
                type: 'quiz',
                question: `What language is this file written in?`,
                options: ['TypeScript', 'JavaScript', 'Python', 'Java'],
                correctAnswer: context.language === 'typescript' ? 0 : 1,
                explanation: `This is ${language}.`
            }
        ];
    }
}
