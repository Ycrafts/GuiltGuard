import * as vscode from 'vscode';
import { ContextCollector } from './core/ContextCollector';
import { AIProviderFactory } from './core/AIProviderFactory';
import { ChallengeGenerator } from './core/ChallengeGenerator';
import { ChallengePanel } from './ui/ChallengePanel';
import { AIActivityDetector } from './core/AIActivityDetector';
import { CodeEvaluator } from './core/CodeEvaluator';

export async function activate(context: vscode.ExtensionContext) {
    console.log('[GuiltGuard] Extension activated');

    // Initialize core components
    const contextCollector = new ContextCollector();
    const providerFactory = new AIProviderFactory();
    const aiDetector = new AIActivityDetector();

    // Get AI provider for both generator and evaluator
    const aiProvider = await providerFactory.getProvider();
    const codeEvaluator = new CodeEvaluator(aiProvider);
    const challengePanel = new ChallengePanel(context, codeEvaluator);

    // Setup AI activity detection - ALWAYS show questions when detected
    aiDetector.onActivity(async (event) => {
        if (event.type === 'started') {
            console.log('[GuiltGuard] 🤖 AI activity detected!');
            console.log('[GuiltGuard] Task complexity:', event.taskComplexity);

            // ALWAYS show questions - don't filter by duration
            vscode.window.showInformationMessage('[GuiltGuard] AI is working. Time for a quick question!');

            // Generate and show questions
            try {
                const codeContext = await contextCollector.collect('file');
                if (codeContext) {
                    const provider = await providerFactory.getProvider();
                    const generator = new ChallengeGenerator(provider);
                    const challenges = await generator.generate(codeContext, 'file');

                    if (challenges.length > 0) {
                        challengePanel.show(challenges, (correct) => {
                            console.log('[GuiltGuard] Answer was:', correct ? 'correct' : 'incorrect');
                        });
                    }
                }
            } catch (error) {
                console.error('[GuiltGuard] Error generating challenges:', error);
            }
        } else if (event.type === 'finished') {
            console.log('[GuiltGuard] ✅ AI finished');
            // Panel will auto-close when user clicks "Got it" or "Skip"
        }
    });

    // Register manual command (for testing and manual use)
    const disposable = vscode.commands.registerCommand('guiltguard.startChallenge', async () => {
        try {
            // Step 1: Ask for difficulty level
            const difficultyChoice = await vscode.window.showQuickPick(
                [
                    {
                        label: '$(mortar-board) Beginner',
                        description: 'Simple questions, fill in 1 line of code',
                        value: 'beginner'
                    },
                    {
                        label: '$(rocket) Intermediate',
                        description: 'Moderate questions, fill in 2-4 lines of code',
                        value: 'intermediate'
                    },
                    {
                        label: '$(flame) Advanced',
                        description: 'Complex questions, implement full functions',
                        value: 'advanced'
                    }
                ],
                {
                    placeHolder: 'Select difficulty level'
                }
            );

            if (!difficultyChoice) {
                return; // User cancelled
            }

            // Step 2: Ask user: File or Project scope?
            const scope = await vscode.window.showQuickPick(
                [
                    {
                        label: '$(file) Current File',
                        description: 'Generate questions about the currently open file',
                        value: 'file'
                    },
                    {
                        label: '$(folder) Entire Project',
                        description: 'Generate questions about the whole project architecture',
                        value: 'project'
                    }
                ],
                {
                    placeHolder: 'What scope should the challenge cover?'
                }
            );

            if (!scope) {
                return; // User cancelled
            }

            // Collect context based on scope
            const codeContext = await contextCollector.collect(scope.value as 'file' | 'project');

            if (!codeContext) {
                vscode.window.showWarningMessage('GuiltGuard: Please open a code file first');
                return;
            }

            // Get AI provider and generate challenges with selected difficulty
            const provider = await providerFactory.getProvider();
            const generator = new ChallengeGenerator(provider);
            const challenges = await generator.generate(
                codeContext,
                scope.value as 'file' | 'project',
                difficultyChoice.value as 'beginner' | 'intermediate' | 'advanced'
            );

            // Display challenges
            if (challenges.length > 0) {
                challengePanel.show(challenges, (correct) => {
                    console.log('[GuiltGuard] Answer was:', correct ? 'correct' : 'incorrect');
                });
            } else {
                vscode.window.showWarningMessage('GuiltGuard: No challenges generated');
            }

        } catch (error) {
            console.error('[GuiltGuard] Error:', error);
            vscode.window.showErrorMessage(`GuiltGuard: ${error}`);
        }
    });

    // Register test command to manually trigger AI detection
    const testDetectorCommand = vscode.commands.registerCommand('guiltguard.testDetector', () => {
        vscode.window.showInformationMessage('[GuiltGuard] Manually triggering AI detection...');
        aiDetector.manualTrigger('medium');
    });

    context.subscriptions.push(disposable, testDetectorCommand);
}

export function deactivate() {
    console.log('[GuiltGuard] Extension deactivated');
}
