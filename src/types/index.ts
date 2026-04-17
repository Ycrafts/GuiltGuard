// Core types for GuiltGuard

export interface Challenge {
    id: string;
    type: 'quiz' | 'code' | 'flow' | 'hygiene';
    question: string;
    options?: string[]; // For quiz type
    correctAnswer: string | number;
    explanation: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';

    // For code challenges
    codePrompt?: string; // "Write a function that..."
    starterCode?: string; // Optional starter code
    testCases?: Array<{
        input: string;
        expected: string;
    }>;
    solutionHints?: string[];
}

export interface CodeContext {
    // File context
    fileName: string;
    language: string;
    symbols: string[];
    imports: string[];

    // Project context
    projectType?: string;
    framework?: string;
    dependencies?: string[];
    projectContext?: string; // Full project summary for project-level questions

    // User context
    recentPrompts?: string[];
}

export interface AIResponse {
    challenges: Array<{
        type?: string;
        question: string;
        options?: string[];
        correctAnswer?: string | number;
        explanation: string;
        codePrompt?: string;
        starterCode?: string;
    }>;
}
